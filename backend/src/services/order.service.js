const { Order, Meal, Payment, User, Cart } = require('../models');
const { ORDER_FLOW, CUSTOMER_CANCELLABLE, DELIVERY_ETA_MINUTES } = require('../config/constants');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const pricing = require('./pricing.service');
const couponService = require('./coupon.service');
const notifications = require('./notification.service');
const email = require('./email.service');

const resolveAddress = (user, { addressId, deliveryAddress }) => {
  if (addressId) {
    const saved = user.addresses.id(addressId);
    if (!saved) throw ApiError.badRequest('Saved address not found');
    const { label, fullName, phone, street, city, state, zip, country } = saved;
    return { label, fullName, phone, street, city, state, zip, country };
  }
  return { ...deliveryAddress, country: 'India' };
};

// Places an order at server-side prices. It starts unpaid ("pending") unless it is cash on delivery.
const create = async (user, body) => {
  const q = await pricing.quote(body, user._id);
  const isCod = body.paymentMethod === 'cod';
  const order = await Order.create({
    user: user._id,
    items: q.items,
    subtotal: q.subtotal, discount: q.discount, tax: q.tax, deliveryFee: q.deliveryFee, total: q.total,
    coupon: q.coupon ? { code: q.coupon.code, discount: q.coupon.discount } : undefined,
    deliveryAddress: resolveAddress(user, body),
    paymentMethod: body.paymentMethod,
    notes: body.notes,
    status: 'pending',
    statusHistory: [{ status: 'pending', note: 'Order placed', by: user._id }],
  });
  if (isCod) await confirmOrder(order, { method: 'cod', paid: false });
  return order;
};

// Atomically takes stock for one line (stock null means unlimited) and bumps the popularity counter.
const adjustLine = (line, direction) => {
  const qty = line.quantity * direction;
  const filter = { _id: line.meal };
  if (direction < 0) filter.$or = [{ stock: null }, { stock: { $gte: line.quantity } }];
  return Meal.updateOne(filter, [{
    $set: {
      orderCount: { $max: [0, { $add: [{ $ifNull: ['$orderCount', 0] }, -qty] }] },
      stock: { $cond: [{ $eq: [{ $ifNull: ['$stock', null] }, null] }, null, { $add: ['$stock', qty] }] },
    },
  }]);
};

const reserveStock = async (order) => {
  const taken = [];
  for (const line of order.items) {
    const res = await adjustLine(line, -1);
    if (!res.modifiedCount) {
      await Promise.all(taken.map((t) => adjustLine(t, 1)));
      throw ApiError.conflict(`${line.name} just sold out`);
    }
    taken.push(line);
  }
};

const releaseLine = (line) => adjustLine(line, 1);

// Moves a pending order to confirmed after payment (or straight away for cash on delivery).
const confirmOrder = async (order, { method, paid, razorpayPaymentId, razorpayOrderId }) => {
  if (order.status !== 'pending') return order; // idempotent: webhook and client may both report success

  await reserveStock(order);
  if (order.coupon?.code) {
    const ok = await couponService.redeem(order.coupon.code, order.user, order._id);
    if (!ok) logger.warn(`Coupon ${order.coupon.code} limit reached during payment for ${order.orderNumber}`);
  }

  order.status = 'confirmed';
  order.paymentStatus = paid ? 'paid' : 'pending';
  order.estimatedDeliveryAt = new Date(Date.now() + DELIVERY_ETA_MINUTES * 60 * 1000);
  order.statusHistory.push({ status: 'confirmed', note: paid ? 'Payment received' : 'Cash on delivery' });
  await order.save();

  if (paid) {
    await Payment.findOneAndUpdate(
      { order: order._id },
      { user: order.user, amount: order.total, status: 'succeeded', method, razorpayPaymentId, razorpayOrderId },
      { upsert: true, setDefaultsOnInsert: true },
    );
  }
  await Cart.updateOne({ user: order.user }, { items: [] });

  const user = await User.findById(order.user);
  notifications.orderStatus(order);
  if (user) email.orderConfirmed(user, order);
  return order;
};

// Staff/admin status changes, following the allowed flow only.
const changeStatus = async (orderId, { status, note }, actor) => {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (order.status === 'pending' && status === 'confirmed') {
    throw ApiError.badRequest('An unpaid order is confirmed automatically when payment succeeds');
  }
  const allowed = ORDER_FLOW[order.status] || [];
  if (!allowed.includes(status)) {
    throw ApiError.badRequest(`Cannot move an order from ${order.status} to ${status}`);
  }
  if (status === 'cancelled') return cancel(order, { reason: note, actor });

  order.status = status;
  order.statusHistory.push({ status, note, by: actor._id });
  if (status === 'delivered') {
    order.deliveredAt = new Date();
    if (order.paymentMethod === 'cod') {
      order.paymentStatus = 'paid';
      await Payment.create({ order: order._id, user: order.user, amount: order.total, status: 'succeeded', method: 'cod' });
    }
  }
  await order.save();
  notifications.orderStatus(order);
  return order;
};

// Cancels an order, returns stock, and marks a paid order for refund.
const cancel = async (order, { reason, actor }) => {
  if (order.status === 'cancelled') throw ApiError.badRequest('Order is already cancelled');
  const wasConfirmed = order.status !== 'pending';

  if (wasConfirmed) await Promise.all(order.items.map((l) => releaseLine(l)));
  order.status = 'cancelled';
  order.cancelledAt = new Date();
  order.cancelReason = reason;
  order.statusHistory.push({ status: 'cancelled', note: reason || 'Cancelled', by: actor?._id });
  if (order.paymentStatus === 'paid') {
    order.paymentStatus = 'refunded';
    await Payment.updateOne({ order: order._id, status: 'succeeded' }, { status: 'refunded', refundedAt: new Date() });
  }
  await order.save();
  notifications.orderStatus(order);
  return order;
};

const cancelByCustomer = async (orderId, user, reason) => {
  const order = await Order.findOne({ _id: orderId, user: user._id });
  if (!order) throw ApiError.notFound('Order not found');
  if (!CUSTOMER_CANCELLABLE.includes(order.status)) {
    throw ApiError.badRequest('This order is already being prepared and can no longer be cancelled');
  }
  return cancel(order, { reason: reason || 'Cancelled by customer', actor: user });
};

module.exports = { create, confirmOrder, changeStatus, cancelByCustomer };
