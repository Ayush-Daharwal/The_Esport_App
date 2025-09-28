const Game = require('../models/game.model');
const Match = require('../models/match.model');
const Tournament = require('../models/tournament.model');
const User = require('../models/user.model');
const { APIError } = require('../middleware/error.middleware');
const { asyncHandler } = require('../middleware/error.middleware');

// Get all games
const getAllGames = asyncHandler(async (req, res) => {
  const games = await Game.find()
    .select('name description image playerCount rating modes regions skillLevels')
    .sort({ playerCount: -1 });
  
  res.json({
    success: true,
    count: games.length,
    games
  });
});

// Get game by ID
const getGameById = asyncHandler(async (req, res) => {
  const game = await Game.findById(req.params.id)
    .populate('tournaments', 'name description status schedule settings')
    .populate('activeMatches', 'mode status players settings');
  
  if (!game) {
    throw new APIError('Game not found', 404);
  }
  
  res.json({
    success: true,
    game
  });
});

// Create new game
const createGame = asyncHandler(async (req, res) => {
  const game = await Game.create(req.body);
  
  res.status(201).json({
    success: true,
    game
  });
});

// Update game
const updateGame = asyncHandler(async (req, res) => {
  const game = await Game.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );
  
  if (!game) {
    throw new APIError('Game not found', 404);
  }
  
  res.json({
    success: true,
    game
  });
});

// Delete game
const deleteGame = asyncHandler(async (req, res) => {
  const game = await Game.findById(req.params.id);
  
  if (!game) {
    throw new APIError('Game not found', 404);
  }
  
  await game.remove();
  
  res.json({
    success: true,
    message: 'Game deleted successfully'
  });
});

// Find match
const findMatch = asyncHandler(async (req, res) => {
  const { gameId, mode, region, skillLevel } = req.body;
  
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  // Find game
  const game = await Game.findById(gameId);
  
  if (!game) {
    throw new APIError('Game not found', 404);
  }
  
  // Check if game mode exists
  const gameMode = game.modes.find(m => m.name === mode);
  
  if (!gameMode) {
    throw new APIError('Game mode not found', 404);
  }
  
  // Check if region exists
  const gameRegion = game.regions.find(r => r.name === region);
  
  if (!gameRegion) {
    throw new APIError('Region not found', 404);
  }
  
  // Check if skill level exists
  if (!game.skillLevels.includes(skillLevel)) {
    throw new APIError('Invalid skill level', 400);
  }
  
  // Find available match or create new one
  let match = await Match.findOne({
    game: gameId,
    mode,
    'settings.region': region,
    'settings.skillLevel': skillLevel,
    status: 'waiting',
    'players.user': { $ne: req.user._id }
  });
  
  if (!match) {
    // Create new match
    match = await Match.create({
      game: gameId,
      mode,
      settings: {
        region,
        skillLevel,
        maxPlayers: gameMode.maxPlayers,
        isPrivate: false
      },
      matchmaking: {
        queueStartedAt: new Date()
      }
    });
  }
  
  // Add player to match
  await match.addPlayer(req.user._id);
  
  // Update game player count
  await game.updatePlayerCount();
  
  res.json({
    success: true,
    match
  });
});

// Join match
const joinMatch = asyncHandler(async (req, res) => {
  const { matchId } = req.params;
  
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  // Find match
  const match = await Match.findById(matchId)
    .populate('game', 'name modes regions skillLevels');
  
  if (!match) {
    throw new APIError('Match not found', 404);
  }
  
  // Check if match is joinable
  if (match.status !== 'waiting') {
    throw new APIError('Match is not joinable', 400);
  }
  
  // Check if player is already in match
  if (match.players.some(p => p.user.toString() === req.user._id.toString())) {
    throw new APIError('Player already in match', 400);
  }
  
  // Add player to match
  await match.addPlayer(req.user._id);
  
  res.json({
    success: true,
    match
  });
});

// Leave match
const leaveMatch = asyncHandler(async (req, res) => {
  const { matchId } = req.params;
  
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  // Find match
  const match = await Match.findById(matchId);
  
  if (!match) {
    throw new APIError('Match not found', 404);
  }
  
  // Check if player is in match
  if (!match.players.some(p => p.user.toString() === req.user._id.toString())) {
    throw new APIError('Player not in match', 400);
  }
  
  // Remove player from match
  await match.removePlayer(req.user._id);
  
  // If match is empty, delete it
  if (match.players.length === 0) {
    await match.remove();
  }
  
  res.json({
    success: true,
    message: 'Left match successfully'
  });
});

// Start match
const startMatch = asyncHandler(async (req, res) => {
  const { matchId } = req.params;
  
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  // Find match
  const match = await Match.findById(matchId);
  
  if (!match) {
    throw new APIError('Match not found', 404);
  }
  
  // Check if user is in match
  if (!match.players.some(p => p.user.toString() === req.user._id.toString())) {
    throw new APIError('Player not in match', 400);
  }
  
  // Start match
  await match.startMatch();
  
  res.json({
    success: true,
    match
  });
});

// End match
const endMatch = asyncHandler(async (req, res) => {
  const { matchId } = req.params;
  const { winnerId, winningTeam } = req.body;
  
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  // Find match
  const match = await Match.findById(matchId)
    .populate('game', 'name');
  
  if (!match) {
    throw new APIError('Match not found', 404);
  }
  
  // Check if match is active
  if (match.status !== 'active') {
    throw new APIError('Match is not active', 400);
  }
  
  // End match
  await match.endMatch(winnerId, winningTeam);
  
  // Distribute rewards
  await match.distributeRewards();
  
  // Update game leaderboard
  const game = await Game.findById(match.game);
  const winner = match.players.find(p => p.user.toString() === winnerId.toString());
  
  if (winner) {
    await game.addToLeaderboard(winnerId, winner.score, 1);
  }
  
  res.json({
    success: true,
    match
  });
});

// Get match details
const getMatchDetails = asyncHandler(async (req, res) => {
  const { matchId } = req.params;
  
  const match = await Match.findById(matchId)
    .populate('game', 'name')
    .populate('players.user', 'username profile.avatar');
  
  if (!match) {
    throw new APIError('Match not found', 404);
  }
  
  res.json({
    success: true,
    match
  });
});

// Get user matches
const getUserMatches = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const matches = await Match.find({
    'players.user': req.user._id
  })
  .populate('game', 'name')
  .sort({ createdAt: -1 });
  
  res.json({
    success: true,
    count: matches.length,
    matches
  });
});

// Get active tournaments
const getActiveTournaments = asyncHandler(async (req, res) => {
  const { gameId } = req.params;
  
  const tournaments = await Tournament.find({
    game: gameId,
    status: { $in: ['upcoming', 'registration', 'in_progress'] }
  })
  .sort({ 'schedule.startDate': 1 });
  
  res.json({
    success: true,
    count: tournaments.length,
    tournaments
  });
});

// Register for tournament
const registerForTournament = asyncHandler(async (req, res) => {
  const { tournamentId } = req.params;
  const { teamName, players } = req.body;
  
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  // Find tournament
  const tournament = await Tournament.findById(tournamentId);
  
  if (!tournament) {
    throw new APIError('Tournament not found', 404);
  }
  
  // Check if registration is open
  if (tournament.status !== 'registration') {
    throw new APIError('Tournament registration is closed', 400);
  }
  
  // Register team
  await tournament.registerTeam({
    name: teamName,
    captain: req.user._id,
    players: [...players, req.user._id]
  });
  
  res.json({
    success: true,
    message: 'Team registered successfully'
  });
});

module.exports = {
  getAllGames,
  getGameById,
  createGame,
  updateGame,
  deleteGame,
  findMatch,
  joinMatch,
  leaveMatch,
  startMatch,
  endMatch,
  getMatchDetails,
  getUserMatches,
  getActiveTournaments,
  registerForTournament
}; 