const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');
const User = require('../models/User');
const CryptoService = require('../services/cryptoService');
const sendEmail = require('../utils/sendEmail');

// REGISTER
const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Kontrollo nese ekziston user-i
    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      return res.status(400).json({ error: 'Username or email already exists' });
    }

    // MFA Secret
    const secret = speakeasy.generateSecret({ length: 20 });

    // Krijo User-in (pre-save hook do krijoje edhe celesat RSA)
    const user = new User({
      username,
      email,
      password,
      mfaSecret: secret.hex
    });
    await user.save();

    // Gjenero token JWT
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Përgjigja
    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
};

// LOGIN
const login = async (req, res) => {
  try {
    const { email, password, mfaToken } = req.body;

    const user = await User.findOne({ email }).select('+privateKey');
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

    if (user.mfa?.enabled) {
      if (!mfaToken) {
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        user.mfa.tempCode = code;
        user.mfa.tempExpires = Date.now() + 5 * 60 * 1000;
        await user.save();
        await sendEmail(user.email, 'Your MFA Code', `Your MFA code is: ${code}`);
        return res.status(403).json({
          error: 'MFA code sent to your email',
          mfaRequired: true
        });
      }

      const isExpired = Date.now() > user.mfa.tempExpires;
      if (isExpired || user.mfa.tempCode !== mfaToken) {
        return res.status(403).json({ error: 'Invalid or expired MFA code' });
      }
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
        role: user.role,
        privateKey: user.privateKey // Dërgohet plaintext, frontend e konverton dhe enkripton
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
};

// GET CURRENT USER (përfshin privateKey për rifreskime në frontend)
const getCurrentUser = async (req, res) => {
  try {
    console.log('✅ req.user:', req.user);
    const user = await User.findById(req.user.id).select('+privateKey -password');
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      privateKey: user.privateKey
    });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = {
  register,
  login,
  getCurrentUser
};