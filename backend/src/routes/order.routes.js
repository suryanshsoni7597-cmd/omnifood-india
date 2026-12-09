const router = require('express').Router();
const ctrl = require('../controllers/order.controller');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common');
const v = require('../validators/order.validator');

router.use(protect);
router.post('/quote', validate(v.quote), ctrl.quote);
router.get('/', validate(v.list), ctrl.list);
router.post('/', validate(v.create), ctrl.create);
router.get('/:id', validate({ params: idParam }), ctrl.get);
router.post('/:id/cancel', validate({ params: idParam, ...v.cancel }), ctrl.cancel);
router.post('/:id/reorder', validate({ params: idParam }), ctrl.reorder);
router.put('/:id/status', authorize('admin', 'staff'), validate({ params: idParam, ...v.updateStatus }), ctrl.updateStatus);
router.patch('/:id/status', authorize('admin', 'staff'), validate({ params: idParam, ...v.updateStatus }), ctrl.updateStatus);

module.exports = router;
