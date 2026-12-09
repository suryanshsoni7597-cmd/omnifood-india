const mongoose = require('mongoose');

const dayPlanSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  meals: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Meal' }],
  skipped: { type: Boolean, default: false },
}, { _id: false });

const subscriptionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  plan: { type: String, enum: ['starter', 'complete', 'premium'], required: true },
  billingCycle: { type: String, enum: ['monthly', 'annual'], default: 'monthly' },
  mealsPerDay: { type: Number, required: true, min: 1, max: 3 },
  pricePerMonth: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  status: { type: String, enum: ['active', 'paused', 'cancelled'], default: 'active', index: true },
  preferences: { vegan: Boolean, glutenFree: Boolean },
  deliveryAddress: { street: String, city: String, state: String, zip: String, country: String },
  startDate: { type: Date, default: Date.now },
  currentPeriodEnd: Date,
  pausedUntil: Date,
  cancelledAt: Date,
  cancelReason: String,
  weeklyPlan: [dayPlanSchema],
}, { timestamps: true });

module.exports = mongoose.model('Subscription', subscriptionSchema);
