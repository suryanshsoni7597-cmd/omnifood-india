const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

const makeDefault = (user, address) => {
  user.addresses.forEach((a) => { a.isDefault = String(a._id) === String(address._id); });
};

exports.list = asyncHandler(async (req, res) => success(res, { addresses: req.user.addresses }));

exports.create = asyncHandler(async (req, res) => {
  if (req.user.addresses.length >= 10) throw ApiError.badRequest('You can save up to 10 addresses');
  req.user.addresses.push(req.body);
  const added = req.user.addresses[req.user.addresses.length - 1];
  if (req.body.isDefault || req.user.addresses.length === 1) makeDefault(req.user, added);
  await req.user.save();
  success(res, { address: added, addresses: req.user.addresses }, 'Address saved', 201);
});

exports.update = asyncHandler(async (req, res) => {
  const address = req.user.addresses.id(req.params.id);
  if (!address) throw ApiError.notFound('Address not found');
  Object.assign(address, req.body);
  if (req.body.isDefault) makeDefault(req.user, address);
  await req.user.save();
  success(res, { address, addresses: req.user.addresses }, 'Address updated');
});

exports.remove = asyncHandler(async (req, res) => {
  const address = req.user.addresses.id(req.params.id);
  if (!address) throw ApiError.notFound('Address not found');
  const wasDefault = address.isDefault;
  address.deleteOne();
  if (wasDefault && req.user.addresses[0]) req.user.addresses[0].isDefault = true;
  await req.user.save();
  success(res, { addresses: req.user.addresses }, 'Address removed');
});
