const router = require('express').Router();
const ctrl = require('../controllers/cart.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common');
const { cart } = require('../validators/misc.validator');

router.use(protect);
router.get('/', ctrl.get);
router.post('/', validate(cart.add), ctrl.add);
router.patch('/', validate(cart.update), ctrl.update);
router.put('/', validate(cart.replace), ctrl.replace);
router.delete('/', ctrl.clear);
router.delete('/:id', validate({ params: idParam }), ctrl.remove);

module.exports = router;
