const Message = require('../models/Message');
const User = require('../models/User');
const CryptoService = require('../services/cryptoService');
const logger = require('../utils/logger');

exports.sendMessage = async (req, res, next) => {
  try {
    console.log("💬 Backend pranon:", req.body);
    const { recipientId, encryptedContent, encryptedAesKeyForRecipient, encryptedAesKeyForSender, ttl, type, fileId, filename } = req.body;
    const senderId = req.user.id;

    if (!recipientId) return res.status(400).json({ error: 'Missing recipientId' });
    if (type === 'text' && (!encryptedContent || !encryptedAesKeyForRecipient || !encryptedAesKeyForSender)) {
      return res.status(400).json({ error: 'Missing encryptedContent or AES keys' });
    }

    const messageData = {
      sender: senderId,
      recipient: recipientId,
      type: type || 'text',
      encryptedContent,
      encryptedAesKeyForRecipient,
      encryptedAesKeyForSender,
      expiresAt: ttl ? new Date(Date.now() + ttl * 1000) : null,
      read: false
    };

    if (type === 'file') {
      if (!fileId || !filename || !encryptedAesKeyForRecipient || !encryptedAesKeyForSender) {
        return res.status(400).json({ error: 'Missing file data or AES keys for file' });
      }
      messageData.fileId = fileId;
      messageData.filename = filename;
    }
    console.log("💾 Po ruhet në MongoDB:", messageData);

    const message = new Message(messageData);
    await message.save();
    console.log("✅ Mesazh i ruajtur:", message);

    res.status(201).json({
      message: 'Message sent successfully',
      messageId: message._id,
      sender: senderId,
      recipient: recipientId,
      timestamp: message.createdAt
    });
  } catch (err) {
    console.error('❌ sendMessage error:', err);
    next(err);
  }
};
exports.getConversation = async (req, res, next) => {
  const userId = req.user.id;
  const otherUserId = req.params.userId;

  try {
    const messages = await Message.find({
      $or: [
        { sender: userId, recipient: otherUserId },
        { sender: otherUserId, recipient: userId }
      ]
    }).sort({ createdAt: 1 });

    res.json(messages);
  } catch (err) {
    console.error('Get conversation error:', err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
};

exports.getMessages = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const messages = await Message.find({
      $or: [
        { sender: userId },
        { recipient: userId }
      ]
    }).sort({ createdAt: -1 });

    res.json(messages);
  } catch (err) {
    next(err);
  }
};

exports.getMessage = async (req, res, next) => {
  try {
    const messageId = req.params.id;
    const userId = req.user.id;

    const message = await Message.findOne({
      _id: messageId,
      $or: [
        { sender: userId },
        { recipient: userId }
      ]
    });

    if (!message) {
      return res.status(404).json({ error: 'Message not found or unauthorized' });
    }

    res.json(message);
  } catch (err) {
    next(err);
  }
};

exports.deleteMessage = async (req, res, next) => {
  try {
    const messageId = req.params.id;
    const userId = req.user.id;

    const message = await Message.findOne({
      _id: messageId,
      $or: [
        { sender: userId },
        { recipient: userId }
      ]
    });

    if (!message) {
      return res.status(404).json({ error: 'Message not found or unauthorized' });
    }

    await Message.deleteOne({ _id: messageId });
    logger.info(`Message deleted: ${messageId} by user ${userId}`);

    res.json({ message: 'Message deleted successfully' });
  } catch (err) {
    next(err);
  }
};

exports.getMessagesWithDecryption = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);

    const messages = await Message.find({
      $or: [
        { sender: userId },
        { recipient: userId }
      ]
    }).sort({ createdAt: -1 });

    const decrypted = messages.map(msg => {
      if (msg.recipient.toString() !== userId.toString()) return msg;

      try {
        const privateKey = user.privateKey;
        const aesKey = CryptoService.decryptAesKeyWithPrivateKey(msg.encryptedAesKey, privateKey);
        const decryptedContent = CryptoService.decryptMessage(JSON.parse(msg.encryptedContent), aesKey);

        return {
          ...msg.toObject(),
          content: decryptedContent,
          isDecrypted: true
        };
      } catch (err) {
        return {
          ...msg.toObject(),
          content: 'Decryption failed',
          isDecrypted: false
        };
      }
    });

    res.json(decrypted);
  } catch (err) {
    next(err);
  }
};

exports.markMessagesAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const peerId = req.params.peerId;

    await Message.updateMany(
      { sender: peerId, recipient: userId, read: false },
      { $set: { read: true } }
    );

    res.json({ message: 'Messages marked as read' });
  } catch (err) {
    console.error('Error marking messages as read:', err);
    res.status(500).json({ error: 'Failed to mark messages as read' });
  }
};