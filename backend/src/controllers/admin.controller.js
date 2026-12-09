const { User, Contact } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const { paginate, pageMeta, escapeRegex } = require('../utils/pagination');
const analytics = require('../services/analytics.service');
const tokens = require('../services/token.service');

exports.dashboard = asyncHandler(async (req, res) => {
  success(res, await analytics.dashboard({ months: req.validatedQuery?.months || 6 }));
});

exports.users = asyncHandler(async (req, res) => {
  const q = req.validatedQuery;
  const page = paginate(q, { defaultLimit: 50 });
  const filter = {};
  if (q.role) filter.role = q.role;
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip(page.skip).limit(page.limit),
    User.countDocuments(filter),
  ]);
  success(res, { users }, 'Success', 200, pageMeta(page, total));
});

// Only role and active status can be changed here, and admins cannot lock themselves out.
exports.updateUser = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw ApiError.badRequest('You cannot change your own role or status');
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (req.body.role !== undefined) user.role = req.body.role;
  if (req.body.isActive !== undefined) user.isActive = req.body.isActive;
  await user.save();
  // A deactivated user or a role change should take effect at once, so end their sessions.
  if (req.body.isActive === false || req.body.role !== undefined) await tokens.revokeAllForUser(user._id);
  success(res, { user }, 'User updated');
});

exports.contacts = asyncHandler(async (req, res) => {
  const page = paginate(req.query, { defaultLimit: 50 });
  const filter = ['new', 'read', 'resolved'].includes(req.query.status) ? { status: req.query.status } : {};
  const [contacts, total] = await Promise.all([
    Contact.find(filter).sort('-createdAt').skip(page.skip).limit(page.limit).lean(),
    Contact.countDocuments(filter),
  ]);
  success(res, { contacts }, 'Success', 200, pageMeta(page, total));
});

exports.updateContact = asyncHandler(async (req, res) => {
  const contact = await Contact.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!contact) throw ApiError.notFound('Message not found');
  success(res, { contact }, 'Message updated');
});
