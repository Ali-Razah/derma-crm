const express = require('express');
const router = express.Router();
const leadController = require('../controllers/leadController');
const { verifyApiKey } = require('../middleware/auth');

router.use(verifyApiKey);

router.get('/', leadController.getAllLeads);
router.get('/:id', leadController.getLeadById);
router.post('/', leadController.createLead);
router.put('/:id', leadController.updateLead);

module.exports = router;
