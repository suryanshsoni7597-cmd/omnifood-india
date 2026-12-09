const nodemailer = require('nodemailer');
const env = require('../config/env');
const logger = require('../utils/logger');

const transporter = env.emailEnabled
  ? nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT || 587, auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } })
  : null;

const escape = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const layout = (title, body, cta) => `
  <div style="font-family:Poppins,Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px;border:1px solid #e2e8f0;border-radius:16px;color:#0f172a">
    <h2 style="color:#16a34a;margin:0 0 16px">${escape(title)}</h2>
    ${body}
    ${cta ? `<p style="margin-top:24px"><a href="${cta.href}" style="background:#22c55e;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600">${escape(cta.label)}</a></p>` : ''}
    <p style="margin-top:32px;font-size:12px;color:#64748b">Omnifood India, Jaipur</p>
  </div>`;

// Sends mail when SMTP is configured; otherwise logs it, so the app works without an email account.
const send = async ({ to, subject, html }) => {
  if (!transporter) {
    logger.info(`[email skipped, SMTP not configured] to=${to} subject="${subject}"`);
    return;
  }
  try {
    await transporter.sendMail({ from: env.EMAIL_FROM, to, subject, html });
  } catch (err) {
    logger.error(`Email to ${to} failed: ${err.message}`);
  }
};

const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

module.exports = {
  welcome: (user) => send({
    to: user.email, subject: 'Welcome to Omnifood India',
    html: layout(`Welcome, ${user.name}`, '<p>Your healthy meal journey starts now.</p>', { href: env.SITE_URL + '/meals', label: 'Browse meals' }),
  }),
  passwordReset: (user, url) => send({
    to: user.email, subject: 'Reset your Omnifood password',
    html: layout('Reset your password', `<p>Hi ${escape(user.name)}, use the button below within 15 minutes to choose a new password. If you did not ask for this, you can ignore this email.</p>`, { href: url, label: 'Reset password' }),
  }),
  orderConfirmed: (user, order) => send({
    to: user.email, subject: `Order ${order.orderNumber} confirmed`,
    html: layout('Order confirmed', `<p>Hi ${escape(user.name)}, your order <b>${order.orderNumber}</b> for <b>${inr(order.total)}</b> is confirmed and will reach you in about 35 minutes.</p>`, { href: `${env.SITE_URL}/orders/${order._id}`, label: 'Track order' }),
  }),
  contactAck: (name, email) => send({
    to: email, subject: 'We received your message',
    html: layout(`Thanks, ${name}`, '<p>Our team will get back to you within 24 hours.</p>'),
  }),
};
