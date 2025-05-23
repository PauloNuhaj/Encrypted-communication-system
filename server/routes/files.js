const express = require('express');
const router = express.Router();
const fileController = require('../controllers/fileController');
const auth = require('../middleware/auth');
const upload = require('../utils/upload');

// @route   POST api/files/upload
// @desc    Upload a file
// @access  Private
router.post('/upload', auth, upload.single('file'), fileController.uploadFile);

// @route   GET api/files/:id
// @desc    Download a file
// @access  Private
router.get('/:id', auth, fileController.downloadFile);

// @route   GET api/files
// @desc    Get all files for current user
// @access  Private
router.get('/', auth, fileController.getFiles);

// @route   DELETE api/files/:id
// @desc    Delete a file
// @access  Private
router.delete('/:id', auth, fileController.deleteFile);

module.exports = router;