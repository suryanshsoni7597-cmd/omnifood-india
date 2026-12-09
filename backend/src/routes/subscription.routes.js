const router = require('express').Router();
const ctrl = require('../controllers/subscription.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common');
const { subscription: v } = require('../validators/misc.validator');

router.get('/plans', ctrl.plans);

router.use(protect);
router.get('/me', ctrl.mine);
router.get('/mine', ctrl.mine);
router.post('/', validate(v.create), ctrl.create);
router.post('/:id/pause', validate({ params: idParam, ...v.pause }), ctrl.pause);
router.post('/:id/resume', validate({ params: idParam }), ctrl.resume);
router.post('/:id/cancel', validate({ params: idParam, ...v.cancel }), ctrl.cancel);
router.post('/:id/swap', validate({ params: idParam, ...v.swap }), ctrl.swap);
router.post('/:id/skip', validate({ params: idParam, ...v.skip }), ctrl.skip);

module.exports = router;
