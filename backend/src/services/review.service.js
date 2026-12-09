const { Review, Order, Meal } = require('../models');
const ApiError = require('../utils/ApiError');

// Only customers who have had the meal delivered can review it, once per meal.
const create = async (user, { mealId, rating, title, comment }) => {
  const meal = await Meal.findById(mealId);
  if (!meal) throw ApiError.notFound('Meal not found');

  const deliveredOrder = await Order.findOne({ user: user._id, status: 'delivered', 'items.meal': mealId }).sort('-deliveredAt');
  if (!deliveredOrder) throw ApiError.forbidden('You can review a meal after it has been delivered to you');

  const exists = await Review.exists({ user: user._id, meal: mealId });
  if (exists) throw ApiError.conflict('You have already reviewed this meal. You can edit your review instead.');

  const review = await Review.create({
    user: user._id, meal: mealId, order: deliveredOrder._id, rating, title, comment, isVerifiedPurchase: true,
  });
  await Review.refreshMealRating(mealId);
  return review.populate('user', 'name');
};

const update = async (reviewId, user, changes) => {
  const review = await Review.findOne({ _id: reviewId, user: user._id });
  if (!review) throw ApiError.notFound('Review not found');
  Object.assign(review, changes);
  await review.save();
  await Review.refreshMealRating(review.meal);
  return review;
};

const remove = async (reviewId, user) => {
  const filter = user.role === 'admin' ? { _id: reviewId } : { _id: reviewId, user: user._id };
  const review = await Review.findOneAndDelete(filter);
  if (!review) throw ApiError.notFound('Review not found');
  await Review.refreshMealRating(review.meal);
};

const setHidden = async (reviewId, isHidden) => {
  const review = await Review.findByIdAndUpdate(reviewId, { isHidden }, { new: true });
  if (!review) throw ApiError.notFound('Review not found');
  await Review.refreshMealRating(review.meal);
  return review;
};

// Meals in the customer's delivered orders that they have not reviewed yet.
const pendingForUser = async (userId) => {
  const orders = await Order.find({ user: userId, status: 'delivered' }).select('items.meal items.name').lean();
  const mealIds = [...new Set(orders.flatMap((o) => o.items.map((i) => String(i.meal))))];
  const reviewed = new Set((await Review.find({ user: userId, meal: { $in: mealIds } }).select('meal').lean()).map((r) => String(r.meal)));
  return Meal.find({ _id: { $in: mealIds.filter((id) => !reviewed.has(id)) } }).select('name image tags price');
};

module.exports = { create, update, remove, setHidden, pendingForUser };
