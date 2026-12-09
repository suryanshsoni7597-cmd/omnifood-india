const multer = require('multer');
const { UPLOAD } = require('../config/constants');
const ApiError = require('../utils/ApiError');

// Files are held in memory and then saved to MongoDB (see models/MediaFile.js),
// so uploads survive restarts on hosts with temporary disks.
const mealImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: UPLOAD.MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (UPLOAD.IMAGE_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(ApiError.badRequest('Only JPG, PNG or WebP images are allowed'));
  },
}).single('image');

module.exports = { mealImageUpload };
