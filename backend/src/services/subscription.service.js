const { Subscription, Meal } = require('../models');
const { PLANS } = require('../config/constants');
const ApiError = require('../utils/ApiError');
const notifications = require('./notification.service');

const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const sameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime();

// Builds a varied 7-day menu that respects dietary preferences.
// Meals rotate so the same dish never appears twice on one day, and repeats are spread out.
const generateWeeklyPlan = async ({ mealsPerDay, preferences = {} }, from = new Date()) => {
  const filter = { isAvailable: true };
  if (preferences.vegan) filter.isVegan = true;
  if (preferences.glutenFree) filter.isGlutenFree = true;
  const pool = await Meal.find(filter).sort({ rating: -1 }).select('_id');
  if (pool.length < mealsPerDay) throw ApiError.badRequest('Not enough meals match your preferences for this plan');

  const ids = pool.map((m) => m._id);
  const days = [];
  let cursor = 0;
  for (let d = 0; d < 7; d++) {
    const meals = [];
    for (let k = 0; k < mealsPerDay; k++) { meals.push(ids[cursor % ids.length]); cursor++; }
    days.push({ date: addDays(startOfDay(from), d + 1), meals, skipped: false });
  }
  return days;
};

const create = async (user, { plan, billingCycle, preferences, addressId }) => {
  const existing = await Subscription.findOne({ user: user._id, status: { $in: ['active', 'paused'] } });
  if (existing) throw ApiError.conflict('You already have a subscription. Manage it from your dashboard.');

  const def = PLANS[plan];
  const prefs = { vegan: preferences?.vegan ?? user.preferences?.vegan, glutenFree: preferences?.glutenFree ?? user.preferences?.glutenFree };
  const address = addressId ? user.addresses.id(addressId) : user.defaultAddress();

  const sub = await Subscription.create({
    user: user._id,
    plan,
    billingCycle,
    mealsPerDay: def.mealsPerDay,
    pricePerMonth: billingCycle === 'annual' ? def.annualPrice : def.monthlyPrice,
    preferences: prefs,
    deliveryAddress: address ? { street: address.street, city: address.city, state: address.state, zip: address.zip, country: 'India' } : undefined,
    currentPeriodEnd: addDays(new Date(), billingCycle === 'annual' ? 365 : 30),
    weeklyPlan: await generateWeeklyPlan({ mealsPerDay: def.mealsPerDay, preferences: prefs }),
  });
  notifications.notify(user._id, { type: 'subscription', title: `${def.name} plan started`, message: 'Your first week of meals is planned. You can swap or skip any day.', link: '/dashboard' });
  return sub;
};

const findOwn = async (id, user) => {
  const sub = await Subscription.findOne({ _id: id, user: user._id });
  if (!sub) throw ApiError.notFound('Subscription not found');
  return sub;
};

const pause = async (id, user, until) => {
  const sub = await findOwn(id, user);
  if (sub.status !== 'active') throw ApiError.badRequest('Only an active subscription can be paused');
  sub.status = 'paused';
  sub.pausedUntil = until;
  await sub.save();
  notifications.notify(user._id, { type: 'subscription', title: 'Subscription paused', message: `Deliveries resume on ${until.toDateString()}.`, link: '/dashboard' });
  return sub;
};

const resume = async (id, user) => {
  const sub = await findOwn(id, user);
  if (sub.status !== 'paused') throw ApiError.badRequest('Subscription is not paused');
  sub.status = 'active';
  sub.pausedUntil = undefined;
  sub.weeklyPlan = await generateWeeklyPlan(sub);
  await sub.save();
  return sub;
};

const cancel = async (id, user, reason) => {
  const sub = await findOwn(id, user);
  if (sub.status === 'cancelled') throw ApiError.badRequest('Subscription is already cancelled');
  sub.status = 'cancelled';
  sub.cancelledAt = new Date();
  sub.cancelReason = reason;
  await sub.save();
  notifications.notify(user._id, { type: 'subscription', title: 'Subscription cancelled', message: 'We are sorry to see you go.', link: '/pricing' });
  return sub;
};

const dayOf = (sub, date) => {
  const day = sub.weeklyPlan.find((d) => sameDay(d.date, date));
  if (!day) throw ApiError.badRequest('That date is not in your current weekly plan');
  if (startOfDay(day.date) <= startOfDay(new Date())) throw ApiError.badRequest('Changes must be made at least a day in advance');
  return day;
};

const swapMeal = async (id, user, { date, fromMealId, toMealId }) => {
  const sub = await findOwn(id, user);
  const day = dayOf(sub, date);
  const idx = day.meals.findIndex((m) => String(m) === fromMealId);
  if (idx < 0) throw ApiError.badRequest('That meal is not planned for this day');
  if (day.meals.some((m) => String(m) === toMealId)) throw ApiError.badRequest('That meal is already on your menu for this day');
  const meal = await Meal.findById(toMealId);
  if (!meal || !meal.isAvailable) throw ApiError.badRequest('The new meal is not available');
  if (sub.preferences?.vegan && !meal.isVegan) throw ApiError.badRequest('That meal does not match your vegan preference');
  if (sub.preferences?.glutenFree && !meal.isGlutenFree) throw ApiError.badRequest('That meal does not match your gluten-free preference');
  day.meals.set(idx, meal._id);
  await sub.save();
  return sub.populate('weeklyPlan.meals', 'name price image tags isVegan isGlutenFree calories');
};

const skipDay = async (id, user, { date, skipped }) => {
  const sub = await findOwn(id, user);
  dayOf(sub, date).skipped = skipped;
  await sub.save();
  return sub.populate('weeklyPlan.meals', 'name price image tags isVegan isGlutenFree calories');
};

// Rolls a stale weekly plan forward when the customer opens it.
const refreshPlanIfStale = async (sub) => {
  const last = sub.weeklyPlan[sub.weeklyPlan.length - 1];
  if (sub.status === 'active' && (!last || startOfDay(last.date) < startOfDay(new Date()))) {
    sub.weeklyPlan = await generateWeeklyPlan(sub);
    await sub.save();
  }
  return sub;
};

module.exports = { create, pause, resume, cancel, swapMeal, skipDay, refreshPlanIfStale, generateWeeklyPlan };
