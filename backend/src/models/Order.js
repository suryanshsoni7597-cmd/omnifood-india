const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  meal: { type: mongoose.Schema.Types.ObjectId, ref: 'Meal' },
  name: String,
  image: String,
  tags: [String],
  quantity: { type: Number, min: 1 },
  price: Number, // unit price at the time of ordering
  lineTotal: Number,
}, { _id: false });

const statusEventSchema = new mongoose.Schema({
  status: String,
  note: String,
  by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  at: { type: Date, default: Date.now },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: { type: [orderItemSchema], validate: [(v) => v.length > 0, 'Order must have at least one item'] },

  subtotal: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  deliveryFee: { type: Number, default: 0 },
  total: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  coupon: { code: String, discount: Number },

  status: {
    type: String,
    enum: ['pending', 'confirmed', 'preparing', 'delivering', 'delivered', 'cancelled'],
    default: 'pending',
  },
  statusHistory: [statusEventSchema],
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
  paymentMethod: { type: String, enum: ['razorpay', 'upi', 'card', 'netbanking', 'cod', 'demo'], default: 'razorpay' },
  razorpayOrderId: String,

  deliveryAddress: {
    label: String, fullName: String, phone: String,
    street: String, city: String, state: String, zip: String, country: { type: String, default: 'India' },
  },
  notes: { type: String, maxlength: 300 },
  estimatedDeliveryAt: Date,
  deliveredAt: Date,
  cancelledAt: Date,
  cancelReason: String,
  isReviewed: { type: Boolean, default: false },
}, { timestamps: true });

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1, createdAt: -1 });

// Human-friendly order number such as OF-20261208-4K7Q
orderSchema.pre('validate', function setOrderNumber(next) {
  if (!this.orderNumber) {
    const d = new Date();
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    this.orderNumber = `OF-${stamp}-${rand}`;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
