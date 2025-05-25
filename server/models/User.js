const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  publicKey: { type: String },
  privateKey: { type: String, select: false },
  mfaSecret: { type: String },
  mfa: {
    enabled: { type: Boolean, default: true }, // ose false, nëse s'do aktivizuar automatikisht
    tempCode: String,
    tempExpires: Date
  },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  lastLogin: { type: Date },
  activeSessions: { type: [String], default: [] }
}, { timestamps: true });

// Hash password before saving
UserSchema.pre('save', async function(next) {
  console.log('Pre-save hook triggered for user:', this.username);
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    
    // Generate RSA key pair if new user
    if (this.isNew) {
      console.log('Generating keys for new user:', this.username);
      const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
        modulusLength: 4096,
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
      });
      this.publicKey = publicKey;
      this.privateKey = privateKey;
      
      // Generate MFA secret
      this.mfaSecret = crypto.randomBytes(32).toString('hex');
    }
    
    next();
  } catch (err) {
    next(err);
  }
});

// Method to compare passwords
UserSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);