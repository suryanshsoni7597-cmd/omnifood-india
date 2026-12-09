const router = require('express').Router();
const mongoose = require('mongoose');
const validate = require('../middleware/validate');
const { contactLimiter } = require('../middleware/rateLimiters');
const { contact } = require('../validators/misc.validator');
const contactCtrl = require('../controllers/contact.controller');

const DB_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

router.get('/health', (req, res) => {
  const db = DB_STATES[mongoose.connection.readyState] || 'unknown';
  res.status(db === 'connected' ? 200 : 503).json({
    success: db === 'connected',
    data: { status: db === 'connected' ? 'ok' : 'degraded', db, uptime: Math.round(process.uptime()), time: new Date().toISOString() },
  });
});

router.use('/auth', require('./auth.routes'));
router.use('/users', require('./user.routes'));
router.use('/meals', require('./meal.routes'));
router.use('/cart', require('./cart.routes'));
router.use('/orders', require('./order.routes'));
router.use('/payments', require('./payment.routes'));
router.use('/reviews', require('./review.routes'));
router.use('/coupons', require('./coupon.routes'));
router.use('/subscriptions', require('./subscription.routes'));
router.use('/notifications', require('./notification.routes'));
router.use('/admin', require('./admin.routes'));
router.post('/contact', contactLimiter, validate(contact.create), contactCtrl.create);

module.exports = router;
