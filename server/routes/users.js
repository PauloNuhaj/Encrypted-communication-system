const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');

router.get('/me', auth, userController.getCurrentUser);
router.get('/', auth, userController.getUsers);
router.get('/:id', auth, userController.getUser);

module.exports = router;