const mongoose = require('mongoose');

const stakingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  period: {
    type: Number,
    required: true,
    enum: [30, 90, 180, 365] // Days
  },
  apy: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'cancelled'],
    default: 'active'
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  rewards: {
    total: {
      type: Number,
      default: 0
    },
    lastClaimed: Date,
    nextClaim: Date,
    history: [{
      amount: Number,
      claimedAt: Date,
      transaction: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Transaction'
      }
    }]
  },
  unstaking: {
    requested: {
      type: Boolean,
      default: false
    },
    requestedAt: Date,
    processedAt: Date,
    penalty: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Calculate total rewards
stakingSchema.methods.calculateTotalRewards = function() {
  const now = new Date();
  const daysStaked = Math.floor((now - this.startDate) / (1000 * 60 * 60 * 24));
  const totalRewards = (this.amount * this.apy / 100) * (daysStaked / 365);
  return Math.min(totalRewards, this.amount * (this.apy / 100));
};

// Calculate available rewards since last claim
stakingSchema.methods.calculateAvailableRewards = function() {
  const lastClaimDate = this.rewards.lastClaimed || this.startDate;
  const now = new Date();
  const daysSinceLastClaim = Math.floor((now - lastClaimDate) / (1000 * 60 * 60 * 24));
  const availableRewards = (this.amount * this.apy / 100) * (daysSinceLastClaim / 365);
  return Math.min(availableRewards, this.amount * (this.apy / 100) - this.rewards.total);
};

// Claim rewards
stakingSchema.methods.claimRewards = async function() {
  const availableRewards = this.calculateAvailableRewards();
  
  if (availableRewards <= 0) {
    throw new Error('No rewards available to claim');
  }
  
  this.rewards.total += availableRewards;
  this.rewards.lastClaimed = new Date();
  this.rewards.nextClaim = new Date(Date.now() + 24 * 60 * 60 * 1000); // Next claim in 24 hours
  
  this.rewards.history.push({
    amount: availableRewards,
    claimedAt: new Date()
  });
  
  return this.save();
};

// Request unstaking
stakingSchema.methods.requestUnstaking = async function() {
  if (this.status !== 'active') {
    throw new Error('Staking is not active');
  }
  
  const now = new Date();
  const daysStaked = Math.floor((now - this.startDate) / (1000 * 60 * 60 * 24));
  
  // Calculate penalty if unstaking before minimum period
  let penalty = 0;
  if (daysStaked < this.period) {
    penalty = this.amount * 0.1; // 10% penalty
  }
  
  this.unstaking = {
    requested: true,
    requestedAt: now,
    penalty
  };
  
  return this.save();
};

// Process unstaking
stakingSchema.methods.processUnstaking = async function() {
  if (!this.unstaking.requested) {
    throw new Error('Unstaking not requested');
  }
  
  const now = new Date();
  const daysSinceRequest = Math.floor((now - this.unstaking.requestedAt) / (1000 * 60 * 60 * 24));
  
  if (daysSinceRequest < 7) { // 7-day cooldown period
    throw new Error('Unstaking cooldown period not completed');
  }
  
  this.status = 'completed';
  this.unstaking.processedAt = now;
  
  return this.save();
};

// Create new staking
stakingSchema.statics.createStaking = async function(userId, amount, period) {
  const apy = getApyForPeriod(period);
  const startDate = new Date();
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + period);
  
  return this.create({
    user: userId,
    amount,
    period,
    apy,
    startDate,
    endDate
  });
};

// Helper function to get APY for staking period
function getApyForPeriod(period) {
  const apyRates = {
    30: 5,   // 5% APY for 30 days
    90: 10,  // 10% APY for 90 days
    180: 15, // 15% APY for 180 days
    365: 20  // 20% APY for 365 days
  };
  
  return apyRates[period] || 5;
}

const Staking = mongoose.model('Staking', stakingSchema);

module.exports = Staking; 