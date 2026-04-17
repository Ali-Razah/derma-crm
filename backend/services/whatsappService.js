const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const path = require('path');
const fs = require('fs');

let waClient = null;
let currentQR = null;
let currentStatus = "disconnected";
let lastError = null;
let connectedNumber = null;

// ── Public API ────────────────────────────────────
function getStatus() { return currentStatus; }
function getQR() { return currentQR; }
function getLastError() { return lastError; }
function getPhone() { return connectedNumber; }

// Kept for backwards compatibility but rendered inert to remove socket dependency
function attachWss(io) {
    // No-op
}

/**
 * Intelligent detection of Chrome/Chromium for Linux/cPanel environments.
 */
function getExecutablePath() {
    if (process.platform === 'win32') return null;

    const paths = [
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        '/app/.apt/usr/bin/google-chrome'
    ];

    for (const p of paths) {
        if (fs.existsSync(p)) return p;
    }
    return null;
}

/**
 * Attach Event Listeners to avoid redundant initialisation logic.
 */
function attachEvents() {
    waClient.on('qr', async (qr) => {
        console.log('[WhatsApp] QR GENERATED');
        try {
            currentQR = await qrcode.toDataURL(qr, { errorCorrectionLevel: 'H', width: 300 });
            currentStatus = "qr_ready";
        } catch (err) {
            console.error('[WhatsApp] QR Generation Error:', err);
        }
    });

    waClient.on('loading_screen', (percent, message) => {
        console.log(`[WhatsApp] Loading: ${percent}% - ${message}`);
        currentStatus = "starting";
    });

    waClient.on('authenticated', () => {
        console.log('[WhatsApp] Authenticated ✅');
        currentStatus = "authenticated";
        currentQR = null;
    });

    waClient.on('ready', () => {
        console.log('[WhatsApp] Ready ✅');
        currentStatus = "ready";
        currentQR = null;
        connectedNumber = waClient.info?.wid?.user || null;
    });

    waClient.on('disconnected', (reason) => {
        console.log('[WhatsApp] Disconnected:', reason);
        currentStatus = "disconnected";
        currentQR = null;
        waClient = null;
    });

    waClient.on('auth_failure', (msg) => {
        console.error('[WhatsApp] Auth failure:', msg);
        currentStatus = "error";
        lastError = msg;
        currentQR = null;
        waClient = null;
    });
}

/**
 * Safe Client Initialisation
 */
async function initClient() {
    if (waClient) {
        if (currentStatus !== 'disconnected' && currentStatus !== 'error') {
             return; 
        }
    }

    console.log('[WhatsApp] Initialising client...');
    currentStatus = "starting";
    lastError = null;

    const authPath = process.env.SESSION_PATH || path.join(__dirname, '..', '.wwebjs_auth');
    
    // Ensure session directory is created
    if (!fs.existsSync(authPath)) {
        try {
            fs.mkdirSync(authPath, { recursive: true });
        } catch(e) {
            console.error("Failed to create session folder:", e);
        }
    }

    const exePath = getExecutablePath();

    try {
        waClient = new Client({
            authStrategy: new LocalAuth({ dataPath: authPath }),
            puppeteer: {
                headless: true,
                executablePath: exePath || undefined,
                args: [
                    "--no-sandbox",
                    "--disable-setuid-sandbox",
                    "--disable-dev-shm-usage",
                    "--disable-gpu",
                    "--no-zygote",
                    "--single-process",
                    "--disable-extensions"
                ]
            }
        });

        attachEvents();
        await waClient.initialize();
    } catch (err) {
        currentStatus = "error";
        lastError = err.message;
        console.error("INIT ERROR:", err);
    }
}

/**
 * Disconnect and destroy the current session.
 */
async function disconnectClient() {
    console.log('[WhatsApp] Requesting disconnect...');
    if (waClient) {
        try { 
            await waClient.logout();
            await waClient.destroy(); 
        } catch (e) { 
            console.error('[WhatsApp] Disconnect error:', e.message);
        }
        waClient = null;
    }
    currentQR = null;
    lastError = null;
    currentStatus = "disconnected";
}

/**
 * Send a WhatsApp message via the connected client.
 */
async function sendMessage(phone, message, imageBase64 = null) {
    if (!waClient || currentStatus !== 'ready') {
        throw new Error('WhatsApp is not connected');
    }
    
    let cleanPhone = phone.replace(/[^0-9]/g, '');
    if (cleanPhone.startsWith('05') && cleanPhone.length === 10) {
        cleanPhone = '971' + cleanPhone.substring(1);
    }
    
    const chatId = cleanPhone + '@c.us';
    
    try {
        if (imageBase64 && imageBase64.startsWith('data:image')) {
            const mimeType = imageBase64.split(';')[0].split(':')[1];
            const base64Data = imageBase64.split(',')[1];
            const media = new MessageMedia(mimeType, base64Data);
            await waClient.sendMessage(chatId, media, { caption: message });
        } else {
            await waClient.sendMessage(chatId, message);
        }
        return { success: true };
    } catch (err) {
        console.error('[WhatsApp] Send Message Error:', err);
        throw err;
    }
}

module.exports = { 
    initClient, 
    disconnectClient, 
    sendMessage, 
    getStatus, 
    getQR, 
    getLastError,
    getPhone,
    attachWss 
};

