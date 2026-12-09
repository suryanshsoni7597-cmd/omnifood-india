const mongoose = require('mongoose');

// Uploaded images are kept in MongoDB rather than on local disk, because most hosts
// (Render, Railway, Heroku) wipe the disk on every restart or redeploy.
// Images are capped at 2 MB, well under MongoDB's 16 MB document limit.
const mediaFileSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MediaFile', mediaFileSchema);
