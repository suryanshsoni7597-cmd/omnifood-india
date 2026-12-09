const router = require('express').Router();
const ctrl = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiters');
const v = require('../validators/auth.validator');

router.post('/register', authLimiter, validate(v.register), ctrl.register);
router.post('/login', authLimiter, validate(v.login), ctrl.login);
router.post('/refresh', ctrl.refresh);
router.post('/logout', ctrl.logout);
router.post('/logout-all', protect, ctrl.logoutAll);
router.post('/forgot-password', authLimiter, validate(v.forgot), ctrl.forgotPassword);
router.post('/reset-password/:token', authLimiter, validate(v.reset), ctrl.resetPassword);
router.put('/reset-password/:token', authLimiter, validate(v.reset), ctrl.resetPassword);

router.get('/me', protect, ctrl.me);
router.patch('/me', protect, validate(v.updateProfile), ctrl.updateProfile);
router.put('/me', protect, validate(v.updateProfile), ctrl.updateProfile);
router.put('/change-password', protect, validate(v.changePassword), ctrl.changePassword);

module.exports = router;
