const { z, objectId, pageQuery, email, address, boolString } = require('./common');

const couponBody = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, 'Code must be 3 to 20 letters or digits'),
  description: z.string().trim().max(200).optional(),
  type: z.enum(['percent', 'flat']),
  value: z.coerce.number().positive(),
  maxDiscount: z.coerce.number().min(0).optional(),
  minOrderValue: z.coerce.number().min(0).optional(),
  validFrom: z.coerce.date().optional(),
  validUntil: z.coerce.date().optional(),
  usageLimit: z.coerce.number().int().min(1).optional(),
  perUserLimit: z.coerce.number().int().min(1).optional(),
  firstOrderOnly: z.boolean().optional(),
  isActive: z.boolean().optional(),
}).refine((c) => c.type !== 'percent' || c.value <= 90, { message: 'Percent discount cannot exceed 90', path: ['value'] })
  .refine((c) => !c.validFrom || !c.validUntil || c.validUntil > c.validFrom, { message: 'End date must be after start date', path: ['validUntil'] });

module.exports = {
  review: {
    create: {
      body: z.object({
        mealId: objectId,
        rating: z.coerce.number().int().min(1).max(5),
        title: z.string().trim().max(80).optional(),
        comment: z.string().trim().max(1000).optional(),
      }),
    },
    update: {
      body: z.object({
        rating: z.coerce.number().int().min(1).max(5).optional(),
        title: z.string().trim().max(80).optional(),
        comment: z.string().trim().max(1000).optional(),
      }),
    },
    list: { query: z.object({ ...pageQuery, sort: z.enum(['newest', 'highest', 'lowest']).optional() }) },
  },
  coupon: {
    create: { body: couponBody },
    update: { body: couponBody.innerType().innerType().partial() },
    validate: { body: z.object({ code: z.string().trim().toUpperCase().min(1).max(20), subtotal: z.coerce.number().min(0) }) },
  },
  address: {
    create: { body: address },
    update: { body: address.partial() },
  },
  subscription: {
    create: {
      body: z.object({
        plan: z.enum(['starter', 'complete', 'premium']),
        billingCycle: z.enum(['monthly', 'annual']).default('monthly'),
        preferences: z.object({ vegan: z.boolean().optional(), glutenFree: z.boolean().optional() }).optional(),
        addressId: objectId.optional(),
      }),
    },
    pause: { body: z.object({ until: z.coerce.date().refine((d) => d > new Date(), 'Pause date must be in the future') }) },
    cancel: { body: z.object({ reason: z.string().trim().max(200).optional() }) },
    swap: { body: z.object({ date: z.coerce.date(), fromMealId: objectId, toMealId: objectId }) },
    skip: { body: z.object({ date: z.coerce.date(), skipped: z.boolean().default(true) }) },
    adminUpdate: { body: z.object({ status: z.enum(['active', 'paused', 'cancelled']) }) },
  },
  contact: {
    create: {
      body: z.object({
        name: z.string().trim().min(2).max(80),
        email,
        subject: z.string().trim().max(150).optional(),
        message: z.string().trim().min(10, 'Message should be at least 10 characters').max(3000),
      }),
    },
    update: { body: z.object({ status: z.enum(['new', 'read', 'resolved']) }) },
  },
  admin: {
    users: { query: z.object({ ...pageQuery, search: z.string().trim().max(60).optional(), role: z.enum(['user', 'staff', 'admin']).optional() }) },
    updateUser: { body: z.object({ role: z.enum(['user', 'staff', 'admin']).optional(), isActive: z.boolean().optional() }).strict() },
    analytics: { query: z.object({ months: z.coerce.number().int().min(1).max(24).optional() }) },
  },
  notifications: { list: { query: z.object({ ...pageQuery, unread: boolString.optional() }) } },
  cart: {
    add: { body: z.object({ mealId: objectId, quantity: z.coerce.number().int().min(1).max(20).default(1) }) },
    update: { body: z.object({ mealId: objectId, quantity: z.coerce.number().int().min(0).max(20) }) },
    replace: { body: z.object({ items: z.array(z.object({ mealId: objectId, quantity: z.coerce.number().int().min(1).max(20) })).max(30) }) },
  },
  payment: {
    verify: {
      body: z.object({
        orderId: objectId,
        razorpay_order_id: z.string().min(1),
        razorpay_payment_id: z.string().min(1),
        razorpay_signature: z.string().min(1),
      }),
    },
    orderOnly: { body: z.object({ orderId: objectId }) },
  },
};
