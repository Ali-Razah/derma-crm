const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhookController');
const { verifyWebhook } = require('../middleware/auth');

// Protected by Webhook Secret
router.post('/webhook', verifyWebhook, webhookController.handleOpenClawWebhook);

module.exports = router;
