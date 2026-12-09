const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
  name: { type: String, required: true, maxlength: 80 },
  email: { type: String, required: true, lowercase: true },
  subject: { type: String, maxlength: 150 },
  message: { type: String, required: true, maxlength: 3000 },
  status: { type: String, enum: ['new', 'read', 'resolved'], default: 'new' },
}, { timestamps: true });

module.exports = mongoose.model('Contact', contactSchema);
