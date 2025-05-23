const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const User = require('../models/User');
const CryptoService = require('./cryptoService');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

module.exports = {
  register: async (userData) => {
    const { email, password } = userData;
    
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new Error('User already exists');
    }

    const { publicKey, privateKey } = CryptoService.generateKeyPair();
    const mfaSecret = speakeasy.generateSecret().base32;

    const user = new User({
      ...userData,
      password,
      publicKey,
      privateKey: CryptoService.encryptPrivateKey(privateKey, password),
      mfaSecret
    });

    await user.save();
    return user;
  },

  login: async (email, password, mfaToken) => {
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      throw new Error('Invalid credentials');
    }

    if (user.mfaSecret) {
      const verified = speakeasy.totp.verify({
        secret: user.mfaSecret,
        encoding: 'base32',
        token: mfaToken,
        window: 1
      });
      if (!verified) {
        throw new Error('Invalid MFA code');
      }
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return {
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        publicKey: user.publicKey
      }
    };
  },

  getCurrentUser: async (userId) => {
    return await User.findById(userId)
      .select('-password -privateKey -mfaSecret');
  }
};