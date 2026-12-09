const router = require('express').Router();
const ctrl = require('../controllers/review.controller');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common');
const { review } = require('../validators/misc.validator');

router.use(protect);
router.get('/mine', ctrl.mine);
router.get('/pending', ctrl.pending);
router.post('/', validate(review.create), ctrl.create);
router.patch('/:id', validate({ params: idParam, ...review.update }), ctrl.update);
router.delete('/:id', validate({ params: idParam }), ctrl.remove);

router.get('/', authorize('admin'), validate(review.list), ctrl.adminList);
router.patch('/:id/hide', authorize('admin'), validate({ params: idParam }), ctrl.hide);
router.patch('/:id/unhide', authorize('admin'), validate({ params: idParam }), ctrl.unhide);

module.exports = router;
