const express = require('express');
const router = express.Router();
const walletController = require('../controllers/wallet.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { requireKYC } = require('../middleware/auth.middleware');

// Wallet management routes
router.get('/', verifyToken, walletController.getWalletDetails);
router.post('/connect', verifyToken, walletController.connectWallet);
router.post('/disconnect', verifyToken, walletController.disconnectWallet);

// Transaction routes
router.post('/deposit', verifyToken, walletController.depositFunds);
router.post('/withdraw', verifyToken, requireKYC, walletController.withdrawFunds);
router.post('/transfer', verifyToken, walletController.transferFunds);
router.get('/transactions', verifyToken, walletController.getTransactionHistory);
router.get('/transactions/:transactionId', verifyToken, walletController.getTransactionDetails);
router.get('/verify-deposit/:txHash', verifyToken, walletController.verifyDeposit);

module.exports = router; 