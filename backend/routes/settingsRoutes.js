const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { verifyApiKey } = require('../middleware/auth');

router.use(verifyApiKey);

router.get('/', settingsController.getAllSettings);
router.put('/:key', settingsController.updateSetting);

module.exports = router;
