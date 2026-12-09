const router = require('express').Router();
const ctrl = require('../controllers/meal.controller');
const reviews = require('../controllers/review.controller');
const { optionalAuth, protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { mealImageUpload } = require('../middleware/upload');
const { idParam } = require('../validators/common');
const v = require('../validators/meal.validator');
const { review } = require('../validators/misc.validator');

const adminOnly = [protect, authorize('admin')];

router.get('/', optionalAuth, validate(v.list), ctrl.list);
router.get('/categories', ctrl.categories);
router.get('/:id', validate({ params: idParam }), ctrl.get);
router.get('/:id/reviews', optionalAuth, validate({ params: idParam, ...review.list }), reviews.forMeal);

router.post('/', adminOnly, validate(v.create), ctrl.create);
router.put('/:id', adminOnly, validate({ params: idParam, ...v.update }), ctrl.update);
router.patch('/:id', adminOnly, validate({ params: idParam, ...v.update }), ctrl.update);
router.delete('/:id', adminOnly, validate({ params: idParam }), ctrl.remove);
router.post('/:id/image', adminOnly, validate({ params: idParam }), mealImageUpload, ctrl.uploadImage);

module.exports = router;
