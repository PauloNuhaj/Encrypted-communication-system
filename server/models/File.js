const mongoose = require('mongoose');

const FileSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  originalName: { type: String, required: true },
  encryptedName: { type: String, required: true },
  encryptedAesKey: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  expiresAt: { type: Date },
  downloaded: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('File', FileSchema);