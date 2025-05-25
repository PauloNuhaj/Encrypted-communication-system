const Message = require('../models/Message');
const User = require('../models/User');
const CryptoService = require('../services/cryptoService');
const logger = require('../utils/logger');

exports.sendMessage = async (req, res, next) => {
  try {
    const { recipientId, content, ttl } = req.body;
    const senderId = req.user.id;

    if (!content || !recipientId) {
      return res.status(400).json({ error: 'Recipient and content are required' });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ error: 'Recipient not found' });
    }

    // Gjenero çelësin AES dhe enkripto mesazhin
    const aesKey = CryptoService.generateAesKey();
    const encryptedContent = JSON.stringify(CryptoService.encryptMessage(content, aesKey));
    const encryptedAesKey = CryptoService.encryptAesKeyWithPublicKey(aesKey, recipient.publicKey);

    const message = new Message({
      sender: senderId,
      recipient: recipientId,
      encryptedContent,
      encryptedAesKey,
      expiresAt: ttl ? new Date(Date.now() + ttl * 1000) : null
    });

    await message.save();
    logger.info(`Message sent: ${message._id} from ${senderId} to ${recipientId}`);

    res.status(201).json({
      message: 'Message sent successfully',
      messageId: message._id,
      sender: senderId,
      recipient: recipientId,
      timestamp: message.createdAt,
      content // dërgojmë plaintext-in që të shfaqet menjëherë në UI
    });
  } catch (err) {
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

    // Kthejmë mesazhet pa dekriptim për këtë version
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
        const privateKey = user.privateKey; // ose dekripto nëse është enkriptuar me fjalëkalim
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