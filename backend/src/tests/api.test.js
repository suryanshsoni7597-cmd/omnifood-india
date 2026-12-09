const request = require('supertest');
const { start, stop, api, login, DEMO, getApp } = require('./helpers');

let meals;
let customer;
let newcomer;
let staff;
let admin;

beforeAll(async () => {
  await start();
  customer = await login(...DEMO.customer);
  staff = await login(...DEMO.staff);
  admin = await login(...DEMO.admin);
  const reg = await api('post', '/auth/register', { body: { name: 'New Customer', email: 'fresh@test.in', password: 'Testing123' } });
  newcomer = reg.body.data.accessToken;
  meals = (await api('get', '/meals?limit=9&sort=rating_desc')).body.data.meals;
}, 120000);
afterAll(stop);

describe('Meals', () => {
  it('lists meals with pagination', async () => {
    const res = await api('get', '/meals?limit=9');
    expect(res.body.data.meals).toHaveLength(9);
    expect(res.body.data.pages).toBe(2);
  });

  it('searches by name', async () => {
    const res = await api('get', '/meals?search=paneer');
    expect(res.body.data.meals.some((m) => /Paneer/.test(m.name))).toBe(true);
  });

  it('returns a meal with related meals and reviews', async () => {
    const res = await api('get', `/meals/${meals[0]._id}`);
    expect(res.body.data.meal).toBeDefined();
    expect(Array.isArray(res.body.data.related)).toBe(true);
    const reviews = await api('get', `/meals/${meals[0]._id}/reviews`);
    expect(Array.isArray(reviews.body.data.reviews)).toBe(true);
  });

  it('lists the 6 categories', async () => {
    const res = await api('get', '/meals/categories');
    expect(res.body.data.categories).toHaveLength(6);
  });

  it('rejects an invalid id with 400', async () => {
    expect((await api('get', '/meals/notanid')).status).toBe(400);
  });

  it('keeps the legacy /api path working', async () => {
    expect((await request(getApp()).get('/api/meals')).status).toBe(200);
  });
});

describe('Pricing and coupons', () => {
  const items = () => [{ mealId: meals[0]._id, quantity: 2 }, { mealId: meals[1]._id, quantity: 1 }];

  it('quotes subtotal, GST, delivery and total on the server', async () => {
    const res = await api('post', '/orders/quote', { token: customer, body: { items: items() } });
    const q = res.body.data.quote;
    expect(q.total).toBeGreaterThan(0);
    expect(q.total).toBeCloseTo(q.subtotal - q.discount + q.tax + q.deliveryFee, 2);
  });

  it('gives WELCOME50 to a first-time customer only', async () => {
    const fresh = await api('post', '/orders/quote', { token: newcomer, body: { items: items(), couponCode: 'WELCOME50' } });
    expect(fresh.body.data.quote.discount).toBeGreaterThan(0);
    const returning = await api('post', '/orders/quote', { token: customer, body: { items: items(), couponCode: 'WELCOME50' } });
    expect(returning.status).toBe(400);
  });

  it('refuses an expired coupon', async () => {
    const res = await api('post', '/orders/quote', { token: customer, body: { items: items(), couponCode: 'MONSOON25' } });
    expect(res.status).toBe(400);
  });

  it('validates FLAT100', async () => {
    const res = await api('post', '/coupons/validate', { token: customer, body: { code: 'FLAT100', subtotal: 900 } });
    expect(res.body.data.discount).toBe(100);
  });
});

describe('Order lifecycle', () => {
  let order;

  it('creates an order and ignores prices sent by the browser', async () => {
    const addresses = await api('get', '/users/me/addresses', { token: customer });
    const addressId = addresses.body.data.addresses[0]._id;
    const res = await api('post', '/orders', {
      token: customer,
      body: { items: [{ mealId: meals[0]._id, quantity: 1, price: 1 }], addressId, paymentMethod: 'razorpay', total: 1 },
    });
    expect(res.status).toBe(201);
    expect(res.body.data.order.total).toBeGreaterThan(100);
    order = res.body.data.order;
  });

  it('confirms the order through demo payment', async () => {
    expect((await api('get', '/payments/config')).body.data.demoMode).toBe(true);
    expect((await api('post', '/payments/create-order', { token: customer, body: { orderId: order._id } })).status).toBe(200);
    const res = await api('post', '/payments/demo-pay', { token: customer, body: { orderId: order._id } });
    expect(res.body.data.order.status).toBe('confirmed');
    expect(res.body.data.order.paymentStatus).toBe('paid');
  });

  it('shows the order and its timeline only to its owner', async () => {
    const mine = await api('get', `/orders/${order._id}`, { token: customer });
    expect(mine.body.data.order.statusHistory.length).toBeGreaterThanOrEqual(2);
    expect((await api('get', `/orders/${order._id}`, { token: newcomer })).status).toBe(404);
  });

  it('lets only staff move the order, one legal step at a time', async () => {
    expect((await api('put', `/orders/${order._id}/status`, { token: customer, body: { status: 'preparing' } })).status).toBe(403);
    expect((await api('put', `/orders/${order._id}/status`, { token: staff, body: { status: 'delivered' } })).status).toBe(400);
    for (const status of ['preparing', 'delivering', 'delivered']) {
      const res = await api('put', `/orders/${order._id}/status`, { token: staff, body: { status } });
      expect(res.body.data.order.status).toBe(status);
    }
  });

  it('does not allow cancelling a delivered order', async () => {
    expect((await api('post', `/orders/${order._id}/cancel`, { token: customer })).status).toBe(400);
  });

  it('notifies the customer and asks for reviews', async () => {
    const notes = await api('get', '/notifications', { token: customer });
    expect(notes.body.data.notifications.length).toBeGreaterThan(0);
    expect(typeof notes.body.data.unread).toBe('number');
    const pending = await api('get', '/reviews/pending', { token: customer });
    expect(Array.isArray(pending.body.data.meals)).toBe(true);
  });
});

describe('Subscriptions', () => {
  let sub;

  it('returns the weekly meal plan', async () => {
    const res = await api('get', '/subscriptions/me', { token: customer });
    sub = res.body.data.subscription;
    expect(sub.weeklyPlan).toHaveLength(7);
  });

  it('skips a day', async () => {
    const res = await api('post', `/subscriptions/${sub._id}/skip`, { token: customer, body: { date: sub.weeklyPlan[2].date, skipped: true } });
    expect(res.status).toBe(200);
  });

  it('swaps a meal and rejects a duplicate on the same day', async () => {
    const day = sub.weeklyPlan[3];
    const onDay = day.meals.map((m) => String(m._id || m));
    const fresh = meals.find((m) => !onDay.includes(String(m._id)));
    const swap = await api('post', `/subscriptions/${sub._id}/swap`, { token: customer, body: { date: day.date, fromMealId: onDay[0], toMealId: fresh._id } });
    expect(swap.status).toBe(200);
    if (onDay[1]) {
      const dup = await api('post', `/subscriptions/${sub._id}/swap`, { token: customer, body: { date: day.date, fromMealId: String(fresh._id), toMealId: onDay[1] } });
      expect(dup.status).toBe(400);
    }
  });
});

describe('Admin', () => {
  it('shows dashboard stats to admins only', async () => {
    expect((await api('get', '/admin/dashboard', { token: staff })).status).toBe(403);
    const res = await api('get', '/admin/dashboard', { token: admin });
    expect(res.body.data.stats.revenue).toBeGreaterThan(0);
    expect(res.body.data.monthlyRevenue.length).toBeGreaterThan(0);
  });

  it('lists users and refuses unknown fields on update', async () => {
    const users = await api('get', '/admin/users', { token: admin });
    expect(users.body.data.users.length).toBeGreaterThanOrEqual(7);
    const res = await api('put', `/admin/users/${users.body.data.users[0]._id}`, { token: admin, body: { password: 'hack' } });
    expect(res.status).toBe(400);
  });

  it('lists coupons and subscriptions', async () => {
    expect((await api('get', '/coupons', { token: admin })).body.data.coupons).toHaveLength(4);
    expect((await api('get', '/admin/subscriptions', { token: admin })).body.data.subscriptions).toHaveLength(2);
  });
});

describe('Contact form', () => {
  it('accepts a message', async () => {
    const res = await api('post', '/contact', { body: { name: 'Tester', email: 'a@b.in', message: 'Hello there team' } });
    expect(res.status).toBe(201);
  });
});
