const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', index: true },
  subscription: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription' },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'INR' },
  status: { type: String, enum: ['pending', 'succeeded', 'failed', 'refunded'], default: 'pending', index: true },
  method: { type: String, enum: ['razorpay', 'upi', 'card', 'netbanking', 'cod', 'demo'], default: 'razorpay' },
  razorpayOrderId: { type: String, index: true },
  razorpayPaymentId: String,
  failureReason: String,
  refundedAt: Date,
}, { timestamps: true });

paymentSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
