const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { z } = require('zod');

// Every setting the API reads, checked once at start-up so a bad config fails fast and loudly.
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  // Leave empty to run a built-in database inside the server (demo data, resets on restart).
  MONGODB_URI: z.string().trim().default(''),

  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().positive().default(7),

  // Public address of the site, used in email links and CORS. Comma-separate extra origins.
  // On Render this falls back to the address Render assigns the service.
  FRONTEND_URL: z.string().default(process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173'),
  // 'lax' when the site and API share one address (the default deployment).
  // 'none' only if the frontend is hosted on a different domain from the API.
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  // Fill an empty database with demo data on start-up (handy for a first deploy).
  SEED_IF_EMPTY: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
  // Where the built React app lives, relative to src/. Served automatically when present.
  CLIENT_DIST: z.string().optional(),

  // Without Razorpay keys, checkout uses a simulated payment. Set false to allow cash on delivery only.
  ALLOW_DEMO_PAYMENTS: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().default('Omnifood India <support@omnifoodindia.in>'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
  // eslint-disable-next-line no-console
  console.error(`Invalid environment configuration:\n${issues}`);
  process.exit(1);
}

const env = parsed.data;
env.isProd = env.NODE_ENV === 'production';
env.isTest = env.NODE_ENV === 'test';
env.embeddedDB = !env.MONGODB_URI;
env.SITE_URL = env.FRONTEND_URL.split(',')[0].trim().replace(/\/$/, '');
env.razorpayEnabled = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
env.emailEnabled = Boolean(env.SMTP_HOST && env.SMTP_USER);

module.exports = env;
