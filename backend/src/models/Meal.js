const mongoose = require('mongoose');

const mealSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  slug: { type: String, lowercase: true, index: true },
  description: { type: String, required: true, maxlength: 1000 },
  price: { type: Number, required: true, min: 1 },
  emoji: String, // legacy field kept for old records
  image: String,
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
  tags: [{ type: String, trim: true }],
  calories: { type: Number, min: 0 },
  protein: { type: Number, min: 0 },
  carbs: { type: Number, min: 0 },
  fat: { type: Number, min: 0 },
  isVegan: { type: Boolean, default: false },
  isGlutenFree: { type: Boolean, default: false },
  isAvailable: { type: Boolean, default: true },
  stock: { type: Number, min: 0, default: null }, // null = unlimited
  rating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0 },
  ratingBreakdown: { type: Map, of: Number, default: {} },
  orderCount: { type: Number, default: 0 },
}, { timestamps: true });

mealSchema.index({ name: 'text', description: 'text', tags: 'text' });
mealSchema.index({ category: 1, isAvailable: 1 });
mealSchema.index({ price: 1 });
mealSchema.index({ rating: -1 });

mealSchema.pre('save', function makeSlug(next) {
  if (this.isModified('name')) {
    this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }
  next();
});

module.exports = mongoose.model('Meal', mealSchema);
