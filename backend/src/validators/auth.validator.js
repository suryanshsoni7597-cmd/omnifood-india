const { z, password, email, phone } = require('./common');

module.exports = {
  register: { body: z.object({ name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80), email, password }) },
  login: { body: z.object({ email, password: z.string().min(1, 'Password is required') }) },
  forgot: { body: z.object({ email }) },
  reset: {
    params: z.object({ token: z.string().regex(/^[a-f\d]{64}$/i, 'Invalid reset link') }),
    body: z.object({ password }),
  },
  changePassword: { body: z.object({ currentPassword: z.string().min(1), newPassword: password }) },
  updateProfile: {
    body: z.object({
      name: z.string().trim().min(2).max(80).optional(),
      phone: phone.optional().or(z.literal('')),
      preferences: z.object({ vegan: z.boolean().optional(), glutenFree: z.boolean().optional() }).optional(),
    }).strict(),
  },
};
