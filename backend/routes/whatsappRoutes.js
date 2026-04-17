const express = require('express');
const router = express.Router();
const whatsappService = require('../services/whatsappService');
const fs = require('fs');
const path = require('path');

router.get('/status', (req, res) => {
    res.json({
        status: whatsappService.getStatus(),
        phone: whatsappService.getPhone(),
        error: whatsappService.getLastError()
    });
});

router.get('/qr', (req, res) => {
    if (whatsappService.getStatus() === 'qr_ready') {
        res.json({ qr: whatsappService.getQR() });
    } else {
        res.status(404).json({ error: 'QR not available' });
    }
});

router.get('/health', (req, res) => {
    const authPath = path.join(__dirname, '..', '.wwebjs_auth');
    let isWritable = false;
    try {
        fs.accessSync(authPath, fs.constants.W_OK);
        isWritable = true;
    } catch (e) {
        try {
            // Try parent
            fs.accessSync(path.join(__dirname, '..'), fs.constants.W_OK);
            isWritable = true;
        } catch (e2) {}
    }

    res.json({
        nodeVersion: process.version,
        platform: process.platform,
        authPath: authPath,
        authPathWritable: isWritable,
        currentStatus: whatsappService.getStatus(),
        hasClient: !!whatsappService.getStatus() !== 'disconnected',
        timestamp: new Date().toISOString()
    });
});

router.post('/disconnect', async (req, res) => {
    await whatsappService.disconnectClient();
    res.json({ success: true });
});

router.post('/reset', async (req, res) => {
    try {
        await whatsappService.disconnectClient();
        const authPath = process.env.SESSION_PATH || path.join(__dirname, '..', '.wwebjs_auth');
        if (fs.existsSync(authPath)) {
            // Give the filesystem a moment to unlock files
            setTimeout(() => {
                try { fs.rmSync(authPath, { recursive: true, force: true }); } catch(e) {}
            }, 1000);
        }
        res.json({ success: true, message: 'WhatsApp session forcefully reset.' });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

router.post('/connect', (req, res) => {
    whatsappService.initClient();
    res.json({ success: true });
});

module.exports = router;
