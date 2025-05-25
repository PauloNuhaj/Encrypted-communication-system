import crypto from 'crypto-browserify';

export const decryptPrivateKey = (encryptedPrivateKey, password) => {
  try {
    // Derivojmë çelësin nga password (të njëjtën metodë përdor edhe backend)
    const key = crypto.pbkdf2Sync(password, 'salt', 100000, 32, 'sha256');
    const iv = Buffer.from(encryptedPrivateKey.iv, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(Buffer.from(encryptedPrivateKey.tag, 'hex'));
    let decrypted = decipher.update(encryptedPrivateKey.content, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('Decryption failed:', err);
    return null;
  }
};