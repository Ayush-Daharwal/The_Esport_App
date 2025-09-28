const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  game: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Game',
    required: true
  },
  mode: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['waiting', 'active', 'completed', 'cancelled'],
    default: 'waiting'
  },
  players: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    team: {
      type: String,
      enum: ['red', 'blue', 'none'],
      default: 'none'
    },
    score: {
      type: Number,
      default: 0
    },
    kills: {
      type: Number,
      default: 0
    },
    deaths: {
      type: Number,
      default: 0
    },
    assists: {
      type: Number,
      default: 0
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  settings: {
    region: {
      type: String,
      required: true
    },
    skillLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'Pro'],
      required: true
    },
    maxPlayers: {
      type: Number,
      required: true
    },
    isPrivate: {
      type: Boolean,
      default: false
    },
    password: String,
    entryFee: {
      type: Number,
      default: 0
    },
    prizePool: {
      type: Number,
      default: 0
    }
  },
  matchmaking: {
    queueStartedAt: Date,
    matchFoundAt: Date,
    matchStartedAt: Date,
    matchEndedAt: Date,
    averageWaitTime: Number,
    skillRange: {
      min: Number,
      max: Number
    }
  },
  results: {
    winner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    winningTeam: {
      type: String,
      enum: ['red', 'blue', 'none']
    },
    matchDuration: Number,
    highlights: [{
      type: String
    }],
    replayUrl: String
  },
  rewards: {
    distributed: {
      type: Boolean,
      default: false
    },
    distribution: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      amount: Number,
      type: {
        type: String,
        enum: ['win', 'participation', 'bonus']
      }
    }]
  }
}, {
  timestamps: true
});

// Check if match is full
matchSchema.methods.isFull = function() {
  return this.players.length >= this.settings.maxPlayers;
};

// Add player to match
matchSchema.methods.addPlayer = async function(userId) {
  if (this.isFull()) {
    throw new Error('Match is full');
  }

  if (this.players.some(p => p.user.toString() === userId.toString())) {
    throw new Error('Player already in match');
  }

  this.players.push({
    user: userId,
    joinedAt: new Date()
  });

  return this.save();
};

// Remove player from match
matchSchema.methods.removePlayer = async function(userId) {
  this.players = this.players.filter(p => p.user.toString() !== userId.toString());
  return this.save();
};

// Start match
matchSchema.methods.startMatch = async function() {
  if (this.players.length < 2) {
    throw new Error('Not enough players to start match');
  }

  this.status = 'active';
  this.matchmaking.matchStartedAt = new Date();
  return this.save();
};

// End match
matchSchema.methods.endMatch = async function(winnerId, winningTeam) {
  this.status = 'completed';
  this.matchmaking.matchEndedAt = new Date();
  this.results.winner = winnerId;
  this.results.winningTeam = winningTeam;
  this.results.matchDuration = 
    this.matchmaking.matchEndedAt - this.matchmaking.matchStartedAt;
  
  return this.save();
};

// Distribute rewards
matchSchema.methods.distributeRewards = async function() {
  if (this.rewards.distributed) {
    throw new Error('Rewards already distributed');
  }

  const winner = this.players.find(p => p.user.toString() === this.results.winner.toString());
  if (winner) {
    this.rewards.distribution.push({
      user: winner.user,
      amount: this.settings.prizePool,
      type: 'win'
    });
  }

  // Add participation rewards
  this.players.forEach(player => {
    if (player.user.toString() !== this.results.winner.toString()) {
      this.rewards.distribution.push({
        user: player.user,
        amount: this.settings.entryFee * 0.1, // 10% of entry fee as participation reward
        type: 'participation'
      });
    }
  });

  this.rewards.distributed = true;
  return this.save();
};

const Match = mongoose.model('Match', matchSchema);

module.exports = Match; 