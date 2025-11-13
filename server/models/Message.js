const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  encryptedContent: { type: String },
  encryptedAesKeyForRecipient: { type: String },  
  encryptedAesKeyForSender: { type: String },     
  fileId: { type: mongoose.Schema.Types.ObjectId, ref: 'File' },
  filename: { type: String },
  type: { type: String, enum: ['text', 'file'], default: 'text' },
  expiresAt: { type: Date },
  read: { type: Boolean, default: false }
}, { timestamps: true });

MessageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86400 });

module.exports = mongoose.model('Message', MessageSchema);