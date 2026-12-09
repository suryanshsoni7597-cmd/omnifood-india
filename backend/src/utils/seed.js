// Resets the database to a realistic demo state: users with roles, a menu, six months of
// orders with full status history and payments, verified reviews, coupons and a subscription.
// Run with: npm run seed
const mongoose = require('mongoose');
const env = require('../config/env');
const { PRICING, PLANS } = require('../config/constants');
const {
  User, RefreshToken, Category, Meal, Cart, Order, Payment, Review, Coupon, Subscription, Notification, Contact,
} = require('../models');
const { generateWeeklyPlan } = require('../services/subscription.service');

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const CATEGORIES = [
  { name: 'Breakfast', description: 'Light, protein-rich starts to the day', sortOrder: 1 },
  { name: 'Lunch', description: 'Balanced bowls for the middle of the day', sortOrder: 2 },
  { name: 'Dinner', description: 'Wholesome evening plates', sortOrder: 3 },
  { name: 'Vegan', description: 'Fully plant-based meals', sortOrder: 4 },
  { name: 'High Protein', description: 'Meals with 20 g of protein or more', sortOrder: 5 },
  { name: 'Comfort Food', description: 'Home-style favourites, made lighter', sortOrder: 6 },
].map((c) => ({ ...c, slug: slugify(c.name) }));

// [name, category slug, price, kcal, protein, carbs, fat, vegan, glutenFree, tags, description]
const MEALS = [
  ['Paneer Tikka Bowl', 'high-protein', 299, 420, 22, 38, 14, false, true, ['North Indian', 'High Protein', 'Paneer'], 'Grilled paneer cubes marinated in spiced yogurt, served with mint chutney and brown rice.'],
  ['Rajma Brown Rice', 'lunch', 249, 480, 18, 72, 8, true, true, ['Punjabi', 'Vegan', 'High Fiber'], 'Classic Punjabi kidney bean curry simmered with onion and tomato masala, served with brown rice.'],
  ['Millet Khichdi', 'comfort-food', 219, 360, 14, 58, 6, true, true, ['Vegan', 'Gluten-Free', 'Healthy', 'Comfort Food'], 'Millet and moong dal cooked with turmeric, cumin and seasonal vegetables.'],
  ['Grilled Tandoori Chicken', 'dinner', 349, 520, 48, 12, 18, false, true, ['North Indian', 'High Protein', 'Tandoori'], 'Tender chicken marinated in yogurt and tandoori spices, grilled and served with salad.'],
  ['Palak Corn Quinoa Bowl', 'vegan', 279, 390, 16, 52, 10, true, true, ['Vegan', 'Gluten-Free', 'Healthy'], 'Fresh spinach puree with sweet corn, quinoa and a squeeze of lemon.'],
  ['Oats Upma', 'breakfast', 179, 320, 12, 48, 8, true, false, ['South Indian', 'Breakfast', 'Healthy', 'Vegan'], 'Rolled oats tempered with mustard seeds, curry leaves and fresh vegetables.'],
  ['Moong Dal Chilla', 'breakfast', 199, 340, 20, 36, 10, false, true, ['Breakfast', 'High Protein', 'Healthy'], 'Green moong lentil pancakes with a paneer filling and green chutney.'],
  ['Chickpea Salad', 'vegan', 229, 380, 16, 56, 8, true, true, ['Vegan', 'Gluten-Free', 'Salad', 'High Fiber'], 'Chickpeas with cucumber, tomato, onion, lemon dressing and chaat masala.'],
  ['Egg Bhurji Multigrain Wrap', 'breakfast', 209, 410, 24, 34, 16, false, false, ['Breakfast', 'High Protein'], 'Spiced scrambled eggs with onions and peppers in a soft multigrain wrap.'],
  ['Fish Curry with Red Rice', 'dinner', 379, 490, 36, 48, 14, false, true, ['Coastal', 'High Protein', 'Gluten-Free'], 'Kerala style fish curry in coconut and kokum, served with red rice.'],
  ['Soya Keema Pav', 'comfort-food', 239, 450, 28, 52, 12, true, false, ['Mumbai', 'Vegan', 'High Protein'], 'Minced soya cooked Mumbai style with peas, served with whole wheat pav.'],
  ['Sprouts Poha', 'breakfast', 169, 300, 11, 50, 6, true, true, ['Breakfast', 'Vegan', 'Gluten-Free'], 'Flattened rice with mixed sprouts, peanuts, lemon and fresh coriander.'],
];

const CUSTOMERS = [
  { name: 'Amit Sharma', email: 'amit.sharma@gmail.com', phone: '+91 98110 11234', address: { street: '42 Aravali Nagar', city: 'Jaipur', state: 'Rajasthan', zip: '302001' } },
  { name: 'Sneha Gupta', email: 'sneha.gupta@gmail.com', phone: '+91 99100 22345', address: { street: '17 Vasant Kunj', city: 'New Delhi', state: 'Delhi', zip: '110070' } },
  { name: 'Rohan Mehta', email: 'rohan.mehta@gmail.com', phone: '+91 90290 33456', address: { street: '8 Koregaon Park', city: 'Pune', state: 'Maharashtra', zip: '411001' } },
  { name: 'Pooja Verma', email: 'pooja.verma@gmail.com', phone: '+91 91590 44567', address: { street: '55 Indiranagar', city: 'Bengaluru', state: 'Karnataka', zip: '560038' } },
  { name: 'Arjun Singh', email: 'arjun.singh@gmail.com', phone: '+91 88260 55678', address: { street: '23 Sector 17', city: 'Chandigarh', state: 'Punjab', zip: '160017' } },
];

const REVIEW_TEXT = [
  [5, 'Tastes like home', 'Fresh, well spiced and the portion was just right. Reached hot too.'],
  [5, 'My weekday staple', 'I order this every week. Consistent quality every single time.'],
  [4, 'Really good', 'Loved the flavours. Would like it a little spicier, but very good overall.'],
  [4, 'Healthy and filling', 'Kept me full till evening without feeling heavy.'],
  [3, 'Decent', 'Good taste, but delivery took a bit longer than the estimate.'],
];

const addMinutes = (d, m) => new Date(d.getTime() + m * 60000);
const stamp = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
const FLOW = ['pending', 'confirmed', 'preparing', 'delivering', 'delivered'];
const FLOW_OFFSET = { pending: 0, confirmed: 1, preparing: 6, delivering: 22, delivered: 38 };

// Fills an already-connected database with demo data. Wipes existing data first.
async function seedData() {

  await Promise.all([User, RefreshToken, Category, Meal, Cart, Order, Payment, Review, Coupon, Subscription, Notification, Contact]
    .map((M) => M.deleteMany({})));
  await Promise.all([Meal, Order, Category, User].map((M) => M.syncIndexes()));
  console.log('Cleared existing data');

  // Users: passwords are hashed by the User model's pre-save hook.
  const admin = await User.create({ name: 'Gaurav Saini', email: 'admin@omnifoodindia.in', password: 'Admin@123', role: 'admin', phone: '+91 96107 68239' });
  const staff = await User.create({ name: 'Kitchen Desk', email: 'staff@omnifoodindia.in', password: 'Staff@123', role: 'staff', phone: '+91 96107 68239' });
  const users = [];
  for (const c of CUSTOMERS) {
    users.push(await User.create({
      name: c.name, email: c.email, phone: c.phone, password: 'User@123',
      addresses: [{ label: 'Home', fullName: c.name, phone: c.phone, ...c.address, country: 'India', isDefault: true }],
    }));
  }

  // Menu
  const cats = await Category.insertMany(CATEGORIES);
  const catBySlug = Object.fromEntries(cats.map((c) => [c.slug, c._id]));
  const meals = await Meal.insertMany(MEALS.map(([name, cat, price, calories, protein, carbs, fat, isVegan, isGlutenFree, tags, description]) => ({
    name, slug: slugify(name), category: catBySlug[cat], price, calories, protein, carbs, fat, isVegan, isGlutenFree, tags, description,
  })));

  // Orders across the last six months, each with a believable status timeline and payment.
  const now = new Date();
  const payments = [];
  const deliveredLines = [];
  const orderCounts = {};
  let seq = 0;
  for (const [u, user] of users.entries()) {
    for (let k = 0; k < 5; k++) {
      const monthsAgo = (u + k * 2) % 6;
      const createdAt = new Date(now);
      createdAt.setMonth(createdAt.getMonth() - monthsAgo);
      createdAt.setDate(monthsAgo === 0 ? Math.max(1, now.getDate() - ((u + k) % 3)) : 2 + ((u * 7 + k * 3) % 24));
      createdAt.setHours(12 + ((u + k) % 8), (u * 13 + k * 7) % 60, 0, 0);
      if (createdAt > now) createdAt.setTime(now.getTime() - 3 * 3600000);

      const picked = [meals[(u + k) % meals.length], meals[(u + k + 4) % meals.length]];
      const items = picked.map((m, j) => {
        const quantity = 1 + ((u + j + k) % 2);
        return { meal: m._id, name: m.name, tags: m.tags, quantity, price: m.price, lineTotal: m.price * quantity };
      });
      const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
      const tax = Math.round(subtotal * PRICING.GST_RATE);
      const deliveryFee = subtotal >= PRICING.FREE_DELIVERY_ABOVE ? 0 : PRICING.DELIVERY_FEE;
      const total = subtotal + tax + deliveryFee;

      // Recent orders are spread over the live states so the kitchen board has work on it.
      const recentStates = ['delivered', 'delivering', 'preparing', 'confirmed', 'pending', 'cancelled'];
      const status = monthsAgo === 0 ? recentStates[(u + k) % recentStates.length] : (k === 4 && u === 2 ? 'cancelled' : 'delivered');
      const cod = (u + k) % 4 === 0;
      const paymentMethod = cod ? 'cod' : 'razorpay';

      const reached = status === 'cancelled' ? ['pending', 'confirmed'] : FLOW.slice(0, FLOW.indexOf(status) + 1);
      const statusHistory = reached.map((s) => ({
        status: s, at: addMinutes(createdAt, FLOW_OFFSET[s]),
        by: s === 'pending' ? user._id : staff._id,
        note: s === 'pending' ? 'Order placed' : undefined,
      }));
      if (status === 'cancelled') statusHistory.push({ status: 'cancelled', at: addMinutes(createdAt, 4), by: user._id, note: 'Cancelled by customer' });

      const paid = status !== 'pending' && status !== 'cancelled' && (!cod || status === 'delivered');
      const paymentStatus = status === 'cancelled' && !cod ? 'refunded' : paid ? 'paid' : 'pending';
      seq += 1;
      const addr = user.addresses[0].toObject();
      delete addr._id; delete addr.isDefault; delete addr.createdAt; delete addr.updatedAt;

      const order = await Order.create({
        orderNumber: `OF-${stamp(createdAt)}-${String(seq).padStart(4, '0')}`,
        user: user._id, items, subtotal, tax, deliveryFee, total,
        status, statusHistory, paymentStatus, paymentMethod,
        deliveryAddress: addr,
        estimatedDeliveryAt: addMinutes(createdAt, 35),
        deliveredAt: status === 'delivered' ? addMinutes(createdAt, FLOW_OFFSET.delivered) : undefined,
        cancelledAt: status === 'cancelled' ? addMinutes(createdAt, 4) : undefined,
        cancelReason: status === 'cancelled' ? 'Changed my plans' : undefined,
      });
      await Order.collection.updateOne({ _id: order._id }, { $set: { createdAt, updatedAt: statusHistory[statusHistory.length - 1].at } });

      if (status !== 'cancelled') items.forEach((i) => { orderCounts[i.meal] = (orderCounts[i.meal] || 0) + i.quantity; });
      if (paymentStatus !== 'pending') {
        payments.push({
          order: order._id, user: user._id, amount: total, currency: 'INR', method: paymentMethod,
          status: paymentStatus === 'refunded' ? 'refunded' : 'succeeded',
          razorpayPaymentId: cod ? undefined : `pay_demo_${order._id.toString().slice(-10)}`,
          refundedAt: paymentStatus === 'refunded' ? addMinutes(createdAt, 5) : undefined,
          createdAt, updatedAt: createdAt,
        });
      }
      if (status === 'delivered') items.forEach((i) => deliveredLines.push({ user, meal: i.meal, order, at: addMinutes(createdAt, 60 * 24) }));
    }
  }
  await Payment.collection.insertMany(payments);
  await Promise.all(Object.entries(orderCounts).map(([id, n]) => Meal.updateOne({ _id: id }, { orderCount: n })));

  // Verified-purchase reviews: one per customer per meal they actually received.
  const seen = new Set();
  let r = 0;
  for (const line of deliveredLines) {
    const key = `${line.user._id}-${line.meal}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const [rating, title, comment] = REVIEW_TEXT[r++ % REVIEW_TEXT.length];
    await Review.create({ user: line.user._id, meal: line.meal, order: line.order._id, rating, title, comment, isVerifiedPurchase: true, createdAt: line.at });
    await Order.updateOne({ _id: line.order._id }, { isReviewed: true });
  }
  await Promise.all(meals.map((m) => Review.refreshMealRating(m._id)));

  // Coupons
  const in90 = addMinutes(now, 60 * 24 * 90);
  await Coupon.insertMany([
    { code: 'WELCOME50', description: '50% off your first order, up to ₹150', type: 'percent', value: 50, maxDiscount: 150, minOrderValue: 199, firstOrderOnly: true, validUntil: in90 },
    { code: 'HEALTHY20', description: '20% off orders above ₹599, up to ₹200', type: 'percent', value: 20, maxDiscount: 200, minOrderValue: 599, perUserLimit: 3, validUntil: in90 },
    { code: 'FLAT100', description: '₹100 off orders above ₹799', type: 'flat', value: 100, minOrderValue: 799, perUserLimit: 2, usageLimit: 500, validUntil: in90 },
    { code: 'MONSOON25', description: 'Expired seasonal offer', type: 'percent', value: 25, maxDiscount: 120, validFrom: addMinutes(now, -60 * 24 * 120), validUntil: addMinutes(now, -60 * 24 * 30), isActive: true },
  ]);

  // An active subscription with a generated weekly menu.
  const amit = users[0];
  const plan = PLANS.complete;
  const periodEnd = new Date(now); periodEnd.setMonth(periodEnd.getMonth() + 1);
  const amitAddr = amit.addresses[0];
  await Subscription.create({
    user: amit._id, plan: 'complete', billingCycle: 'monthly', mealsPerDay: plan.mealsPerDay, pricePerMonth: plan.monthlyPrice,
    status: 'active', preferences: { vegan: false, glutenFree: false },
    deliveryAddress: { street: amitAddr.street, city: amitAddr.city, state: amitAddr.state, zip: amitAddr.zip, country: 'India' },
    startDate: addMinutes(now, -60 * 24 * 12), currentPeriodEnd: periodEnd,
    weeklyPlan: await generateWeeklyPlan({ mealsPerDay: plan.mealsPerDay, preferences: {} }),
  });
  await Subscription.create({
    user: users[3]._id, plan: 'starter', billingCycle: 'annual', mealsPerDay: 1, pricePerMonth: PLANS.starter.annualPrice,
    status: 'paused', pausedUntil: addMinutes(now, 60 * 24 * 7), preferences: { vegan: true },
    startDate: addMinutes(now, -60 * 24 * 40), currentPeriodEnd: addMinutes(now, 60 * 24 * 325),
    weeklyPlan: await generateWeeklyPlan({ mealsPerDay: 1, preferences: { vegan: true } }),
  });

  // A few notifications and contact messages so those screens are not empty.
  await Notification.insertMany([
    { user: amit._id, type: 'promo', title: 'Try HEALTHY20', message: 'Get 20% off orders above ₹599 this week.', link: '/meals' },
    { user: amit._id, type: 'subscription', title: 'Your weekly menu is ready', message: 'Swap meals or skip a day from your dashboard.', link: '/dashboard', isRead: true },
  ]);
  await Contact.insertMany([
    { name: 'Neha Kapoor', email: 'neha.k@gmail.com', subject: 'Corporate lunch plans', message: 'Do you offer bulk subscriptions for a team of 40 in Jaipur?' },
    { name: 'Vikram Rao', email: 'vikram.rao@gmail.com', subject: 'Delivery area', message: 'Do you deliver to Malviya Nagar? I would like to start the Complete plan.', status: 'resolved' },
  ]);

  console.log(`Seeded ${users.length + 2} users, ${meals.length} meals, ${seq} orders, ${seen.size} reviews, 4 coupons, 2 subscriptions`);
  console.log('Admin:    admin@omnifoodindia.in / Admin@123');
  console.log('Staff:    staff@omnifoodindia.in / Staff@123');
  console.log('Customer: amit.sharma@gmail.com / User@123 (and the other four customers)');
  console.log(`Admin id: ${admin._id}`);
}

module.exports = { seedData };

// Run directly: npm run seed
if (require.main === module) {
  if (env.embeddedDB) {
    console.log('No MONGODB_URI set: the built-in database loads this demo data by itself when the server starts. Nothing to do.');
    process.exit(0);
  }
  mongoose.connect(env.MONGODB_URI)
    .then(() => { console.log('Connected to MongoDB'); return seedData(); })
    .then(() => mongoose.disconnect())
    .then(() => process.exit(0))
    .catch((err) => { console.error(err); process.exit(1); });
}
