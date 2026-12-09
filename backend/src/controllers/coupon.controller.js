const { Coupon } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const couponService = require('../services/coupon.service');

exports.validate = asyncHandler(async (req, res) => {
  const { coupon, discount } = await couponService.evaluate(req.body.code, req.body.subtotal, req.user._id);
  success(res, { code: coupon.code, description: coupon.description, discount }, `Coupon applied: you save ₹${discount.toLocaleString('en-IN')}`);
});

// Public list of coupons a customer can currently use, for the checkout page.
exports.available = asyncHandler(async (req, res) => {
  const now = new Date();
  const coupons = await Coupon.find({
    isActive: true, validFrom: { $lte: now },
    $or: [{ validUntil: null }, { validUntil: { $exists: false } }, { validUntil: { $gte: now } }],
  }).select('code description type value maxDiscount minOrderValue validUntil firstOrderOnly').sort('minOrderValue').lean();
  success(res, { coupons });
});

exports.list = asyncHandler(async (req, res) => success(res, { coupons: await Coupon.find().select('-redemptions').sort('-createdAt').lean() }));
exports.create = asyncHandler(async (req, res) => success(res, { coupon: await Coupon.create(req.body) }, 'Coupon created', 201));

exports.update = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw ApiError.notFound('Coupon not found');
  Object.assign(coupon, req.body);
  await coupon.save();
  success(res, { coupon }, 'Coupon updated');
});

exports.remove = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw ApiError.notFound('Coupon not found');
  if (coupon.usedCount > 0) {
    coupon.isActive = false;
    await coupon.save();
    return success(res, { coupon }, 'Coupon has been used, so it was deactivated instead of deleted');
  }
  await coupon.deleteOne();
  success(res, null, 'Coupon deleted');
});
