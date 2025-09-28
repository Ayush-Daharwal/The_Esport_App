const mongoose = require('mongoose');

const nftSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  image: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['achievement', 'rank', 'special', 'tournament'],
    required: true
  },
  rarity: {
    type: String,
    enum: ['common', 'rare', 'epic', 'legendary'],
    required: true
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  metadata: {
    tokenId: String,
    contractAddress: String,
    blockchain: {
      type: String,
      enum: ['ethereum', 'binance', 'polygon'],
      default: 'polygon'
    },
    attributes: [{
      trait_type: String,
      value: String
    }],
    achievement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Achievement'
    },
    tournament: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tournament'
    }
  },
  status: {
    type: String,
    enum: ['minted', 'transferred', 'burned'],
    default: 'minted'
  },
  mintedAt: Date,
  transferredAt: Date,
  burnedAt: Date
}, {
  timestamps: true
});

// Mint new NFT
nftSchema.statics.mint = async function(data) {
  const nft = new this({
    ...data,
    status: 'minted',
    mintedAt: new Date()
  });
  
  return nft.save();
};

// Transfer NFT to new owner
nftSchema.methods.transfer = async function(newOwnerId) {
  this.owner = newOwnerId;
  this.status = 'transferred';
  this.transferredAt = new Date();
  return this.save();
};

// Burn NFT
nftSchema.methods.burn = async function() {
  this.status = 'burned';
  this.burnedAt = new Date();
  return this.save();
};

// Create achievement NFT
nftSchema.statics.createAchievementNFT = async function(achievement, user) {
  const rarity = determineRarity(achievement);
  
  return this.mint({
    name: `${achievement.name} Achievement`,
    description: achievement.description,
    image: achievement.image,
    type: 'achievement',
    rarity,
    owner: user._id,
    metadata: {
      achievement: achievement._id,
      attributes: [
        {
          trait_type: 'Achievement',
          value: achievement.name
        },
        {
          trait_type: 'Rarity',
          value: rarity
        }
      ]
    }
  });
};

// Create rank NFT
nftSchema.statics.createRankNFT = async function(rank, user) {
  const rarity = determineRarityByRank(rank);
  
  return this.mint({
    name: `${rank} Rank Badge`,
    description: `Official ${rank} rank badge for ${user.username}`,
    image: `rank-${rank.toLowerCase()}.png`,
    type: 'rank',
    rarity,
    owner: user._id,
    metadata: {
      attributes: [
        {
          trait_type: 'Rank',
          value: rank
        },
        {
          trait_type: 'Rarity',
          value: rarity
        }
      ]
    }
  });
};

// Helper function to determine NFT rarity based on achievement
function determineRarity(achievement) {
  // Example logic - adjust based on your requirements
  if (achievement.points >= 1000) return 'legendary';
  if (achievement.points >= 500) return 'epic';
  if (achievement.points >= 100) return 'rare';
  return 'common';
}

// Helper function to determine NFT rarity based on rank
function determineRarityByRank(rank) {
  const rankRarity = {
    'Grandmaster': 'legendary',
    'Master': 'epic',
    'Diamond': 'rare',
    'Platinum': 'rare',
    'Gold': 'common',
    'Silver': 'common',
    'Bronze': 'common'
  };
  
  return rankRarity[rank] || 'common';
}

const NFT = mongoose.model('NFT', nftSchema);

module.exports = NFT; 