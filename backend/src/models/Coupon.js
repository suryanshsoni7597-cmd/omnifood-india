const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true, match: [/^[A-Z0-9]{3,20}$/, 'Code must be 3 to 20 letters or digits'] },
  description: { type: String, maxlength: 200 },
  type: { type: String, enum: ['percent', 'flat'], required: true },
  value: { type: Number, required: true, min: 1 },
  maxDiscount: { type: Number, min: 0 },   // cap for percent coupons
  minOrderValue: { type: Number, default: 0, min: 0 },
  validFrom: { type: Date, default: Date.now },
  validUntil: Date,
  usageLimit: { type: Number, min: 1 },    // total redemptions allowed
  perUserLimit: { type: Number, default: 1, min: 1 },
  usedCount: { type: Number, default: 0 },
  redemptions: [{ _id: false, user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' }, at: { type: Date, default: Date.now } }],
  firstOrderOnly: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

couponSchema.path('value').validate(function percentCap(v) {
  return this.type !== 'percent' || v <= 90;
}, 'Percent discount cannot exceed 90');

module.exports = mongoose.model('Coupon', couponSchema);
