const mongoose = require('mongoose');

const achievementSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true
  },
  description: {
    type: String,
    required: true
  },
  image: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: [
      'matchmaking',
      'tournament',
      'social',
      'collection',
      'special'
    ],
    required: true
  },
  criteria: {
    type: {
      type: String,
      enum: [
        'matches_played',
        'matches_won',
        'tournaments_won',
        'total_earnings',
        'referrals',
        'nft_collection',
        'rank_reached',
        'streak',
        'custom'
      ],
      required: true
    },
    threshold: {
      type: Number,
      required: true
    },
    timeframe: {
      type: String,
      enum: ['all_time', 'daily', 'weekly', 'monthly'],
      default: 'all_time'
    },
    customLogic: String // For complex achievement criteria
  },
  rewards: {
    points: {
      type: Number,
      required: true
    },
    nft: {
      type: Boolean,
      default: false
    },
    tokens: {
      type: Number,
      default: 0
    },
    specialTitle: String
  },
  progress: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    currentValue: {
      type: Number,
      default: 0
    },
    completed: {
      type: Boolean,
      default: false
    },
    completedAt: Date
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Update user progress for an achievement
achievementSchema.methods.updateProgress = async function(userId, value) {
  const progress = this.progress.find(p => 
    p.user.toString() === userId.toString()
  );

  if (!progress) {
    this.progress.push({
      user: userId,
      currentValue: value
    });
  } else {
    progress.currentValue = value;
    
    if (!progress.completed && 
        progress.currentValue >= this.criteria.threshold) {
      progress.completed = true;
      progress.completedAt = new Date();
    }
  }

  return this.save();
};

// Check if user has completed the achievement
achievementSchema.methods.isCompleted = function(userId) {
  const progress = this.progress.find(p => 
    p.user.toString() === userId.toString()
  );
  
  return progress ? progress.completed : false;
};

// Get user's progress for the achievement
achievementSchema.methods.getUserProgress = function(userId) {
  const progress = this.progress.find(p => 
    p.user.toString() === userId.toString()
  );
  
  return progress ? {
    currentValue: progress.currentValue,
    completed: progress.completed,
    completedAt: progress.completedAt,
    percentage: Math.min(
      (progress.currentValue / this.criteria.threshold) * 100,
      100
    )
  } : {
    currentValue: 0,
    completed: false,
    percentage: 0
  };
};

// Create matchmaking achievements
achievementSchema.statics.createMatchmakingAchievements = async function() {
  const achievements = [
    {
      name: 'First Victory',
      description: 'Win your first match',
      image: 'first-victory.png',
      category: 'matchmaking',
      criteria: {
        type: 'matches_won',
        threshold: 1
      },
      rewards: {
        points: 100,
        tokens: 10
      }
    },
    {
      name: 'Rising Star',
      description: 'Win 10 matches',
      image: 'rising-star.png',
      category: 'matchmaking',
      criteria: {
        type: 'matches_won',
        threshold: 10
      },
      rewards: {
        points: 500,
        tokens: 50,
        nft: true
      }
    },
    {
      name: 'Unstoppable',
      description: 'Win 5 matches in a row',
      image: 'unstoppable.png',
      category: 'matchmaking',
      criteria: {
        type: 'streak',
        threshold: 5
      },
      rewards: {
        points: 1000,
        tokens: 100,
        nft: true
      }
    }
  ];

  return this.insertMany(achievements);
};

// Create tournament achievements
achievementSchema.statics.createTournamentAchievements = async function() {
  const achievements = [
    {
      name: 'Tournament Champion',
      description: 'Win your first tournament',
      image: 'tournament-champion.png',
      category: 'tournament',
      criteria: {
        type: 'tournaments_won',
        threshold: 1
      },
      rewards: {
        points: 1000,
        tokens: 200,
        nft: true
      }
    },
    {
      name: 'Tournament Master',
      description: 'Win 5 tournaments',
      image: 'tournament-master.png',
      category: 'tournament',
      criteria: {
        type: 'tournaments_won',
        threshold: 5
      },
      rewards: {
        points: 5000,
        tokens: 1000,
        nft: true,
        specialTitle: 'Tournament Master'
      }
    }
  ];

  return this.insertMany(achievements);
};

const Achievement = mongoose.model('Achievement', achievementSchema);

module.exports = Achievement; 