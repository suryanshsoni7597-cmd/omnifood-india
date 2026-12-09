const { Contact } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const email = require('../services/email.service');

exports.create = asyncHandler(async (req, res) => {
  const contact = await Contact.create(req.body);
  email.contactAck(contact.name, contact.email).catch(() => {});
  success(res, { id: contact._id }, "Message sent. We'll get back to you within 24 hours.", 201);
});
