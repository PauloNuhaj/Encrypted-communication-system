export async function decryptPrivateKey(encrypted, password) {
  try {
    // ✅ Kontroll fillestar për fushat
    if (
      !encrypted ||
      typeof encrypted.iv !== 'string' ||
      typeof encrypted.content !== 'string' ||
      typeof encrypted.tag !== 'string'
    ) {
      alert('❌ Encrypted key is missing fields. Try re-logging or check backend.');
      console.error('❌ Parsed key is invalid:', encrypted);
      return null;
    }

    // 1. Derivo një çelës AES nga password-i me PBKDF2
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      enc.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );

    const aesKey = await window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: enc.encode('salt'), // e njëjta salt si në enkriptim
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );

    // 2. Konverto fushat e enkriptuara në buffer
    const iv = hexToBytes(encrypted.iv);
    const tag = hexToBytes(encrypted.tag);
    const data = hexToBytes(encrypted.content);

    // 3. Kombino `data` dhe `tag`
    const encryptedDataWithTag = new Uint8Array(data.length + tag.length);
    encryptedDataWithTag.set(data);
    encryptedDataWithTag.set(tag, data.length);

    // 4. Dekripto
    const decrypted = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      aesKey,
      encryptedDataWithTag
    );

    return new TextDecoder().decode(decrypted);
  } catch (err) {
    console.error('❌ WebCrypto decryption failed:', err);
    return null;
  }
}

// 🔐 Konverton hex string në byte array
function hexToBytes(hex) {
  if (!hex || typeof hex !== 'string' || hex.length % 2 !== 0) {
    throw new Error('Invalid hex string');
  }

  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return bytes;
}