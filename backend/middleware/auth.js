require('dotenv').config();
const jwt = require('jsonwebtoken');

const verifyAuth = (req, res, next) => {
    // Check for Master API Key
    const apiKey = req.header('x-api-key') || req.query.api_key;
    if (apiKey === process.env.API_KEY && process.env.API_KEY) {
        return next();
    }

    // Check for JWT
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        try {
            const decoded = jwt.verify(token, process.env.API_KEY || 'default_secret');
            req.user = decoded;
            return next();
        } catch (err) {
            return res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
        }
    }

    return res.status(401).json({ error: 'Unauthorized: Missing API Key or valid JWT Token' });
};

const verifyWebhook = (req, res, next) => {
    const incomingSecret = req.header('x-webhook-secret');
    if (!process.env.WEBHOOK_SECRET) {
        // If no secret is configured securely on the server, we might deny or allow. For best security, deny.
        return res.status(500).json({ error: 'Server is not configured to receive webhooks securely.' });
    }
    if (incomingSecret === process.env.WEBHOOK_SECRET) {
        return next();
    }
    return res.status(401).json({ error: 'Unauthorized: Invalid webhook secret signature' });
};

module.exports = {
    verifyApiKey: verifyAuth, // Alias to avoid breaking existing routes
    verifyAuth,
    verifyWebhook
};
