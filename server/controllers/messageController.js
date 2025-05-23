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

    // Generate AES key and encrypt message
    const aesKey = CryptoService.generateAesKey();
    const encryptedContent = CryptoService.encryptMessage(content, aesKey);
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
      messageId: message._id
    });
  } catch (err) {
    next(err);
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
    }).populate('sender recipient', 'username email')
      .sort('-createdAt');

    // Decrypt messages where current user is recipient
    const decryptedMessages = await Promise.all(
      messages.map(async (msg) => {
        try {
          if (msg.recipient._id.toString() === userId.toString()) {
            const user = await User.findById(userId);
            const privateKey = CryptoService.decryptPrivateKey(
              user.privateKey,
              req.body.password
            );
            
            if (!privateKey) {
              return {
                ...msg.toObject(),
                content: 'Decryption failed - invalid password',
                isDecrypted: false
              };
            }

            const aesKey = CryptoService.decryptAesKeyWithPrivateKey(
              msg.encryptedAesKey,
              privateKey
            );
            const decryptedContent = CryptoService.decryptMessage(
              msg.encryptedContent,
              aesKey
            );

            // Mark as read
            if (!msg.read) {
              msg.read = true;
              await msg.save();
            }

            return {
              ...msg.toObject(),
              content: decryptedContent,
              isDecrypted: true
            };
          }
          
          // For sent messages, just return basic info
          return {
            ...msg.toObject(),
            content: 'Encrypted message',
            isDecrypted: false
          };
        } catch (decryptErr) {
          logger.error(`Decryption error for message ${msg._id}: ${decryptErr.message}`);
          return {
            ...msg.toObject(),
            content: 'Decryption failed',
            isDecrypted: false
          };
        }
      })
    );

    res.json(decryptedMessages);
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
    }).populate('sender recipient', 'username email');

    if (!message) {
      return res.status(404).json({ error: 'Message not found or unauthorized' });
    }

    // Decrypt if recipient
    let decryptedContent = null;
    if (message.recipient._id.toString() === userId.toString()) {
      const user = await User.findById(userId);
      const privateKey = CryptoService.decryptPrivateKey(
        user.privateKey,
        req.body.password
      );
      
      if (privateKey) {
        const aesKey = CryptoService.decryptAesKeyWithPrivateKey(
          message.encryptedAesKey,
          privateKey
        );
        decryptedContent = CryptoService.decryptMessage(
          message.encryptedContent,
          aesKey
        );
        
        // Mark as read
        if (!message.read) {
          message.read = true;
          await message.save();
        }
      }
    }

    res.json({
      ...message.toObject(),
      content: decryptedContent || 'Encrypted message',
      isDecrypted: !!decryptedContent
    });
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