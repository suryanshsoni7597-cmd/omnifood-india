const { Order } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const { paginate, pageMeta, escapeRegex } = require('../utils/pagination');
const pricing = require('../services/pricing.service');
const orderService = require('../services/order.service');

const isStaff = (user) => ['admin', 'staff'].includes(user.role);

exports.quote = asyncHandler(async (req, res) => success(res, { quote: await pricing.quote(req.body, req.user?._id) }));

exports.create = asyncHandler(async (req, res) => {
  const order = await orderService.create(req.user, req.body);
  success(res, { order }, 'Order placed', 201);
});

// Customers see their own orders; staff and admins see everything unless they ask for scope=mine.
exports.list = asyncHandler(async (req, res) => {
  const q = req.validatedQuery;
  const filter = isStaff(req.user) && q.scope !== 'mine' ? {} : { user: req.user._id };
  if (q.status) filter.status = q.status;
  if (q.search) filter.orderNumber = new RegExp(escapeRegex(q.search), 'i');
  const page = paginate(q, { defaultLimit: 50, maxLimit: 100 });
  const [orders, total] = await Promise.all([
    Order.find(filter).populate('user', 'name email').sort('-createdAt').skip(page.skip).limit(page.limit).lean(),
    Order.countDocuments(filter),
  ]);
  success(res, { orders }, 'Success', 200, pageMeta(page, total));
});

exports.get = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone').populate('statusHistory.by', 'name role');
  if (!order) throw ApiError.notFound('Order not found');
  if (!isStaff(req.user) && String(order.user._id) !== String(req.user._id)) throw ApiError.notFound('Order not found');
  success(res, { order });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const order = await orderService.changeStatus(req.params.id, req.body, req.user);
  success(res, { order }, `Order marked ${order.status}`);
});

exports.cancel = asyncHandler(async (req, res) => {
  const order = await orderService.cancelByCustomer(req.params.id, req.user, req.body.reason);
  success(res, { order }, 'Order cancelled');
});

// Re-adds a past order's items to a fresh quote so the customer can order again in one tap.
exports.reorder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!order) throw ApiError.notFound('Order not found');
  const quote = await pricing.quote({ items: order.items.map((i) => ({ mealId: String(i.meal), quantity: i.quantity })) }, req.user._id);
  success(res, { quote });
});
