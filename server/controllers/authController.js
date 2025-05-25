const crypto = require('crypto'); 
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');
const CryptoService = require('../services/cryptoService');
const sendEmail = require('../utils/sendEmail');

// REGISTER
const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      return res.status(400).json({ error: 'Username or email already exists' });
    }

    const secret = speakeasy.generateSecret({ length: 20 });

    const user = new User({
      username,
      email,
      password,
      mfaSecret: secret.hex
    });

    await user.save();

    const otpauthUrl = speakeasy.otpauthURL({
      secret: secret.ascii,
      label: `${email}`,
      issuer: 'SecureCommApp',
      encoding: 'ascii'
    });

    const qrCodeDataURL = await qrcode.toDataURL(otpauthUrl);

    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      },
      mfa: {
        qrCode: qrCodeDataURL,
        manualEntry: secret.base32
      }
    });

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
};
// authController.js (vetëm funksioni i përditësuar login)

const login = async (req, res) => {
  const { email, password, mfaToken } = req.body;

  const user = await User.findOne({ email }).select('+privateKey');
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  console.log('>>> privateKey:', user.privateKey);

  const isMatch = await user.comparePassword(password);
  if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

  if (user.mfa?.enabled) {
    if (!mfaToken) {
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      user.mfa.tempCode = code;
      user.mfa.tempExpires = Date.now() + 5 * 60 * 1000;
      await user.save();

      await sendEmail(user.email, 'Your MFA Code', `Your MFA code is: ${code}`);
      return res.status(403).json({ error: 'MFA code sent to your email' });
    }

    const isExpired = Date.now() > user.mfa.tempExpires;
    if (isExpired || user.mfa.tempCode !== mfaToken) {
      return res.status(403).json({ error: 'Invalid or expired MFA code' });
    }
  }

  // Enkripto private key me fjalëkalimin që përdoruesi dha në login
  const key = crypto.createHash('sha256').update(password).digest(); // 32-byte key
  const encryptedKeyObject = CryptoService.encryptMessage(user.privateKey, key);
  const encryptedPrivateKey = JSON.stringify(encryptedKeyObject); // serializo për ta ruajtur si string

  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

  res.json({
    token,
    user: {
      id: user._id,
      email: user.email
    },
    encryptedPrivateKey
  });
};

// GET CURRENT USER
const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// EXPORT FUNCTIONS
module.exports = {
  register,
  login,
  getCurrentUser
};