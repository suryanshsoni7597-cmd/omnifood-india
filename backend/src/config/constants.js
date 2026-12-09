// Business rules in one place, so prices and limits are never trusted from the client.
module.exports = {
  ROLES: Object.freeze({ CUSTOMER: 'user', STAFF: 'staff', ADMIN: 'admin' }),

  PRICING: Object.freeze({
    GST_RATE: 0.05,
    DELIVERY_FEE: 49,
    FREE_DELIVERY_ABOVE: 999,
    MAX_QTY_PER_ITEM: 20,
  }),

  // Allowed order status moves. Anything not listed here is rejected.
  ORDER_FLOW: Object.freeze({
    pending: ['confirmed', 'cancelled'],
    confirmed: ['preparing', 'cancelled'],
    preparing: ['delivering'],
    delivering: ['delivered'],
    delivered: [],
    cancelled: [],
  }),
  CUSTOMER_CANCELLABLE: Object.freeze(['pending', 'confirmed']),
  DELIVERY_ETA_MINUTES: 35,

  PLANS: Object.freeze({
    starter: { name: 'Starter', mealsPerDay: 1, monthlyPrice: 2499, annualPrice: 2124 },
    complete: { name: 'Complete', mealsPerDay: 2, monthlyPrice: 4499, annualPrice: 3824 },
    premium: { name: 'Premium', mealsPerDay: 3, monthlyPrice: 6999, annualPrice: 5949 },
  }),

  AUTH: Object.freeze({
    MAX_FAILED_LOGINS: 5,
    LOCK_MINUTES: 15,
    RESET_TOKEN_MINUTES: 15,
    REFRESH_COOKIE: 'omnifood_rt',
  }),

  UPLOAD: Object.freeze({
    MAX_IMAGE_BYTES: 2 * 1024 * 1024,
    IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  }),
};
