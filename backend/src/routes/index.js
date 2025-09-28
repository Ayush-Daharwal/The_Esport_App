const express = require('express');
const router = express.Router();
const authRoutes = require('./auth.routes');
const gameRoutes = require('./game.routes');
const rewardsRoutes = require('./rewards.routes');
const walletRoutes = require('./wallet.routes');
const { notFound } = require('../middleware/error.middleware');

// API routes
router.use('/auth', authRoutes);
router.use('/games', gameRoutes);
router.use('/rewards', rewardsRoutes);
router.use('/wallet', walletRoutes);

// Health check route
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date(),
    uptime: process.uptime()
  });
});

// 404 handler
router.use(notFound);

module.exports = router; 