const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const auth = require('../middleware/auth');

// @route   POST api/messages
// @desc    Send a message
// @access  Private
router.post('/', auth, messageController.sendMessage);

// @route   GET api/messages
// @desc    Get all messages for current user
// @access  Private
router.get('/', auth, messageController.getMessages);

// @route   GET api/messages/:id
// @desc    Get a specific message
// @access  Private
router.get('/:id', auth, messageController.getMessage);

// @route   DELETE api/messages/:id
// @desc    Delete a message
// @access  Private
router.delete('/:id', auth, messageController.deleteMessage);

module.exports = router;