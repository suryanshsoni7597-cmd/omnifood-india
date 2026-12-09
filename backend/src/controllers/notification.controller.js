const { Notification } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const { paginate, pageMeta } = require('../utils/pagination');

exports.list = asyncHandler(async (req, res) => {
  const q = req.validatedQuery;
  const page = paginate(q, { defaultLimit: 15, maxLimit: 50 });
  const filter = { user: req.user._id };
  if (q.unread === true) filter.isRead = false;
  const [notifications, total, unread] = await Promise.all([
    Notification.find(filter).sort('-createdAt').skip(page.skip).limit(page.limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);
  success(res, { notifications, unread }, 'Success', 200, pageMeta(page, total));
});

exports.unreadCount = asyncHandler(async (req, res) => {
  success(res, { unread: await Notification.countDocuments({ user: req.user._id, isRead: false }) });
});

exports.markRead = asyncHandler(async (req, res) => {
  await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { isRead: true });
  success(res, null, 'Marked as read');
});

exports.markAllRead = asyncHandler(async (req, res) => {
  const { modifiedCount } = await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  success(res, { updated: modifiedCount }, 'All caught up');
});
