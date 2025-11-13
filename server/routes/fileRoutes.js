const express = require('express');
const router = express.Router();
const { uploadFile, getUserFiles, downloadFile, deleteFile, getFileMetadata } = require('../controllers/fileController');
const upload = require('../middleware/upload');
const auth = require('../middleware/auth');

router.post('/upload', auth, upload.single('file'), uploadFile);
router.get('/my-files', auth, getUserFiles);
router.get('/download/:id', auth, downloadFile);
router.get('/metadata/:id', auth, getFileMetadata);
router.delete('/delete/:id', auth, deleteFile);

module.exports = router;