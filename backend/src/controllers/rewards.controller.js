const Transaction = require('../models/transaction.model');
const NFT = require('../models/nft.model');
const Achievement = require('../models/achievement.model');
const Staking = require('../models/staking.model');
const User = require('../models/user.model');
const { APIError } = require('../middleware/error.middleware');
const { asyncHandler } = require('../middleware/error.middleware');
const { ethers } = require('ethers');

// Get user earnings
const getUserEarnings = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const transactions = await Transaction.find({
    user: req.user._id,
    type: { $in: ['match_win', 'match_participation', 'staking_reward', 'referral_bonus'] },
    status: 'completed'
  })
  .sort({ createdAt: -1 });
  
  // Calculate total earnings
  const totalEarnings = transactions.reduce((total, tx) => total + tx.amount, 0);
  
  // Group by type
  const earningsByType = transactions.reduce((acc, tx) => {
    if (!acc[tx.type]) {
      acc[tx.type] = 0;
    }
    acc[tx.type] += tx.amount;
    return acc;
  }, {});
  
  res.json({
    success: true,
    totalEarnings,
    earningsByType,
    transactions
  });
});

// Get user NFTs
const getUserNFTs = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const nfts = await NFT.find({
    owner: req.user._id
  })
  .populate('metadata.achievement', 'name description')
  .populate('metadata.tournament', 'name');
  
  res.json({
    success: true,
    count: nfts.length,
    nfts
  });
});

// Mint achievement NFT
const mintAchievementNFT = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { achievementId } = req.params;
  
  // Find achievement
  const achievement = await Achievement.findById(achievementId);
  
  if (!achievement) {
    throw new APIError('Achievement not found', 404);
  }
  
  // Check if user has completed the achievement
  if (!achievement.isCompleted(req.user._id)) {
    throw new APIError('Achievement not completed', 400);
  }
  
  // Check if user already has the NFT
  const existingNFT = await NFT.findOne({
    owner: req.user._id,
    'metadata.achievement': achievementId
  });
  
  if (existingNFT) {
    throw new APIError('NFT already minted', 400);
  }
  
  // Mint NFT
  const nft = await NFT.createAchievementNFT(achievement, req.user);
  
  res.json({
    success: true,
    nft
  });
});

// Transfer NFT
const transferNFT = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { nftId } = req.params;
  const { recipientId } = req.body;
  
  // Find NFT
  const nft = await NFT.findById(nftId);
  
  if (!nft) {
    throw new APIError('NFT not found', 404);
  }
  
  // Check if user owns the NFT
  if (nft.owner.toString() !== req.user._id.toString()) {
    throw new APIError('Not authorized to transfer this NFT', 403);
  }
  
  // Find recipient
  const recipient = await User.findById(recipientId);
  
  if (!recipient) {
    throw new APIError('Recipient not found', 404);
  }
  
  // Transfer NFT
  await nft.transfer(recipientId);
  
  res.json({
    success: true,
    message: 'NFT transferred successfully'
  });
});

// Get referral program details
const getReferralProgram = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  // Generate referral code if not exists
  if (!req.user.referrals.code) {
    req.user.referrals.code = req.user.generateReferralCode();
    await req.user.save();
  }
  
  // Get referral statistics
  const referredUsers = await User.find({
    'referrals.referredBy': req.user._id
  })
  .select('username profile.avatar createdAt');
  
  const referralEarnings = await Transaction.find({
    user: req.user._id,
    type: 'referral_bonus',
    status: 'completed'
  })
  .sort({ createdAt: -1 });
  
  const totalEarnings = referralEarnings.reduce((total, tx) => total + tx.amount, 0);
  
  res.json({
    success: true,
    referralCode: req.user.referrals.code,
    referredUsers,
    referralEarnings,
    totalEarnings
  });
});

// Apply referral code
const applyReferralCode = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { code } = req.body;
  
  // Check if user already has a referrer
  if (req.user.referrals.referredBy) {
    throw new APIError('User already has a referrer', 400);
  }
  
  // Find referrer
  const referrer = await User.findOne({
    'referrals.code': code
  });
  
  if (!referrer) {
    throw new APIError('Invalid referral code', 404);
  }
  
  // Check if user is trying to refer themselves
  if (referrer._id.toString() === req.user._id.toString()) {
    throw new APIError('Cannot refer yourself', 400);
  }
  
  // Apply referral
  req.user.referrals.referredBy = referrer._id;
  await req.user.save();
  
  referrer.referrals.referredUsers.push(req.user._id);
  await referrer.save();
  
  // Create referral bonus transaction
  const bonusAmount = 10; // Example bonus amount
  await Transaction.createReferralBonus(referrer._id, bonusAmount, req.user._id);
  
  res.json({
    success: true,
    message: 'Referral code applied successfully'
  });
});

// Get staking details
const getStakingDetails = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const staking = await Staking.find({
    user: req.user._id
  })
  .sort({ createdAt: -1 });
  
  // Calculate total staked amount
  const totalStaked = staking.reduce((total, stake) => {
    if (stake.status === 'active') {
      return total + stake.amount;
    }
    return total;
  }, 0);
  
  // Calculate total rewards
  const totalRewards = staking.reduce((total, stake) => {
    return total + stake.rewards.total;
  }, 0);
  
  res.json({
    success: true,
    staking,
    totalStaked,
    totalRewards
  });
});

// Create staking
const createStaking = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { amount, period } = req.body;
  
  // Check if user has sufficient balance
  if (req.user.wallet.balance < amount) {
    throw new APIError('Insufficient balance', 400);
  }
  
  // Create staking
  const staking = await Staking.createStaking(req.user._id, amount, period);
  
  // Update user balance
  req.user.wallet.balance -= amount;
  await req.user.save();
  
  // Create transaction
  await Transaction.create({
    user: req.user._id,
    type: 'staking',
    amount: -amount,
    status: 'completed',
    metadata: {
      staking: staking._id
    }
  });
  
  res.json({
    success: true,
    staking
  });
});

// Claim staking rewards
const claimStakingRewards = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { stakingId } = req.params;
  
  // Find staking
  const staking = await Staking.findById(stakingId);
  
  if (!staking) {
    throw new APIError('Staking not found', 404);
  }
  
  // Check if user owns the staking
  if (staking.user.toString() !== req.user._id.toString()) {
    throw new APIError('Not authorized to claim rewards', 403);
  }
  
  // Check if staking is active
  if (staking.status !== 'active') {
    throw new APIError('Staking is not active', 400);
  }
  
  // Claim rewards
  await staking.claimRewards();
  
  // Update user balance
  const availableRewards = staking.calculateAvailableRewards();
  req.user.wallet.balance += availableRewards;
  await req.user.save();
  
  // Create transaction
  await Transaction.createStakingReward(
    req.user._id,
    availableRewards,
    staking._id
  );
  
  res.json({
    success: true,
    message: 'Rewards claimed successfully',
    amount: availableRewards
  });
});

// Request unstaking
const requestUnstaking = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { stakingId } = req.params;
  
  // Find staking
  const staking = await Staking.findById(stakingId);
  
  if (!staking) {
    throw new APIError('Staking not found', 404);
  }
  
  // Check if user owns the staking
  if (staking.user.toString() !== req.user._id.toString()) {
    throw new APIError('Not authorized to unstake', 403);
  }
  
  // Check if staking is active
  if (staking.status !== 'active') {
    throw new APIError('Staking is not active', 400);
  }
  
  // Request unstaking
  await staking.requestUnstaking();
  
  res.json({
    success: true,
    message: 'Unstaking requested successfully',
    cooldownEnds: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
  });
});

// Process unstaking
const processUnstaking = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { stakingId } = req.params;
  
  // Find staking
  const staking = await Staking.findById(stakingId);
  
  if (!staking) {
    throw new APIError('Staking not found', 404);
  }
  
  // Check if user owns the staking
  if (staking.user.toString() !== req.user._id.toString()) {
    throw new APIError('Not authorized to process unstaking', 403);
  }
  
  // Check if unstaking is requested
  if (!staking.unstaking.requested) {
    throw new APIError('Unstaking not requested', 400);
  }
  
  // Process unstaking
  await staking.processUnstaking();
  
  // Calculate amount to return (after penalty if any)
  const amountToReturn = staking.amount - staking.unstaking.penalty;
  
  // Update user balance
  req.user.wallet.balance += amountToReturn;
  await req.user.save();
  
  // Create transaction
  await Transaction.create({
    user: req.user._id,
    type: 'unstaking',
    amount: amountToReturn,
    status: 'completed',
    metadata: {
      staking: staking._id
    }
  });
  
  res.json({
    success: true,
    message: 'Unstaking processed successfully',
    amount: amountToReturn,
    penalty: staking.unstaking.penalty
  });
});

module.exports = {
  getUserEarnings,
  getUserNFTs,
  mintAchievementNFT,
  transferNFT,
  getReferralProgram,
  applyReferralCode,
  getStakingDetails,
  createStaking,
  claimStakingRewards,
  requestUnstaking,
  processUnstaking
}; 