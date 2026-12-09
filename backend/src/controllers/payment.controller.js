const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const payments = require('../services/payment.service');

exports.config = asyncHandler(async (req, res) => success(res, { demoMode: payments.isDemo(), provider: payments.isDemo() ? 'demo' : 'razorpay' }));

exports.createOrder = asyncHandler(async (req, res) => success(res, await payments.createGatewayOrder(req.body.orderId, req.user)));

exports.verify = asyncHandler(async (req, res) => {
  const order = await payments.verify(req.body, req.user);
  success(res, { order, verified: true }, 'Payment successful');
});

exports.demoPay = asyncHandler(async (req, res) => {
  const order = await payments.demoPay(req.body.orderId, req.user);
  success(res, { order }, 'Payment successful (demo mode)');
});

exports.webhook = asyncHandler(async (req, res) => {
  await payments.handleWebhook(req.body, req.headers['x-razorpay-signature']);
  res.json({ received: true });
});
