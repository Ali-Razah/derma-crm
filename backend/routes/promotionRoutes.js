const express = require('express');
const router = express.Router();
const promotionController = require('../controllers/promotionController');
const { verifyApiKey } = require('../middleware/auth');

router.use(verifyApiKey);

router.get('/', promotionController.getAllPromotions);
router.post('/', promotionController.createPromotion);
router.patch('/:id/status', promotionController.updatePromotionStatus);
router.post('/:id/send', promotionController.sendPromotion);

module.exports = router;
