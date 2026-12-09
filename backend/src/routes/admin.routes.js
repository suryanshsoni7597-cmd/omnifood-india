const router = require('express').Router();
const ctrl = require('../controllers/admin.controller');
const subs = require('../controllers/subscription.controller');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common');
const { admin, contact, subscription } = require('../validators/misc.validator');

router.use(protect, authorize('admin'));
router.get('/dashboard', validate(admin.analytics), ctrl.dashboard);
router.get('/users', validate(admin.users), ctrl.users);
router.put('/users/:id', validate({ params: idParam, ...admin.updateUser }), ctrl.updateUser);
router.patch('/users/:id', validate({ params: idParam, ...admin.updateUser }), ctrl.updateUser);
router.get('/subscriptions', subs.adminList);
router.put('/subscriptions/:id', validate({ params: idParam, ...subscription.adminUpdate }), subs.adminUpdate);
router.patch('/subscriptions/:id', validate({ params: idParam, ...subscription.adminUpdate }), subs.adminUpdate);
router.get('/contacts', ctrl.contacts);
router.patch('/contacts/:id', validate({ params: idParam, ...contact.update }), ctrl.updateContact);

module.exports = router;
