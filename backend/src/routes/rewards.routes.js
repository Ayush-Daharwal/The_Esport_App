const express = require('express');
const router = express.Router();
const rewardsController = require('../controllers/rewards.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { requireKYC } = require('../middleware/auth.middleware');

// Earnings routes
router.get('/earnings', verifyToken, rewardsController.getUserEarnings);

// NFT routes
router.get('/nfts', verifyToken, rewardsController.getUserNFTs);
router.post('/nfts/mint/:achievementId', verifyToken, rewardsController.mintAchievementNFT);
router.post('/nfts/:nftId/transfer', verifyToken, rewardsController.transferNFT);

// Referral routes
router.get('/referral', verifyToken, rewardsController.getReferralProgram);
router.post('/referral/apply', verifyToken, rewardsController.applyReferralCode);

// Staking routes
router.get('/staking', verifyToken, rewardsController.getStakingDetails);
router.post('/staking', verifyToken, rewardsController.createStaking);
router.post('/staking/:stakingId/claim', verifyToken, rewardsController.claimStakingRewards);
router.post('/staking/:stakingId/unstake/request', verifyToken, rewardsController.requestUnstaking);
router.post('/staking/:stakingId/unstake/process', verifyToken, rewardsController.processUnstaking);

module.exports = router; 