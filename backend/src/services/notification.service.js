const { Notification } = require('../models');
const logger = require('../utils/logger');

// In-app notifications. Failures are logged, never allowed to break the main action.
const notify = async (userId, { type = 'system', title, message, link }) => {
  try {
    await Notification.create({ user: userId, type, title, message, link });
  } catch (err) {
    logger.error(`Notification failed: ${err.message}`);
  }
};

const ORDER_MESSAGES = {
  confirmed: ['Order confirmed', 'Your order is confirmed and queued in the kitchen.'],
  preparing: ['Being prepared', 'Our chefs have started preparing your meal.'],
  delivering: ['Out for delivery', 'Your meal is on its way.'],
  delivered: ['Delivered', 'Enjoy your meal. Tell us how it was by leaving a review.'],
  cancelled: ['Order cancelled', 'Your order has been cancelled.'],
};

const orderStatus = (order) => {
  const [title, message] = ORDER_MESSAGES[order.status] || [];
  if (!title) return;
  return notify(order.user._id || order.user, {
    type: 'order', title: `${title}: ${order.orderNumber}`, message, link: `/orders/${order._id}`,
  });
};

module.exports = { notify, orderStatus };
