// controllers/dashboardController.js
const User = require('../models/User');
const Message = require('../models/Message');
const File = require('../models/File'); // nëse ekziston

exports.getStats = async (req, res) => {
  try {
    const userId = req.user.id;

    const messageCount = await Message.countDocuments({
      recipient: userId,
      read: false
    });

    const fileCount = await File.countDocuments({ uploader: userId });
    const userCount = await User.countDocuments();

    res.json({ messageCount, fileCount, userCount });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
};