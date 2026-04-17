const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');
const { verifyApiKey } = require('../middleware/auth');

router.use(verifyApiKey);

router.get('/', appointmentController.getAllAppointments);
router.post('/', appointmentController.createAppointment);
router.patch('/:id/status', appointmentController.updateAppointmentStatus);
router.delete('/:id', appointmentController.deleteAppointment);

module.exports = router;
