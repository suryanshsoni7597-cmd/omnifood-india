const router = require('express').Router();
const ctrl = require('../controllers/coupon.controller');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common');
const { coupon } = require('../validators/misc.validator');

router.get('/available', ctrl.available);
router.post('/validate', protect, validate(coupon.validate), ctrl.validate);

router.use(protect, authorize('admin'));
router.get('/', ctrl.list);
router.post('/', validate(coupon.create), ctrl.create);
router.patch('/:id', validate({ params: idParam, ...coupon.update }), ctrl.update);
router.delete('/:id', validate({ params: idParam }), ctrl.remove);

module.exports = router;
