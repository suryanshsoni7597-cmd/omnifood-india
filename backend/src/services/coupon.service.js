const { Coupon, Order } = require('../models');
const ApiError = require('../utils/ApiError');

// Checks a coupon against a subtotal and user, and works out the discount. Does not redeem it.
const evaluate = async (code, subtotal, userId) => {
  const coupon = await Coupon.findOne({ code: String(code).toUpperCase() });
  if (!coupon || !coupon.isActive) throw ApiError.badRequest('This coupon code is not valid');

  const now = new Date();
  if (coupon.validFrom && coupon.validFrom > now) throw ApiError.badRequest('This coupon is not active yet');
  if (coupon.validUntil && coupon.validUntil < now) throw ApiError.badRequest('This coupon has expired');
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) throw ApiError.badRequest('This coupon has been fully used');
  if (subtotal < coupon.minOrderValue) {
    throw ApiError.badRequest(`Add items worth ₹${(coupon.minOrderValue - subtotal).toLocaleString('en-IN')} more to use this coupon`);
  }
  if (userId) {
    const used = coupon.redemptions.filter((r) => String(r.user) === String(userId)).length;
    if (used >= coupon.perUserLimit) throw ApiError.badRequest('You have already used this coupon');
    if (coupon.firstOrderOnly) {
      const previous = await Order.countDocuments({ user: userId, paymentStatus: 'paid' });
      if (previous > 0) throw ApiError.badRequest('This coupon is only valid on your first order');
    }
  }

  let discount = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.min(discount, subtotal);

  return { coupon, discount };
};

// Records a redemption atomically, so the usage limit holds even with simultaneous checkouts.
const redeem = async (code, userId, orderId) => {
  const updated = await Coupon.findOneAndUpdate(
    {
      code,
      isActive: true,
      $or: [{ usageLimit: { $exists: false } }, { usageLimit: null }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }],
    },
    { $inc: { usedCount: 1 }, $push: { redemptions: { user: userId, order: orderId } } },
    { new: true },
  );
  return Boolean(updated);
};

module.exports = { evaluate, redeem };
