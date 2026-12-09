const { Review } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const { paginate, pageMeta } = require('../utils/pagination');
const reviews = require('../services/review.service');

const SORTS = { newest: { createdAt: -1 }, highest: { rating: -1, createdAt: -1 }, lowest: { rating: 1, createdAt: -1 } };

exports.forMeal = asyncHandler(async (req, res) => {
  const q = req.validatedQuery;
  const page = paginate(q, { defaultLimit: 10, maxLimit: 50 });
  const filter = { meal: req.params.id, isHidden: false };
  const [items, total, mine] = await Promise.all([
    Review.find(filter).populate('user', 'name').sort(SORTS[q.sort] || SORTS.newest).skip(page.skip).limit(page.limit).lean(),
    Review.countDocuments(filter),
    req.user ? Review.findOne({ meal: req.params.id, user: req.user._id }).lean() : null,
  ]);
  success(res, { reviews: items, myReview: mine }, 'Success', 200, pageMeta(page, total));
});

exports.create = asyncHandler(async (req, res) => success(res, { review: await reviews.create(req.user, req.body) }, 'Thanks for your review', 201));
exports.update = asyncHandler(async (req, res) => success(res, { review: await reviews.update(req.params.id, req.user, req.body) }, 'Review updated'));
exports.remove = asyncHandler(async (req, res) => { await reviews.remove(req.params.id, req.user); success(res, null, 'Review deleted'); });
exports.pending = asyncHandler(async (req, res) => success(res, { meals: await reviews.pendingForUser(req.user._id) }));
exports.mine = asyncHandler(async (req, res) => success(res, { reviews: await Review.find({ user: req.user._id }).populate('meal', 'name image tags').sort('-createdAt').lean() }));

exports.adminList = asyncHandler(async (req, res) => {
  const page = paginate(req.validatedQuery, { defaultLimit: 20 });
  const [items, total] = await Promise.all([
    Review.find().populate('user', 'name email').populate('meal', 'name').sort('-createdAt').skip(page.skip).limit(page.limit).lean(),
    Review.countDocuments(),
  ]);
  success(res, { reviews: items }, 'Success', 200, pageMeta(page, total));
});
exports.hide = asyncHandler(async (req, res) => success(res, { review: await reviews.setHidden(req.params.id, true) }, 'Review hidden'));
exports.unhide = asyncHandler(async (req, res) => success(res, { review: await reviews.setHidden(req.params.id, false) }, 'Review visible again'));
