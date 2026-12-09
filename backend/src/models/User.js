const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { AUTH } = require('../config/constants');

const addressSchema = new mongoose.Schema({
  label: { type: String, trim: true, default: 'Home', maxlength: 30 },
  fullName: { type: String, trim: true, maxlength: 80 },
  phone: { type: String, trim: true, maxlength: 20 },
  street: { type: String, required: true, trim: true, maxlength: 200 },
  city: { type: String, required: true, trim: true, maxlength: 60 },
  state: { type: String, required: true, trim: true, maxlength: 60 },
  zip: { type: String, required: true, match: [/^\d{6}$/, 'PIN code must be 6 digits'] },
  country: { type: String, default: 'India' },
  isDefault: { type: Boolean, default: false },
}, { timestamps: true });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ['user', 'staff', 'admin'], default: 'user', index: true },
  phone: { type: String, trim: true },
  avatar: String,
  addresses: { type: [addressSchema], validate: [(a) => a.length <= 10, 'At most 10 saved addresses'] },
  preferences: {
    vegan: { type: Boolean, default: false },
    glutenFree: { type: Boolean, default: false },
  },
  isActive: { type: Boolean, default: true },

  // Security bookkeeping
  failedLoginAttempts: { type: Number, default: 0, select: false },
  lockUntil: { type: Date, select: false },
  lastLoginAt: Date,
  passwordChangedAt: Date,
  passwordResetToken: { type: String, select: false },
  passwordResetExpires: { type: Date, select: false },
}, {
  timestamps: true,
  toJSON: {
    transform: (_, ret) => {
      delete ret.password; delete ret.passwordResetToken; delete ret.passwordResetExpires;
      delete ret.failedLoginAttempts; delete ret.lockUntil; delete ret.__v;
      return ret;
    },
  },
});

// Hash the password whenever it changes, so plain text never reaches the database.
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) this.passwordChangedAt = new Date();
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.isLocked = function isLocked() {
  return Boolean(this.lockUntil && this.lockUntil > Date.now());
};

userSchema.methods.registerFailedLogin = async function registerFailedLogin() {
  this.failedLoginAttempts = (this.failedLoginAttempts || 0) + 1;
  if (this.failedLoginAttempts >= AUTH.MAX_FAILED_LOGINS) {
    this.lockUntil = new Date(Date.now() + AUTH.LOCK_MINUTES * 60 * 1000);
    this.failedLoginAttempts = 0;
  }
  await this.save({ validateBeforeSave: false });
};

userSchema.methods.defaultAddress = function defaultAddress() {
  return this.addresses.find((a) => a.isDefault) || this.addresses[0] || null;
};

module.exports = mongoose.model('User', userSchema);
