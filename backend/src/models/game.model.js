const mongoose = require('mongoose');

const gameSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  image: {
    type: String,
    required: true
  },
  playerCount: {
    type: Number,
    default: 0
  },
  rating: {
    type: Number,
    default: 0
  },
  modes: [{
    name: {
      type: String,
      required: true
    },
    minPlayers: {
      type: Number,
      required: true
    },
    maxPlayers: {
      type: Number,
      required: true
    },
    description: String
  }],
  regions: [{
    name: {
      type: String,
      required: true
    },
    serverUrl: String,
    latency: Number
  }],
  skillLevels: [{
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced', 'Pro']
  }],
  tournaments: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tournament'
  }],
  activeMatches: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Match'
  }],
  leaderboard: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    rank: Number,
    score: Number,
    wins: Number
  }],
  settings: {
    entryFee: {
      type: Number,
      default: 0
    },
    prizePool: {
      type: Number,
      default: 0
    },
    matchDuration: Number,
    isActive: {
      type: Boolean,
      default: true
    }
  }
}, {
  timestamps: true
});

// Update player count
gameSchema.methods.updatePlayerCount = async function() {
  this.playerCount = await this.model('Match').countDocuments({
    game: this._id,
    status: 'active'
  });
  return this.save();
};

// Add player to leaderboard
gameSchema.methods.addToLeaderboard = async function(userId, score, wins) {
  const existingEntry = this.leaderboard.find(entry => 
    entry.user.toString() === userId.toString()
  );

  if (existingEntry) {
    existingEntry.score += score;
    existingEntry.wins += wins;
  } else {
    this.leaderboard.push({
      user: userId,
      score,
      wins
    });
  }

  // Sort leaderboard by score
  this.leaderboard.sort((a, b) => b.score - a.score);
  
  // Update ranks
  this.leaderboard.forEach((entry, index) => {
    entry.rank = index + 1;
  });

  return this.save();
};

const Game = mongoose.model('Game', gameSchema);

module.exports = Game; 