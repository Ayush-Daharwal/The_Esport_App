const mongoose = require('mongoose');

const tournamentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  game: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Game',
    required: true
  },
  type: {
    type: String,
    enum: ['single_elimination', 'double_elimination', 'round_robin', 'swiss'],
    required: true
  },
  status: {
    type: String,
    enum: ['upcoming', 'registration', 'in_progress', 'completed', 'cancelled'],
    default: 'upcoming'
  },
  schedule: {
    registrationStart: {
      type: Date,
      required: true
    },
    registrationEnd: {
      type: Date,
      required: true
    },
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    }
  },
  settings: {
    maxTeams: {
      type: Number,
      required: true
    },
    minTeams: {
      type: Number,
      required: true
    },
    teamSize: {
      type: Number,
      required: true
    },
    entryFee: {
      type: Number,
      required: true
    },
    prizePool: {
      type: Number,
      required: true
    },
    prizeDistribution: [{
      position: Number,
      percentage: Number,
      amount: Number
    }],
    rules: [String],
    region: {
      type: String,
      required: true
    },
    skillLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'Pro', 'All'],
      default: 'All'
    }
  },
  teams: [{
    name: String,
    captain: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    players: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    seed: Number,
    status: {
      type: String,
      enum: ['registered', 'checked_in', 'eliminated', 'winner'],
      default: 'registered'
    },
    matches: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match'
    }],
    score: {
      type: Number,
      default: 0
    }
  }],
  brackets: {
    rounds: [{
      roundNumber: Number,
      matches: [{
        matchId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Match'
        },
        team1: {
          teamId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Team'
          },
          score: Number
        },
        team2: {
          teamId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Team'
          },
          score: Number
        },
        winner: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Team'
        },
        status: {
          type: String,
          enum: ['pending', 'in_progress', 'completed'],
          default: 'pending'
        }
      }]
    }]
  },
  sponsors: [{
    name: String,
    logo: String,
    contribution: Number
  }],
  stream: {
    platform: String,
    url: String,
    isLive: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

// Register a team for the tournament
tournamentSchema.methods.registerTeam = async function(teamData) {
  if (this.status !== 'registration') {
    throw new Error('Tournament registration is not open');
  }

  if (this.teams.length >= this.settings.maxTeams) {
    throw new Error('Tournament is full');
  }

  if (this.teams.some(t => t.captain.toString() === teamData.captain.toString())) {
    throw new Error('Captain is already registered in another team');
  }

  this.teams.push({
    ...teamData,
    status: 'registered'
  });

  return this.save();
};

// Start the tournament
tournamentSchema.methods.startTournament = async function() {
  if (this.teams.length < this.settings.minTeams) {
    throw new Error('Not enough teams to start tournament');
  }

  this.status = 'in_progress';
  
  // Generate initial brackets based on tournament type
  this.brackets = generateBrackets(this.type, this.teams);
  
  return this.save();
};

// Update match result
tournamentSchema.methods.updateMatchResult = async function(roundNumber, matchIndex, result) {
  const round = this.brackets.rounds[roundNumber];
  const match = round.matches[matchIndex];
  
  match.team1.score = result.team1Score;
  match.team2.score = result.team2Score;
  match.winner = result.winner;
  match.status = 'completed';
  
  // Update team status
  const winnerTeam = this.teams.find(t => t._id.toString() === result.winner.toString());
  const loserTeam = this.teams.find(t => 
    t._id.toString() === (result.winner.toString() === match.team1.teamId.toString() ? 
      match.team2.teamId.toString() : match.team1.teamId.toString())
  );
  
  if (this.type === 'single_elimination') {
    loserTeam.status = 'eliminated';
  }
  
  // Check if tournament is complete
  if (this.teams.filter(t => t.status !== 'eliminated').length === 1) {
    const winner = this.teams.find(t => t.status !== 'eliminated');
    winner.status = 'winner';
    this.status = 'completed';
  }
  
  return this.save();
};

// Helper function to generate tournament brackets
function generateBrackets(type, teams) {
  const brackets = {
    rounds: []
  };
  
  switch (type) {
    case 'single_elimination':
      brackets.rounds = generateSingleEliminationBrackets(teams);
      break;
    case 'double_elimination':
      brackets.rounds = generateDoubleEliminationBrackets(teams);
      break;
    case 'round_robin':
      brackets.rounds = generateRoundRobinBrackets(teams);
      break;
    case 'swiss':
      brackets.rounds = generateSwissBrackets(teams);
      break;
  }
  
  return brackets;
}

// Helper function to generate single elimination brackets
function generateSingleEliminationBrackets(teams) {
  const rounds = [];
  const numRounds = Math.ceil(Math.log2(teams.length));
  
  // First round
  const firstRound = {
    roundNumber: 1,
    matches: []
  };
  
  // Shuffle teams and create matches
  const shuffledTeams = [...teams].sort(() => Math.random() - 0.5);
  
  for (let i = 0; i < shuffledTeams.length; i += 2) {
    if (i + 1 < shuffledTeams.length) {
      firstRound.matches.push({
        team1: {
          teamId: shuffledTeams[i]._id,
          score: 0
        },
        team2: {
          teamId: shuffledTeams[i + 1]._id,
          score: 0
        },
        status: 'pending'
      });
    }
  }
  
  rounds.push(firstRound);
  
  // Generate subsequent rounds
  for (let round = 2; round <= numRounds; round++) {
    const numMatches = Math.pow(2, numRounds - round);
    const roundMatches = [];
    
    for (let i = 0; i < numMatches; i++) {
      roundMatches.push({
        team1: { score: 0 },
        team2: { score: 0 },
        status: 'pending'
      });
    }
    
    rounds.push({
      roundNumber: round,
      matches: roundMatches
    });
  }
  
  return rounds;
}

// Additional helper functions for other bracket types would go here
// generateDoubleEliminationBrackets, generateRoundRobinBrackets, generateSwissBrackets

const Tournament = mongoose.model('Tournament', tournamentSchema);

module.exports = Tournament; 