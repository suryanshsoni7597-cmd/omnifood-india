const fs = require('fs');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const morgan = require('morgan');

const env = require('./config/env');
const logger = require('./utils/logger');
const requestId = require('./middleware/requestId');
const { apiLimiter } = require('./middleware/rateLimiters');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const paymentCtrl = require('./controllers/payment.controller');
const mealCtrl = require('./controllers/meal.controller');
const routes = require('./routes');

// The built React app. When it exists, this one server hosts both the website and the API
// on the same address, which keeps the login cookie first-party in every browser.
const CLIENT_DIR = path.resolve(__dirname, env.CLIENT_DIST || '../../frontend/dist');
const serveClient = fs.existsSync(path.join(CLIENT_DIR, 'index.html'));

const app = express();
app.set('trust proxy', 1); // behind Render/Railway/Nginx: read the real client IP for rate limits
app.disable('x-powered-by');

// Security and transport
app.use(requestId);
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'script-src': ["'self'", 'https://checkout.razorpay.com'],
      'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
      'img-src': ["'self'", 'data:', 'blob:', 'https:'],
      'connect-src': ["'self'", 'https://*.razorpay.com'],
      'frame-src': ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
      'upgrade-insecure-requests': env.isProd ? [] : null,
    },
  },
}));
app.use(cors({ origin: env.FRONTEND_URL.split(',').map((o) => o.trim()), credentials: true }));
app.use(compression());

// Health check for the hosting platform
app.get('/healthz', (req, res) => res.json({ ok: true }));

// Razorpay signs the exact bytes it sends, so the webhook must see the raw body.
app.post('/api/v1/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }), paymentCtrl.webhook);
app.post('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }), paymentCtrl.webhook);

// Parsing and input hygiene
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(cookieParser());
app.use(mongoSanitize());

// Request logging
if (!env.isTest) {
  app.use(morgan(env.isProd ? 'combined' : 'dev', { stream: { write: (msg) => logger.http(msg.trim()) } }));
}

// Uploaded meal images, stored in MongoDB
app.get('/media/:id', mealCtrl.media);

// API: versioned path plus an unversioned alias for existing clients
app.use('/api', apiLimiter);
app.use('/api/v1', routes);
app.use('/api', routes);

if (serveClient) {
  // Hashed asset files never change, so they can be cached for a year. index.html is never cached.
  app.use(express.static(CLIENT_DIR, {
    index: false,
    setHeaders: (res, file) => {
      if (file.includes(`${path.sep}assets${path.sep}`)) res.set('Cache-Control', 'public, max-age=31536000, immutable');
    },
  }));
  // Any other page address belongs to the React router.
  app.get(/^\/(?!api\/|media\/).*/, (req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(CLIENT_DIR, 'index.html'));
  });
} else {
  app.get('/', (req, res) => res.json({ success: true, message: 'Omnifood India API', docs: '/api/v1/health' }));
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
module.exports.serveClient = serveClient;
