const router = require('express').Router();
const ctrl = require('../controllers/notification.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common');
const { notifications } = require('../validators/misc.validator');

router.use(protect);
router.get('/', validate(notifications.list), ctrl.list);
router.get('/unread-count', ctrl.unreadCount);
router.patch('/read-all', ctrl.markAllRead);
router.patch('/:id/read', validate({ params: idParam }), ctrl.markRead);

module.exports = router;
