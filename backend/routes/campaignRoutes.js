const express = require('express');
const router = express.Router();
const campaignController = require('../controllers/campaignController');
const { verifyApiKey } = require('../middleware/auth');

router.use(verifyApiKey);

router.get('/', campaignController.getAllCampaigns);
router.post('/', campaignController.createCampaign);
router.delete('/:id', campaignController.deleteCampaign);

module.exports = router;
