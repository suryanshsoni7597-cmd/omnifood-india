const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  meal: { type: mongoose.Schema.Types.ObjectId, ref: 'Meal', required: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: { type: String, trim: true, maxlength: 80 },
  comment: { type: String, trim: true, maxlength: 1000 },
  isVerifiedPurchase: { type: Boolean, default: false },
  isHidden: { type: Boolean, default: false },
}, { timestamps: true });

// One review per customer per meal.
reviewSchema.index({ meal: 1, user: 1 }, { unique: true });
reviewSchema.index({ meal: 1, createdAt: -1 });

// Recompute the meal's average rating, count and star breakdown from visible reviews.
reviewSchema.statics.refreshMealRating = async function refreshMealRating(mealId) {
  const id = new mongoose.Types.ObjectId(String(mealId));
  const rows = await this.aggregate([
    { $match: { meal: id, isHidden: false } },
    { $group: { _id: '$rating', count: { $sum: 1 } } },
  ]);
  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let count = 0; let sum = 0;
  rows.forEach((r) => { breakdown[r._id] = r.count; count += r.count; sum += r._id * r.count; });
  await mongoose.model('Meal').findByIdAndUpdate(id, {
    rating: count ? Math.round((sum / count) * 10) / 10 : 0,
    reviewCount: count,
    ratingBreakdown: breakdown,
  });
};

module.exports = mongoose.model('Review', reviewSchema);
