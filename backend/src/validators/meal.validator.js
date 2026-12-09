const { z, objectId, pageQuery, boolString } = require('./common');

const mealBody = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(1000),
  price: z.coerce.number().int().min(1).max(10000),
  category: objectId.optional().or(z.literal('').transform(() => undefined)),
  tags: z.union([z.array(z.string().trim().min(1).max(30)), z.string().transform((s) => s.split(',').map((t) => t.trim()).filter(Boolean))]).optional(),
  calories: z.coerce.number().int().min(0).max(5000).optional(),
  protein: z.coerce.number().min(0).max(500).optional(),
  carbs: z.coerce.number().min(0).max(500).optional(),
  fat: z.coerce.number().min(0).max(500).optional(),
  isVegan: boolString.optional(),
  isGlutenFree: boolString.optional(),
  isAvailable: boolString.optional(),
  stock: z.coerce.number().int().min(0).nullable().optional(),
});

module.exports = {
  list: {
    query: z.object({
      ...pageQuery,
      category: objectId.optional(),
      search: z.string().trim().max(60).optional(),
      vegan: boolString.optional(),
      glutenFree: boolString.optional(),
      minPrice: z.coerce.number().min(0).optional(),
      maxPrice: z.coerce.number().min(0).optional(),
      maxCalories: z.coerce.number().min(0).optional(),
      sort: z.enum(['price_asc', 'price_desc', 'rating_desc', 'popular', 'newest']).optional(),
      includeUnavailable: boolString.optional(),
    }),
  },
  create: { body: mealBody },
  update: { body: mealBody.partial() },
};
