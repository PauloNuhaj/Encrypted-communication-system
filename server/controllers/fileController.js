// controllers/fileController.js

const File = require('../models/File');

const uploadFile = async (req, res) => {
  const { encryptedKey, iv, receiver } = req.body;

  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });


  console.log('Received file:', req.file);
  console.log('Received body:', req.body);

  const newFile = new File({
    filename: req.file.filename,
    originalname: req.file.originalname,
    path: req.file.path,
    uploader: req.user.id,
    receiver,
    encryptedKey,
    iv,
    uploadedAt: new Date()
  });

  await newFile.save();
  res.status(201).json({ message: 'File uploaded successfully', fileId: newFile._id });
};

const getUserFiles = async (req, res) => {
  // Merr skedarët e ngarkuar nga përdoruesi ku receiver është bosh (ose përdoruesi vete)
  const files = await File.find({ uploader: req.user.id, receiver: { $exists: false } });
  res.json(files);
};

const path = require('path');
const fs = require('fs');

const downloadFile = async (req, res) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) return res.status(404).json({ error: 'File not found' });

    const filePath = path.join(__dirname, '..', file.path);

    // Kontrollo nëse skedari ekziston në disk
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found on disk' });
    }

    // Vendos header për emrin origjinal të skedarit për shkarkim
    res.setHeader('Content-Disposition', `attachment; filename="${file.originalname}"`);
    res.setHeader('Content-Type', 'application/octet-stream');

    // Dërgo skedarin stream në përgjigje
    res.sendFile(filePath);
  } catch (err) {
    console.error('❌ Error in downloadFile:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteFile = async (req, res) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) return res.status(404).json({ error: 'File not found' });

    if (file.uploader.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to delete this file' });
    }

    if (!file.path) {
      console.warn('File path is missing for file id:', file._id);
      // Mund të vazhdosh me fshirjen nga DB edhe pse skedari nuk ekziston në disk
      await file.deleteOne();
      return res.json({ message: 'File deleted from database but file path was missing' });
    }

    const filePath = path.join(__dirname, '..', file.path);

    fs.unlink(filePath, (err) => {
      if (err) {
        console.error('Failed to delete file from disk:', err);
        // Mund të vazhdosh me fshirjen nga DB edhe nëse nuk fshihet nga disku
      }
    });

    await file.deleteOne();

    res.json({ message: 'File deleted successfully' });
  } catch (err) {
    console.error('Error deleting file:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getFileMetadata = async (req, res) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) return res.status(404).json({ error: 'File not found' });

    res.json({
      encryptedKey: file.encryptedKey,
      iv: file.iv,
      originalname: file.originalname,
      filePath: file.path
    });
  } catch (err) {
    console.error('Error getting file metadata:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
module.exports = { uploadFile, getUserFiles, downloadFile, deleteFile, getFileMetadata };