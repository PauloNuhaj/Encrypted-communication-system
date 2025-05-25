const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const auth = require('../middleware/auth');

// Dërgim mesazhi
router.post('/', auth, messageController.sendMessage);

// Mesazhe mes dy përdoruesve
router.get('/with/:userId', auth, messageController.getConversation);

// Merr të gjitha mesazhet e userit
router.get('/', auth, messageController.getMessages);

// Merr të gjitha mesazhet me dekriptim (duke përdorur fjalëkalimin e përdoruesit)
router.post('/decrypted', auth, messageController.getMessagesWithDecryption);

// Merr një mesazh specifik
router.get('/:id', auth, messageController.getMessage);

// Fshi një mesazh
router.delete('/:id', auth, messageController.deleteMessage);

module.exports = router;