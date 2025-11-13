const User = require('../models/User');

exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -privateKey -mfaSecret');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    let pub = user.publicKey;
    if (typeof pub === 'string' && pub.trim().startsWith('{')) {
      try { pub = JSON.parse(pub); } catch { }
    }
    res.json({
      _id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      publicKey: pub
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .select('-password -privateKey -mfaSecret');
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select('-password -privateKey -mfaSecret');
    // Konverto publicKey për secilin user në objekt JWK (nëse është string JWK)
    const out = users.map(u => {
      let pub = u.publicKey;
      // Nëse është string që fillon me '{', ktheje në objekt
      if (typeof pub === 'string' && pub.trim().startsWith('{')) {
        try { pub = JSON.parse(pub); } catch { /* leave as-is */ }
      }
      return {
        _id: u._id,
        username: u.username,
        email: u.email,
        role: u.role,
        publicKey: pub
      }
    });
    res.json(out);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};