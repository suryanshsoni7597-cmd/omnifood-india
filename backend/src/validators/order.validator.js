const { z, objectId, address, pageQuery } = require('./common');

const items = z.array(z.object({
  mealId: objectId,
  quantity: z.coerce.number().int().min(1).max(20),
})).min(1, 'Your cart is empty').max(30);

const quoteBody = z.object({
  items,
  couponCode: z.string().trim().toUpperCase().max(20).optional().or(z.literal('').transform(() => undefined)),
});

module.exports = {
  quote: { body: quoteBody },
  create: {
    body: quoteBody.extend({
      addressId: objectId.optional(),
      deliveryAddress: address.optional(),
      paymentMethod: z.enum(['razorpay', 'upi', 'card', 'netbanking', 'cod']).default('razorpay'),
      notes: z.string().trim().max(300).optional(),
    }).refine((b) => b.addressId || b.deliveryAddress, { message: 'A delivery address is required', path: ['deliveryAddress'] }),
  },
  list: {
    query: z.object({
      ...pageQuery,
      status: z.enum(['pending', 'confirmed', 'preparing', 'delivering', 'delivered', 'cancelled']).optional(),
      search: z.string().trim().max(40).optional(),
      scope: z.enum(['mine', 'all']).optional(),
    }),
  },
  updateStatus: {
    body: z.object({
      status: z.enum(['confirmed', 'preparing', 'delivering', 'delivered', 'cancelled']),
      note: z.string().trim().max(200).optional(),
    }),
  },
  cancel: { body: z.object({ reason: z.string().trim().max(200).optional() }) },
};
