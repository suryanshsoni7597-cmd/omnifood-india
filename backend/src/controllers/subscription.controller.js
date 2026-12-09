const { Subscription } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const { paginate, pageMeta } = require('../utils/pagination');
const { PLANS } = require('../config/constants');
const subs = require('../services/subscription.service');

const MEAL_FIELDS = 'name price image tags calories isVegan isGlutenFree';

exports.plans = asyncHandler(async (req, res) => success(res, { plans: PLANS }));

// Returns the customer's current subscription with this week's menu filled in.
exports.mine = asyncHandler(async (req, res) => {
  let sub = await Subscription.findOne({ user: req.user._id, status: { $ne: 'cancelled' } }).sort('-createdAt');
  if (sub) {
    sub = await subs.refreshPlanIfStale(sub);
    await sub.populate('weeklyPlan.meals', MEAL_FIELDS);
  }
  success(res, { subscription: sub });
});

const withMeals = async (sub) => sub.populate('weeklyPlan.meals', MEAL_FIELDS);

exports.create = asyncHandler(async (req, res) => {
  const sub = await subs.create(req.user, req.body);
  success(res, { subscription: await withMeals(sub) }, 'Subscription started', 201);
});
exports.pause = asyncHandler(async (req, res) => success(res, { subscription: await withMeals(await subs.pause(req.params.id, req.user, req.body.until)) }, 'Subscription paused'));
exports.resume = asyncHandler(async (req, res) => success(res, { subscription: await withMeals(await subs.resume(req.params.id, req.user)) }, 'Subscription resumed'));
exports.cancel = asyncHandler(async (req, res) => success(res, { subscription: await subs.cancel(req.params.id, req.user, req.body.reason) }, 'Subscription cancelled'));
exports.swap = asyncHandler(async (req, res) => success(res, { subscription: await withMeals(await subs.swapMeal(req.params.id, req.user, req.body)) }, 'Meal swapped'));
exports.skip = asyncHandler(async (req, res) => {
  const sub = await subs.skipDay(req.params.id, req.user, req.body);
  success(res, { subscription: await withMeals(sub) }, req.body.skipped ? 'Delivery skipped' : 'Delivery restored');
});

exports.adminList = asyncHandler(async (req, res) => {
  const q = req.validatedQuery || req.query;
  const page = paginate(q, { defaultLimit: 50 });
  const filter = q.status ? { status: q.status } : {};
  const [subscriptions, total] = await Promise.all([
    Subscription.find(filter).select('-weeklyPlan').populate('user', 'name email').sort('-createdAt').skip(page.skip).limit(page.limit).lean(),
    Subscription.countDocuments(filter),
  ]);
  success(res, { subscriptions }, 'Success', 200, pageMeta(page, total));
});

exports.adminUpdate = asyncHandler(async (req, res) => {
  const sub = await Subscription.findById(req.params.id);
  if (!sub) throw ApiError.notFound('Subscription not found');
  sub.status = req.body.status;
  if (req.body.status === 'cancelled') sub.cancelledAt = new Date();
  if (req.body.status === 'active') sub.pausedUntil = undefined;
  await sub.save();
  success(res, { subscription: sub }, 'Subscription updated');
});
