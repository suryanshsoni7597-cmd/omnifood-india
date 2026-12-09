const { z } = require('zod');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const idParam = z.object({ id: objectId });
const pageQuery = {
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
};
const password = z.string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password is too long')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');
const email = z.string().trim().toLowerCase().email('Enter a valid email');
const phone = z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/, 'Enter a valid Indian mobile number');
const pin = z.string().trim().regex(/^\d{6}$/, 'PIN code must be 6 digits');
const boolString = z.union([z.boolean(), z.enum(['true', 'false']).transform((v) => v === 'true')]);

const address = z.object({
  label: z.string().trim().max(30).optional(),
  fullName: z.string().trim().max(80).optional(),
  phone: phone.optional().or(z.literal('')),
  street: z.string().trim().min(5, 'Enter a valid street address').max(200),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  zip: pin,
  country: z.literal('India').optional(),
  isDefault: z.boolean().optional(),
});

module.exports = { z, objectId, idParam, pageQuery, password, email, phone, pin, boolString, address };
