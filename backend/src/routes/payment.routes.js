const router = require('express').Router();
const ctrl = require('../controllers/payment.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { payment } = require('../validators/misc.validator');

// The Razorpay webhook is mounted in app.js before the JSON parser, because it needs the raw body.
router.get('/config', ctrl.config);
router.post('/create-order', protect, validate(payment.orderOnly), ctrl.createOrder);
router.post('/verify', protect, validate(payment.verify), ctrl.verify);
router.post('/demo-pay', protect, validate(payment.orderOnly), ctrl.demoPay);

module.exports = router;
