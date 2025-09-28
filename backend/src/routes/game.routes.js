const express = require('express');
const router = express.Router();
const gameController = require('../controllers/game.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { matchmakingLimiter } = require('../middleware/auth.middleware');

// Public routes
router.get('/', gameController.getAllGames);
router.get('/:id', gameController.getGameById);

// Protected routes
router.post('/', verifyToken, gameController.createGame);
router.put('/:id', verifyToken, gameController.updateGame);
router.delete('/:id', verifyToken, gameController.deleteGame);

// Matchmaking routes
router.post('/find-match', verifyToken, matchmakingLimiter, gameController.findMatch);
router.post('/matches/:matchId/join', verifyToken, gameController.joinMatch);
router.post('/matches/:matchId/leave', verifyToken, gameController.leaveMatch);
router.post('/matches/:matchId/start', verifyToken, gameController.startMatch);
router.post('/matches/:matchId/end', verifyToken, gameController.endMatch);
router.get('/matches/:matchId', verifyToken, gameController.getMatchDetails);
router.get('/user/matches', verifyToken, gameController.getUserMatches);

// Tournament routes
router.get('/:gameId/tournaments', gameController.getActiveTournaments);
router.post('/tournaments/:tournamentId/register', verifyToken, gameController.registerForTournament);

module.exports = router; 