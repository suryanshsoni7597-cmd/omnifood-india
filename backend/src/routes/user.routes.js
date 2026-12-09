const router = require('express').Router();
const ctrl = require('../controllers/address.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common');
const { address } = require('../validators/misc.validator');

router.use(protect);
router.get('/me/addresses', ctrl.list);
router.post('/me/addresses', validate(address.create), ctrl.create);
router.patch('/me/addresses/:id', validate({ params: idParam, ...address.update }), ctrl.update);
router.delete('/me/addresses/:id', validate({ params: idParam }), ctrl.remove);

module.exports = router;
