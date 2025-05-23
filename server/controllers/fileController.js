const fs = require('fs');
const path = require('path');
const File = require('../models/File');
const User = require('../models/User');
const CryptoService = require('../services/cryptoService');
const logger = require('../utils/logger');

const UPLOADS_DIR = process.env.UPLOADS_DIR || 'uploads';

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

exports.uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { recipientId, ttl } = req.body;
    const senderId = req.user.id;

    // Get recipient's public key
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Recipient not found' });
    }

    // Generate AES key and encrypt file
    const aesKey = CryptoService.generateAesKey();
    const fileData = fs.readFileSync(req.file.path);
    const encryptedData = CryptoService.encryptMessage(fileData.toString('base64'), aesKey);

    // Save encrypted file
    const encryptedFileName = `${crypto.randomBytes(16).toString('hex')}.enc`;
    const encryptedFilePath = path.join(UPLOADS_DIR, encryptedFileName);
    fs.writeFileSync(encryptedFilePath, JSON.stringify(encryptedData));

    // Encrypt AES key with recipient's public key
    const encryptedAesKey = CryptoService.encryptAesKeyWithPublicKey(aesKey, recipient.publicKey);

    // Create file record
    const file = new File({
      sender: senderId,
      recipient: recipientId,
      originalName: req.file.originalname,
      encryptedName: encryptedFileName,
      encryptedAesKey,
      mimeType: req.file.mimetype,
      size: req.file.size,
      expiresAt: ttl ? new Date(Date.now() + ttl * 1000) : null
    });

    await file.save();
    fs.unlinkSync(req.file.path); // Delete original file

    logger.info(`File uploaded: ${file._id} by user ${senderId}`);
    res.status(201).json({
      message: 'File uploaded successfully',
      fileId: file._id
    });
  } catch (err) {
    next(err);
  }
};

exports.downloadFile = async (req, res, next) => {
  try {
    const fileId = req.params.id;
    const userId = req.user.id;

    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    if (file.recipient.toString() !== userId.toString() && file.sender.toString() !== userId.toString()) {
      return res.status(403).json({ error: 'Unauthorized access' });
    }

    // Get user's private key
    const user = await User.findById(userId);
    const privateKey = CryptoService.decryptPrivateKey(user.privateKey, req.body.password);
    if (!privateKey) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    // Decrypt AES key
    const aesKey = CryptoService.decryptAesKeyWithPrivateKey(file.encryptedAesKey, privateKey);

    // Read and decrypt file
    const encryptedFilePath = path.join(UPLOADS_DIR, file.encryptedName);
    const encryptedData = JSON.parse(fs.readFileSync(encryptedFilePath, 'utf8'));
    const decryptedBase64 = CryptoService.decryptMessage(encryptedData, aesKey);
    const decryptedBuffer = Buffer.from(decryptedBase64, 'base64');

    // Update file status if downloaded by recipient
    if (file.recipient.toString() === userId.toString()) {
      file.downloaded = true;
      await file.save();
    }

    logger.info(`File downloaded: ${file._id} by user ${userId}`);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.originalName}"`);
    res.send(decryptedBuffer);
  } catch (err) {
    next(err);
  }
};

exports.getFiles = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    const files = await File.find({
      $or: [
        { sender: userId },
        { recipient: userId }
      ]
    }).populate('sender recipient', 'username email');

    res.json(files);
  } catch (err) {
    next(err);
  }
};

exports.deleteFile = async (req, res, next) => {
  try {
    const fileId = req.params.id;
    const userId = req.user.id;

    const file = await File.findOne({
      _id: fileId,
      $or: [
        { sender: userId },
        { recipient: userId }
      ]
    });

    if (!file) {
      return res.status(404).json({ error: 'File not found or unauthorized' });
    }

    // Delete encrypted file from disk
    const filePath = path.join(UPLOADS_DIR, file.encryptedName);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await File.deleteOne({ _id: fileId });
    logger.info(`File deleted: ${file._id} by user ${userId}`);
    res.json({ message: 'File deleted successfully' });
  } catch (err) {
    next(err);
  }
};