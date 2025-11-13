const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const auth = require('../middleware/auth');
const Message = require('../models/Message');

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

router.post('/mark-read/:userId', auth, async (req, res) => {
    try {
      const userId = req.user.id;
      const fromUserId = req.params.userId;
  
      await Message.updateMany(
        { sender: fromUserId, recipient: userId, read: false },
        { $set: { read: true } }
      );
  
      res.json({ message: 'Messages marked as read' });
    } catch (err) {
      console.error('❌ Error marking messages as read:', err);
      res.status(500).json({ error: 'Failed to mark messages as read' });
    }
  });

module.exports = router;