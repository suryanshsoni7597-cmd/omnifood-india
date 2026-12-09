const { Meal } = require('../models');
const { PRICING } = require('../config/constants');
const ApiError = require('../utils/ApiError');
const couponService = require('./coupon.service');

// Builds a priced quote from meal ids and quantities using database prices only.
// The browser never decides what anything costs.
const quote = async ({ items, couponCode }, userId) => {
  const merged = new Map();
  items.forEach(({ mealId, quantity }) => merged.set(mealId, Math.min((merged.get(mealId) || 0) + quantity, PRICING.MAX_QTY_PER_ITEM)));

  const meals = await Meal.find({ _id: { $in: [...merged.keys()] } });
  const byId = new Map(meals.map((m) => [String(m._id), m]));

  const lines = [];
  const problems = [];
  for (const [mealId, quantity] of merged) {
    const meal = byId.get(mealId);
    if (!meal || !meal.isAvailable) { problems.push({ mealId, message: `${meal?.name || 'A meal'} is no longer available` }); continue; }
    if (meal.stock !== null && meal.stock !== undefined && meal.stock < quantity) {
      problems.push({ mealId, message: `Only ${meal.stock} left of ${meal.name}` }); continue;
    }
    lines.push({
      meal: meal._id, name: meal.name, image: meal.image, tags: meal.tags,
      quantity, price: meal.price, lineTotal: meal.price * quantity,
    });
  }
  if (problems.length) throw ApiError.badRequest('Some items in your cart need attention', problems);

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);

  let discount = 0;
  let coupon = null;
  if (couponCode) {
    const result = await couponService.evaluate(couponCode, subtotal, userId);
    discount = result.discount;
    coupon = { code: result.coupon.code, discount, description: result.coupon.description };
  }

  const taxable = subtotal - discount;
  const tax = Math.round(taxable * PRICING.GST_RATE);
  const deliveryFee = taxable >= PRICING.FREE_DELIVERY_ABOVE ? 0 : PRICING.DELIVERY_FEE;
  const total = taxable + tax + deliveryFee;

  return {
    items: lines, subtotal, discount, tax, deliveryFee, total, coupon, currency: 'INR',
    freeDeliveryAbove: PRICING.FREE_DELIVERY_ABOVE,
  };
};

module.exports = { quote };
