const express = require("express");
const analyticsController = require("../controllers/analyticsController");

const router = express.Router();

// Main analytics endpoint - uses all new services
router.get("/analytics/:wallet", analyticsController.getAnalytics);

// Wallet status check
router.get("/analytics/:wallet/status", analyticsController.checkWalletStatus);

module.exports = router;
