const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { verifyApiKey } = require('../middleware/auth');

// Public route
router.post('/login', userController.login);

// Protected routes
router.get('/', verifyApiKey, userController.getAllUsers);
router.post('/', verifyApiKey, userController.createUser);

module.exports = router;
