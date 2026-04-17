const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const { verifyApiKey } = require('../middleware/auth');

router.use(verifyApiKey);

router.get('/:lead_id', messageController.getMessagesForLead);
router.post('/:lead_id', messageController.createMessage);

module.exports = router;
