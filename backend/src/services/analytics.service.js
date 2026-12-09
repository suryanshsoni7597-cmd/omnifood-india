const { User, Order, Meal, Payment, Subscription, Review } = require('../models');

// Numbers for the admin dashboard. Revenue counts only payments that actually succeeded.
const dashboard = async ({ months = 6 } = {}) => {
  const since = new Date();
  since.setMonth(since.getMonth() - (months - 1));
  since.setDate(1); since.setHours(0, 0, 0, 0);

  const [users, orders, meals, activeSubs, revenueAgg, monthlyRevenue, ordersByStatus, topMeals, recentOrders, newUsers, avgRating] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Order.countDocuments(),
    Meal.countDocuments({ isAvailable: true }),
    Subscription.countDocuments({ status: 'active' }),
    Payment.aggregate([{ $match: { status: 'succeeded' } }, { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    Payment.aggregate([
      { $match: { status: 'succeeded', createdAt: { $gte: since } } },
      { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, revenue: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { '_id.y': 1, '_id.m': 1 } },
    ]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      { $group: { _id: '$items.meal', name: { $first: '$items.name' }, quantity: { $sum: '$items.quantity' }, revenue: { $sum: '$items.lineTotal' } } },
      { $sort: { quantity: -1 } },
      { $limit: 5 },
    ]),
    Order.find().populate('user', 'name email').sort('-createdAt').limit(8).lean(),
    User.countDocuments({ role: 'user', createdAt: { $gte: since } }),
    Review.aggregate([{ $match: { isHidden: false } }, { $group: { _id: null, avg: { $avg: '$rating' } } }]),
  ]);

  const revenue = revenueAgg[0]?.total || 0;
  const paidOrders = revenueAgg[0]?.count || 0;

  return {
    stats: {
      users, orders, meals, activeSubscriptions: activeSubs, revenue, newUsers,
      averageOrderValue: paidOrders ? Math.round(revenue / paidOrders) : 0,
      averageRating: avgRating[0]?.avg ? Math.round(avgRating[0].avg * 10) / 10 : 0,
    },
    // `_id` stays the month number for the existing dashboard chart.
    monthlyRevenue: monthlyRevenue.map((r) => ({ _id: r._id.m, year: r._id.y, revenue: r.revenue, count: r.count })),
    ordersByStatus: ordersByStatus.map((s) => ({ status: s._id, count: s.count })),
    topMeals,
    recentOrders,
  };
};

module.exports = { dashboard };
