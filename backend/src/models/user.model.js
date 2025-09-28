const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: function() {
      return !this.googleId && !this.discordId && !this.appleId;
    }
  },
  googleId: String,
  discordId: String,
  appleId: String,
  walletAddress: String,
  profile: {
    avatar: String,
    rank: {
      type: String,
      enum: ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Master', 'Grandmaster'],
      default: 'Bronze'
    },
    achievements: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Achievement'
    }],
    bio: String,
    location: String,
    timezone: String
  },
  gaming: {
    preferredGames: [{
      type: String,
      enum: ['Valorant', 'COD', 'BGMI', 'FIFA', 'Free Fire']
    }],
    skillLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'Pro'],
      default: 'Beginner'
    },
    stats: {
      matchesPlayed: { type: Number, default: 0 },
      wins: { type: Number, default: 0 },
      losses: { type: Number, default: 0 },
      draws: { type: Number, default: 0 }
    }
  },
  wallet: {
    balance: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'USDT'
    },
    transactions: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction'
    }]
  },
  staking: {
    stakedAmount: {
      type: Number,
      default: 0
    },
    stakingPeriod: {
      type: Number,
      default: 0
    },
    startDate: Date,
    endDate: Date,
    rewards: {
      type: Number,
      default: 0
    }
  },
  nfts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'NFT'
  }],
  referrals: {
    code: String,
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    referredUsers: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    earnings: {
      type: Number,
      default: 0
    }
  },
  kyc: {
    verified: {
      type: Boolean,
      default: false
    },
    documents: [{
      type: String,
      enum: ['ID', 'Passport', 'Driving License'],
      required: function() {
        return this.kyc.verified;
      }
    }],
    verificationDate: Date
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: Date
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Generate referral code
userSchema.methods.generateReferralCode = function() {
  return this.username.substring(0, 4).toUpperCase() + 
         Math.random().toString(36).substring(2, 6).toUpperCase();
};

const User = mongoose.model('User', userSchema);

module.exports = User; 