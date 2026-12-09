const { Meal, Category, MediaFile } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const { paginate, pageMeta, escapeRegex } = require('../utils/pagination');

// Removes a stored image when a meal's picture is replaced or the meal is deleted.
const dropMedia = async (url) => {
  const id = /^\/media\/([a-f0-9]{24})$/.exec(url || '')?.[1];
  if (id) await MediaFile.deleteOne({ _id: id }).catch(() => {});
};

const SORTS = {
  price_asc: { price: 1 }, price_desc: { price: -1 }, rating_desc: { rating: -1, reviewCount: -1 },
  popular: { orderCount: -1 }, newest: { createdAt: -1 },
};

exports.list = asyncHandler(async (req, res) => {
  const q = req.validatedQuery;
  const isStaff = ['admin', 'staff'].includes(req.user?.role);
  const filter = {};
  if (!(isStaff && q.includeUnavailable)) filter.isAvailable = true;
  if (q.category) filter.category = q.category;
  if (q.vegan) filter.isVegan = true;
  if (q.glutenFree) filter.isGlutenFree = true;
  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    filter.price = { ...(q.minPrice !== undefined && { $gte: q.minPrice }), ...(q.maxPrice !== undefined && { $lte: q.maxPrice }) };
  }
  if (q.maxCalories !== undefined) filter.calories = { $lte: q.maxCalories };
  // Prefix search on name and tags, so "pan" finds "Paneer".
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ name: rx }, { tags: rx }, { description: rx }];
  }

  const page = paginate(q, { defaultLimit: 12, maxLimit: 60 });
  const [meals, total] = await Promise.all([
    Meal.find(filter).populate('category', 'name slug').sort(SORTS[q.sort] || { createdAt: -1 }).skip(page.skip).limit(page.limit).lean(),
    Meal.countDocuments(filter),
  ]);
  const meta = pageMeta(page, total);
  // Flat page fields kept for the existing frontend.
  success(res, { meals, total, page: meta.page, pages: meta.pages }, 'Success', 200, meta);
});

exports.get = asyncHandler(async (req, res) => {
  const meal = await Meal.findById(req.params.id).populate('category', 'name slug');
  if (!meal) throw ApiError.notFound('Meal not found');
  const related = await Meal.find({
    _id: { $ne: meal._id }, isAvailable: true,
    $or: [{ category: meal.category?._id }, { tags: { $in: meal.tags } }],
  }).sort({ rating: -1 }).limit(4).select('name price image tags rating reviewCount calories isVegan isGlutenFree').lean();
  success(res, { meal, related });
});

exports.create = asyncHandler(async (req, res) => {
  const meal = await Meal.create(req.body);
  success(res, { meal }, 'Meal created', 201);
});

exports.update = asyncHandler(async (req, res) => {
  const meal = await Meal.findById(req.params.id);
  if (!meal) throw ApiError.notFound('Meal not found');
  Object.assign(meal, req.body);
  await meal.save();
  success(res, { meal }, 'Meal updated');
});

// Meals that appear in past orders are hidden rather than deleted, so order history stays intact.
exports.remove = asyncHandler(async (req, res) => {
  const meal = await Meal.findById(req.params.id);
  if (!meal) throw ApiError.notFound('Meal not found');
  if (meal.orderCount > 0) {
    meal.isAvailable = false;
    await meal.save();
    return success(res, { meal }, 'Meal has order history, so it was hidden from the menu instead of deleted');
  }
  await meal.deleteOne();
  await dropMedia(meal.image);
  success(res, null, 'Meal deleted');
});

exports.uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('Choose an image to upload');
  const meal = await Meal.findById(req.params.id);
  if (!meal) throw ApiError.notFound('Meal not found');
  const file = await MediaFile.create({ data: req.file.buffer, contentType: req.file.mimetype, size: req.file.size, uploadedBy: req.user?._id });
  const old = meal.image;
  meal.image = `/media/${file._id}`;
  await meal.save();
  await dropMedia(old);
  success(res, { meal }, 'Image uploaded');
});

exports.categories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ sortOrder: 1, name: 1 }).lean();
  const counts = await Meal.aggregate([{ $match: { isAvailable: true } }, { $group: { _id: '$category', count: { $sum: 1 } } }]);
  const byId = new Map(counts.map((c) => [String(c._id), c.count]));
  success(res, { categories: categories.map((c) => ({ ...c, mealCount: byId.get(String(c._id)) || 0 })) });
});

// Serves an uploaded image. Image IDs never change content, so browsers may cache them for good.
exports.media = asyncHandler(async (req, res) => {
  if (!/^[a-f0-9]{24}$/.test(req.params.id)) throw ApiError.notFound('Image not found');
  const file = await MediaFile.findById(req.params.id).lean();
  if (!file) throw ApiError.notFound('Image not found');
  res.set({ 'Content-Type': file.contentType, 'Content-Length': file.size, 'Cache-Control': 'public, max-age=31536000, immutable' });
  res.end(file.data.buffer ? Buffer.from(file.data.buffer) : file.data);
});
