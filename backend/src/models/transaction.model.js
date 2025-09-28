const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: [
      'match_win',
      'match_participation',
      'staking_reward',
      'referral_bonus',
      'deposit',
      'withdrawal',
      'entry_fee',
      'refund'
    ],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'USDT'
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'cancelled'],
    default: 'pending'
  },
  reference: {
    type: String,
    required: true,
    unique: true
  },
  metadata: {
    match: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match'
    },
    tournament: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tournament'
    },
    staking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staking'
    },
    referral: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    walletAddress: String,
    transactionHash: String,
    blockchain: {
      type: String,
      enum: ['ethereum', 'binance', 'polygon']
    }
  },
  description: String,
  error: {
    code: String,
    message: String
  }
}, {
  timestamps: true
});

// Generate unique reference
transactionSchema.statics.generateReference = function() {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `TXN-${timestamp}-${random}`.toUpperCase();
};

// Create deposit transaction
transactionSchema.statics.createDeposit = async function(userId, amount, walletAddress, blockchain) {
  const reference = this.generateReference();
  
  return this.create({
    user: userId,
    type: 'deposit',
    amount,
    reference,
    metadata: {
      walletAddress,
      blockchain
    },
    description: `Deposit of ${amount} ${this.currency} from ${walletAddress}`
  });
};

// Create withdrawal transaction
transactionSchema.statics.createWithdrawal = async function(userId, amount, walletAddress, blockchain) {
  const reference = this.generateReference();
  
  return this.create({
    user: userId,
    type: 'withdrawal',
    amount: -amount, // Negative amount for withdrawal
    reference,
    metadata: {
      walletAddress,
      blockchain
    },
    description: `Withdrawal of ${amount} ${this.currency} to ${walletAddress}`
  });
};

// Create match reward transaction
transactionSchema.statics.createMatchReward = async function(userId, amount, matchId, type) {
  const reference = this.generateReference();
  
  return this.create({
    user: userId,
    type: `match_${type}`,
    amount,
    reference,
    metadata: {
      match: matchId
    },
    description: `${type.charAt(0).toUpperCase() + type.slice(1)} reward from match`
  });
};

// Create staking reward transaction
transactionSchema.statics.createStakingReward = async function(userId, amount, stakingId) {
  const reference = this.generateReference();
  
  return this.create({
    user: userId,
    type: 'staking_reward',
    amount,
    reference,
    metadata: {
      staking: stakingId
    },
    description: `Staking reward of ${amount} ${this.currency}`
  });
};

// Create referral bonus transaction
transactionSchema.statics.createReferralBonus = async function(userId, amount, referredUserId) {
  const reference = this.generateReference();
  
  return this.create({
    user: userId,
    type: 'referral_bonus',
    amount,
    reference,
    metadata: {
      referral: referredUserId
    },
    description: `Referral bonus for inviting user`
  });
};

// Mark transaction as completed
transactionSchema.methods.complete = async function(transactionHash) {
  this.status = 'completed';
  this.metadata.transactionHash = transactionHash;
  return this.save();
};

// Mark transaction as failed
transactionSchema.methods.fail = async function(errorCode, errorMessage) {
  this.status = 'failed';
  this.error = {
    code: errorCode,
    message: errorMessage
  };
  return this.save();
};

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = Transaction; 