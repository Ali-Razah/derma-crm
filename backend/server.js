const express = require('express');
const cors = require('cors');
require('dotenv').config();

const port = process.env.PORT || 3000;
const app = express();

const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');

// Apply security headers
app.use(helmet({
    contentSecurityPolicy: false, // We'll disable CSP to allow typical Vite chunks and external scripts initially
}));

// Apply compression
app.use(compression());

// Apply rate limiting (Max 500 requests per 10 mins per IP)
// Exclude /api/whatsapp/* so QR polling (every 5s) is never rate-limited
const apiLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 500,
    skip: (req) => req.path.startsWith('/whatsapp'),
    message: { error: 'Too many requests, please try again later.' }
});
app.use('/api', apiLimiter);

// Middleware - allow frontend on any port to connect during dev
const allowedOrigins = process.env.FRONTEND_URL ? [process.env.FRONTEND_URL, 'http://localhost:5173'] : '*';
app.use(cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'x-api-key', 'Authorization', 'x-webhook-secret']
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const http = require('http');
// Removed ws require
const whatsappService = require('./services/whatsappService');
const whatsappRoutes = require('./routes/whatsappRoutes');

// Import Routes
const userRoutes = require('./routes/userRoutes');
const leadRoutes = require('./routes/leadRoutes');
const messageRoutes = require('./routes/messageRoutes');
const webhookRoutes = require('./routes/webhookRoutes');
const campaignRoutes = require('./routes/campaignRoutes');
const statsRoutes = require('./routes/statsRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const clientRoutes = require('./routes/clientRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const promotionRoutes = require('./routes/promotionRoutes');

// API Routes
app.use('/api/users', userRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/ai', webhookRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/whatsapp', whatsappRoutes);

// ── Serve React Frontend statically from the parent directory ──
// This allows Passenger to run on the root domain and serve the frontend files automatically
app.use(express.static(path.join(__dirname, '..')));

// Master API Status
app.get('/api', (req, res) => {
    res.json({ message: 'CRM Master API is running', status: 'Online' });
});

// React Router Catch-All: Route all non-API GET requests to index.html
app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
});


const { Server } = require('socket.io');
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*', // Allow connections from Vite Dev and cPanel Apache
        methods: ['GET', 'POST']
    }
});

io.on('connection', (socket) => {
    // Send current status immediately upon connection
    socket.emit('status', whatsappService.getStatus());
    if(whatsappService.getQR()) {
        socket.emit('qr', whatsappService.getQR());
    }
    
    if (whatsappService.getLastError()) {
        socket.emit('error', whatsappService.getLastError());
    }
});

// Attach io for broadcasting events
whatsappService.attachWss(io);

server.listen(port, () => {
    console.log(`Master API server is listening on port ${port}`);
    // Auto-start the WhatsApp client on boot if configured
    if (process.env.AUTO_START_WHATSAPP === 'true') {
        whatsappService.initClient();
    }
});
