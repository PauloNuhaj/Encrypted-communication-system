// client/src/utils/cryptoUtils.js

// Encrypt private key JWK blob with AES-GCM
export async function encryptPrivateKeyBlob(jwk, password) {
  const enc = new TextEncoder();
  const keyMaterial = enc.encode(password);

  if (keyMaterial.byteLength !== 16 && keyMaterial.byteLength !== 32) {
    throw new Error("Password must be 16 or 32 characters long (exact length) to be used as AES key.");
  }

  const key = await window.crypto.subtle.importKey("raw", keyMaterial, { name: "AES-GCM" }, false, ["encrypt"]);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const data = enc.encode(JSON.stringify(jwk));
  const cipherBuffer = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data);

  return {
    iv: Array.from(iv).map(b => b.toString(16).padStart(2, "0")).join(""),
    content: Array.from(new Uint8Array(cipherBuffer)).map(b => b.toString(16).padStart(2, "0")).join("")
  };
}

// Decrypt private key blob
export async function decryptPrivateKeyBlob(encrypted, password) {
  try {
    const enc = new TextEncoder();
    const keyMaterial = enc.encode(password);

    if (keyMaterial.byteLength !== 16 && keyMaterial.byteLength !== 32) {
      throw new Error("Password must be 16 or 32 characters long (exact length) to be used as AES key.");
    }

    const key = await window.crypto.subtle.importKey("raw", keyMaterial, { name: "AES-GCM" }, false, ["decrypt"]);

    const iv = new Uint8Array(encrypted.iv.match(/.{1,2}/g).map(b => parseInt(b, 16)));
    const data = new Uint8Array(encrypted.content.match(/.{1,2}/g).map(b => parseInt(b, 16)));

    const decrypted = await window.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);

    return JSON.parse(new TextDecoder().decode(decrypted));
  } catch (err) {
    console.error("❌ decryptPrivateKeyBlob failed:", err);
    return null;
  }
}

// Import RSA private key from JWK
export async function importPrivateKey(jwk) {
  return window.crypto.subtle.importKey("jwk", jwk, { name: "RSA-OAEP", hash: "SHA-256" }, true, ["decrypt"]);
}

// Import RSA public key from JWK
export async function importPublicKey(jwk) {
  return window.crypto.subtle.importKey("jwk", jwk, { name: "RSA-OAEP", hash: "SHA-256" }, true, ["encrypt"]);
}


// Encrypt message with RSA public key
export async function encryptMessage(message, publicKey) {
  const data = new TextEncoder().encode(message);
  const encrypted = await window.crypto.subtle.encrypt(
    { name: "RSA-OAEP", hash: "SHA-256" },
    publicKey,
    data
  );
  return btoa(String.fromCharCode(...new Uint8Array(encrypted)));
}

// Decrypt message with RSA private key
export async function decryptMessage(encryptedBase64, privateKey) {
  try {
    if (!encryptedBase64 || typeof encryptedBase64 !== 'string') {
      throw new Error("Invalid encrypted message: not a base64 string.");
    }
    const encrypted = Uint8Array.from(atob(encryptedBase64), c => c.charCodeAt(0));
    const decrypted = await window.crypto.subtle.decrypt({ name: "RSA-OAEP" }, privateKey, encrypted);
    return new TextDecoder().decode(decrypted);
  } catch (err) {
    console.error("❌ decryptMessage failed:", encryptedBase64, err);
    return "[Decryption failed]";
  }
}

// Decrypt AES-GCM encrypted message
function hexToUint8Array(hex) {
  if (!hex) return new Uint8Array();
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return bytes;
}

export async function decryptMessageAES(encryptedContent, aesKey) {
  try {
    const iv = hexToUint8Array(encryptedContent.iv);
    const ciphertext = hexToUint8Array(encryptedContent.content);
    const tag = hexToUint8Array(encryptedContent.tag);

    const combinedData = new Uint8Array(ciphertext.length + tag.length);
    combinedData.set(ciphertext);
    combinedData.set(tag, ciphertext.length);



    const decrypted = await window.crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: iv
      },
      aesKey,
      combinedData
    );

    return new TextDecoder().decode(decrypted);
  } catch (error) {
    console.error("❌ decryptMessageAES failed:", error);
    throw error;
  }
}

// Convert PEM public key to JWK
export async function pemPublicKeyToJwk(pem) {
  const base64 = pem.replace(/-----BEGIN PUBLIC KEY-----/, '').replace(/-----END PUBLIC KEY-----/, '').replace(/\s+/g, '');
  const binaryDer = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
  const key = await window.crypto.subtle.importKey('spki', binaryDer.buffer, { name: 'RSA-OAEP', hash: 'SHA-256' }, true, ['encrypt']);
  return await window.crypto.subtle.exportKey('jwk', key);
}

// Convert PEM private key to JWK
export async function pemPrivateKeyToJwk(pem) {
  const base64 = pem.replace(/-----BEGIN PRIVATE KEY-----/, '').replace(/-----END PRIVATE KEY-----/, '').replace(/\s+/g, '');
  const binaryDer = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
  const key = await window.crypto.subtle.importKey('pkcs8', binaryDer.buffer, { name: 'RSA-OAEP', hash: 'SHA-256' }, true, ['decrypt']);
  return await window.crypto.subtle.exportKey('jwk', key);
}

// Encrypt AES key with RSA public key


export async function encryptAESKeyWithRSA(publicKey, aesKeyBuffer) {
  return await window.crypto.subtle.encrypt(
    { name: 'RSA-OAEP' },
    publicKey,
    aesKeyBuffer
  );
}

// Generate AES key
export async function generateAESKey() {
  return await window.crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

// Export AES key as raw buffer
export async function exportAESKeyRaw(key) {
  return await window.crypto.subtle.exportKey('raw', key);
}


// Encrypt file data using AES-GCM
export async function encryptFileWithAES(aesKey, fileBuffer) {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encryptedData = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    fileBuffer
  );
  return { encryptedData, iv };
}