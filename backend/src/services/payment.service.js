const crypto = require('crypto');
const env = require('../config/env');
const { Order, Payment } = require('../models');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const orderService = require('./order.service');

let razorpay = null;
if (env.razorpayEnabled) {
  const Razorpay = require('razorpay');
  razorpay = new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET });
}

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)); const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

const loadOwnPendingOrder = async (orderId, user) => {
  const order = await Order.findOne({ _id: orderId, user: user._id });
  if (!order) throw ApiError.notFound('Order not found');
  if (order.paymentStatus === 'paid') throw ApiError.badRequest('This order is already paid');
  if (order.status !== 'pending') throw ApiError.badRequest('This order cannot be paid for');
  return order;
};

const demoAllowed = () => !razorpay && env.ALLOW_DEMO_PAYMENTS;

// Creates a Razorpay order for the amount stored on our order (never an amount from the client).
const createGatewayOrder = async (orderId, user) => {
  const order = await loadOwnPendingOrder(orderId, user);
  if (!razorpay) {
    if (!demoAllowed()) throw ApiError.badRequest('Online payment is not available right now. Please choose cash on delivery.');
    return { mode: 'demo', orderId: order._id, amount: order.total };
  }

  const rzp = await razorpay.orders.create({
    amount: Math.round(order.total * 100),
    currency: 'INR',
    receipt: order.orderNumber,
    notes: { orderId: String(order._id), userId: String(user._id) },
  });
  order.razorpayOrderId = rzp.id;
  await order.save();
  await Payment.findOneAndUpdate(
    { order: order._id },
    { user: user._id, amount: order.total, razorpayOrderId: rzp.id, status: 'pending', method: 'razorpay' },
    { upsert: true, setDefaultsOnInsert: true },
  );
  return { mode: 'razorpay', key: env.RAZORPAY_KEY_ID, razorpayOrderId: rzp.id, amount: rzp.amount, currency: rzp.currency, orderNumber: order.orderNumber };
};

// Checks the signature Razorpay returns to the browser after a successful payment.
const verify = async (body, user) => {
  if (!razorpay) throw ApiError.badRequest('Online payments are not configured');
  const order = await Order.findOne({ _id: body.orderId, user: user._id });
  if (!order) throw ApiError.notFound('Order not found');
  if (order.razorpayOrderId !== body.razorpay_order_id) throw ApiError.badRequest('Payment does not match this order');

  const expected = crypto.createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`).digest('hex');
  if (!safeEqual(expected, body.razorpay_signature)) {
    await Payment.updateOne({ order: order._id }, { status: 'failed', failureReason: 'Signature mismatch' });
    throw ApiError.badRequest('Payment could not be verified');
  }
  return orderService.confirmOrder(order, {
    method: 'razorpay', paid: true, razorpayPaymentId: body.razorpay_payment_id, razorpayOrderId: body.razorpay_order_id,
  });
};

// Demo mode: lets the full flow be exercised without gateway keys (local runs and project demos).
// It is never available once real Razorpay keys are configured, and can be switched off with
// ALLOW_DEMO_PAYMENTS=false.
const demoPay = async (orderId, user) => {
  if (!demoAllowed()) throw ApiError.forbidden('Demo payments are disabled');
  const order = await loadOwnPendingOrder(orderId, user);
  return orderService.confirmOrder(order, { method: 'demo', paid: true, razorpayPaymentId: `demo_${Date.now()}` });
};

// Server-to-server confirmation from Razorpay. Needs the raw request body for the signature.
const handleWebhook = async (rawBody, signature) => {
  if (!env.RAZORPAY_WEBHOOK_SECRET) throw ApiError.badRequest('Webhook not configured');
  const expected = crypto.createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest('hex');
  if (!safeEqual(expected, signature || '')) throw ApiError.badRequest('Invalid webhook signature');

  const event = JSON.parse(rawBody.toString('utf8'));
  const entity = event.payload?.payment?.entity;
  if (!entity) return;
  const order = await Order.findOne({ razorpayOrderId: entity.order_id });
  if (!order) return logger.warn(`Webhook for unknown Razorpay order ${entity.order_id}`);

  if (event.event === 'payment.captured') {
    await orderService.confirmOrder(order, { method: 'razorpay', paid: true, razorpayPaymentId: entity.id, razorpayOrderId: entity.order_id });
  } else if (event.event === 'payment.failed') {
    order.paymentStatus = 'failed';
    await order.save();
    await Payment.updateOne({ order: order._id }, { status: 'failed', failureReason: entity.error_description });
  }
};

module.exports = { createGatewayOrder, verify, demoPay, handleWebhook, isDemo: demoAllowed };
