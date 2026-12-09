const { Cart } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const { PRICING } = require('../config/constants');

// The cart stores meal ids and quantities only; prices always come from the meal itself.
const shape = async (cart) => {
  if (!cart) return { items: [], total: 0 };
  await cart.populate('items.meal', 'name price image tags isAvailable isVegan isGlutenFree calories');
  const items = cart.items
    .filter((i) => i.meal)
    .map((i) => ({ meal: i.meal, quantity: i.quantity, price: i.meal.price, available: i.meal.isAvailable }));
  return { items, total: items.reduce((s, i) => s + (i.available ? i.price * i.quantity : 0), 0) };
};

const getOrCreate = async (userId) => (await Cart.findOne({ user: userId })) || new Cart({ user: userId, items: [] });

exports.get = asyncHandler(async (req, res) => success(res, { cart: await shape(await Cart.findOne({ user: req.user._id })) }));

exports.add = asyncHandler(async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  const line = cart.items.find((i) => String(i.meal) === req.body.mealId);
  if (line) line.quantity = Math.min(line.quantity + req.body.quantity, PRICING.MAX_QTY_PER_ITEM);
  else cart.items.push({ meal: req.body.mealId, quantity: req.body.quantity });
  await cart.save();
  success(res, { cart: await shape(cart) }, 'Added to cart');
});

exports.update = asyncHandler(async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  if (req.body.quantity === 0) cart.items = cart.items.filter((i) => String(i.meal) !== req.body.mealId);
  else {
    const line = cart.items.find((i) => String(i.meal) === req.body.mealId);
    if (line) line.quantity = req.body.quantity;
    else cart.items.push({ meal: req.body.mealId, quantity: req.body.quantity });
  }
  await cart.save();
  success(res, { cart: await shape(cart) });
});

// Replaces the whole cart, used to merge a guest cart into the account after login.
exports.replace = asyncHandler(async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  cart.items = req.body.items.map((i) => ({ meal: i.mealId, quantity: i.quantity }));
  await cart.save();
  success(res, { cart: await shape(cart) });
});

exports.remove = asyncHandler(async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  cart.items = cart.items.filter((i) => String(i.meal) !== req.params.id);
  await cart.save();
  success(res, { cart: await shape(cart) }, 'Removed');
});

exports.clear = asyncHandler(async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { items: [] });
  success(res, { cart: { items: [], total: 0 } }, 'Cart cleared');
});
