const User = require('../models/user.model');
const Transaction = require('../models/transaction.model');
const { APIError } = require('../middleware/error.middleware');
const { asyncHandler } = require('../middleware/error.middleware');
const { ethers } = require('ethers');
const Web3 = require('web3');

// Get wallet details
const getWalletDetails = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  // Get user with populated transactions
  const user = await User.findById(req.user._id)
    .select('wallet transactions')
    .populate({
      path: 'transactions',
      match: { type: { $in: ['deposit', 'withdrawal', 'transfer_in', 'transfer_out'] } },
      options: { sort: { createdAt: -1 }, limit: 10 }
    });
  
  // Calculate total deposits and withdrawals
  const transactions = await Transaction.find({
    user: req.user._id,
    type: { $in: ['deposit', 'withdrawal'] },
    status: 'completed'
  });
  
  const totalDeposits = transactions
    .filter(tx => tx.type === 'deposit')
    .reduce((total, tx) => total + tx.amount, 0);
  
  const totalWithdrawals = transactions
    .filter(tx => tx.type === 'withdrawal')
    .reduce((total, tx) => total + tx.amount, 0);
  
  res.json({
    success: true,
    wallet: user.wallet,
    recentTransactions: user.transactions,
    stats: {
      totalDeposits,
      totalWithdrawals,
      netDeposits: totalDeposits - totalWithdrawals
    }
  });
});

// Connect wallet
const connectWallet = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { address, chainId } = req.body;
  
  // Validate Ethereum address
  if (!ethers.utils.isAddress(address)) {
    throw new APIError('Invalid Ethereum address', 400);
  }
  
  // Check if address is already connected to another account
  const existingUser = await User.findOne({
    'wallet.address': address,
    _id: { $ne: req.user._id }
  });
  
  if (existingUser) {
    throw new APIError('Wallet address already connected to another account', 400);
  }
  
  // Update user wallet
  req.user.wallet.address = address;
  req.user.wallet.chainId = chainId || 1; // Default to Ethereum mainnet
  req.user.wallet.isConnected = true;
  req.user.wallet.lastConnected = new Date();
  
  await req.user.save();
  
  // Create transaction record
  await Transaction.create({
    user: req.user._id,
    type: 'wallet_connect',
    amount: 0,
    status: 'completed',
    metadata: {
      address,
      chainId: req.user.wallet.chainId
    }
  });
  
  res.json({
    success: true,
    wallet: req.user.wallet
  });
});

// Disconnect wallet
const disconnectWallet = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  // Check if wallet is connected
  if (!req.user.wallet.isConnected) {
    throw new APIError('Wallet not connected', 400);
  }
  
  // Update user wallet
  req.user.wallet.isConnected = false;
  req.user.wallet.lastDisconnected = new Date();
  
  await req.user.save();
  
  // Create transaction record
  await Transaction.create({
    user: req.user._id,
    type: 'wallet_disconnect',
    amount: 0,
    status: 'completed',
    metadata: {
      address: req.user.wallet.address,
      chainId: req.user.wallet.chainId
    }
  });
  
  res.json({
    success: true,
    message: 'Wallet disconnected successfully'
  });
});

// Deposit funds
const depositFunds = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { amount, txHash } = req.body;
  
  // Validate amount
  if (!amount || amount <= 0) {
    throw new APIError('Invalid deposit amount', 400);
  }
  
  // Check if transaction hash is valid
  if (!txHash || !/^0x([A-Fa-f0-9]{64})$/.test(txHash)) {
    throw new APIError('Invalid transaction hash', 400);
  }
  
  // Check if transaction hash is already used
  const existingTx = await Transaction.findOne({
    'metadata.txHash': txHash,
    type: 'deposit'
  });
  
  if (existingTx) {
    throw new APIError('Transaction hash already used', 400);
  }
  
  // Create pending deposit transaction
  const transaction = await Transaction.create({
    user: req.user._id,
    type: 'deposit',
    amount,
    status: 'pending',
    metadata: {
      txHash,
      timestamp: new Date()
    }
  });
  
  // In a real implementation, you would verify the transaction on the blockchain
  // For this example, we'll simulate a successful deposit after a delay
  
  // Simulate blockchain verification (in production, this would be a webhook or event)
  setTimeout(async () => {
    try {
      // Update transaction status
      transaction.status = 'completed';
      await transaction.save();
      
      // Update user balance
      req.user.wallet.balance += amount;
      await req.user.save();
      
      console.log(`Deposit of ${amount} completed for user ${req.user._id}`);
    } catch (error) {
      console.error('Error processing deposit:', error);
      transaction.status = 'failed';
      transaction.metadata.error = error.message;
      await transaction.save();
    }
  }, 5000); // Simulate 5 second delay
  
  res.json({
    success: true,
    message: 'Deposit initiated',
    transaction
  });
});

// Withdraw funds
const withdrawFunds = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { amount, address } = req.body;
  
  // Validate amount
  if (!amount || amount <= 0) {
    throw new APIError('Invalid withdrawal amount', 400);
  }
  
  // Validate Ethereum address
  if (!ethers.utils.isAddress(address)) {
    throw new APIError('Invalid Ethereum address', 400);
  }
  
  // Check if user has sufficient balance
  if (req.user.wallet.balance < amount) {
    throw new APIError('Insufficient balance', 400);
  }
  
  // Check if user has completed KYC
  if (!req.user.kyc.isVerified) {
    throw new APIError('KYC verification required for withdrawals', 403);
  }
  
  // Create withdrawal transaction
  const transaction = await Transaction.create({
    user: req.user._id,
    type: 'withdrawal',
    amount: -amount, // Negative amount for withdrawal
    status: 'pending',
    metadata: {
      address,
      timestamp: new Date()
    }
  });
  
  // Update user balance immediately (in a real implementation, this would happen after blockchain confirmation)
  req.user.wallet.balance -= amount;
  await req.user.save();
  
  // In a real implementation, you would initiate a blockchain transaction here
  // For this example, we'll simulate a successful withdrawal after a delay
  
  // Simulate blockchain transaction (in production, this would be a webhook or event)
  setTimeout(async () => {
    try {
      // Update transaction status
      transaction.status = 'completed';
      await transaction.save();
      
      console.log(`Withdrawal of ${amount} completed for user ${req.user._id} to ${address}`);
    } catch (error) {
      console.error('Error processing withdrawal:', error);
      
      // Revert user balance if withdrawal fails
      req.user.wallet.balance += amount;
      await req.user.save();
      
      transaction.status = 'failed';
      transaction.metadata.error = error.message;
      await transaction.save();
    }
  }, 10000); // Simulate 10 second delay
  
  res.json({
    success: true,
    message: 'Withdrawal initiated',
    transaction
  });
});

// Transfer funds to another user
const transferFunds = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { amount, recipientId } = req.body;
  
  // Validate amount
  if (!amount || amount <= 0) {
    throw new APIError('Invalid transfer amount', 400);
  }
  
  // Check if user has sufficient balance
  if (req.user.wallet.balance < amount) {
    throw new APIError('Insufficient balance', 400);
  }
  
  // Find recipient
  const recipient = await User.findById(recipientId);
  
  if (!recipient) {
    throw new APIError('Recipient not found', 404);
  }
  
  // Check if recipient is the same as sender
  if (recipient._id.toString() === req.user._id.toString()) {
    throw new APIError('Cannot transfer funds to yourself', 400);
  }
  
  // Create outgoing transaction
  const outgoingTx = await Transaction.create({
    user: req.user._id,
    type: 'transfer_out',
    amount: -amount, // Negative amount for outgoing transfer
    status: 'completed',
    metadata: {
      recipient: recipient._id,
      timestamp: new Date()
    }
  });
  
  // Create incoming transaction for recipient
  const incomingTx = await Transaction.create({
    user: recipient._id,
    type: 'transfer_in',
    amount,
    status: 'completed',
    metadata: {
      sender: req.user._id,
      timestamp: new Date()
    }
  });
  
  // Update balances
  req.user.wallet.balance -= amount;
  await req.user.save();
  
  recipient.wallet.balance += amount;
  await recipient.save();
  
  res.json({
    success: true,
    message: 'Transfer completed successfully',
    transaction: outgoingTx
  });
});

// Get transaction history
const getTransactionHistory = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { type, status, limit = 20, page = 1 } = req.query;
  
  // Build query
  const query = { user: req.user._id };
  
  if (type) {
    query.type = type;
  }
  
  if (status) {
    query.status = status;
  }
  
  // Get transactions with pagination
  const transactions = await Transaction.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit));
  
  // Get total count for pagination
  const total = await Transaction.countDocuments(query);
  
  res.json({
    success: true,
    count: transactions.length,
    total,
    page: parseInt(page),
    pages: Math.ceil(total / limit),
    transactions
  });
});

// Get transaction details
const getTransactionDetails = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { transactionId } = req.params;
  
  // Find transaction
  const transaction = await Transaction.findById(transactionId);
  
  if (!transaction) {
    throw new APIError('Transaction not found', 404);
  }
  
  // Check if user owns the transaction
  if (transaction.user.toString() !== req.user._id.toString()) {
    throw new APIError('Not authorized to view this transaction', 403);
  }
  
  // For transfers, get recipient/sender details
  let relatedUser = null;
  
  if (transaction.type === 'transfer_out' && transaction.metadata.recipient) {
    relatedUser = await User.findById(transaction.metadata.recipient)
      .select('username profile.avatar');
  } else if (transaction.type === 'transfer_in' && transaction.metadata.sender) {
    relatedUser = await User.findById(transaction.metadata.sender)
      .select('username profile.avatar');
  }
  
  res.json({
    success: true,
    transaction,
    relatedUser
  });
});

// Verify deposit transaction
const verifyDeposit = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { txHash } = req.params;
  
  // Find transaction
  const transaction = await Transaction.findOne({
    'metadata.txHash': txHash,
    user: req.user._id,
    type: 'deposit'
  });
  
  if (!transaction) {
    throw new APIError('Transaction not found', 404);
  }
  
  // In a real implementation, you would verify the transaction on the blockchain
  // For this example, we'll return the transaction status
  
  res.json({
    success: true,
    status: transaction.status,
    transaction
  });
});

module.exports = {
  getWalletDetails,
  connectWallet,
  disconnectWallet,
  depositFunds,
  withdrawFunds,
  transferFunds,
  getTransactionHistory,
  getTransactionDetails,
  verifyDeposit
}; 