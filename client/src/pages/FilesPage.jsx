import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import {
  generateAESKey,
  encryptFileWithAES,
  encryptAESKeyWithRSA,
  exportAESKeyRaw,
  importPublicKey,
  importPrivateKey,
  pemPublicKeyToJwk
} from '../utils/cryptoUtils';

const FilesPage = () => {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState('');
  const [myFiles, setMyFiles] = useState([]);

  const handleFileChange = (e) => setFile(e.target.files[0]);

  const fetchMyFiles = async () => {
    try {
      const res = await api.get('/files/my-files');
      setMyFiles(res.data);
    } catch (err) {
      console.error('❌ Gabim në marrjen e skedarëve:', err);
      setStatus('❌ Dështoi marrja e skedarëve');
    }
  };

  useEffect(() => {
    fetchMyFiles();
  }, []);

  const handleUpload = async () => {
    try {
      if (!file) {
        setStatus('❗ Zgjidhni një skedar për të ngarkuar.');
        return;
      }

      if (!user?.publicKey ||
          (typeof user.publicKey === 'object' && !user.publicKey.kty) ||
          (typeof user.publicKey === 'string' && user.publicKey.trim() === '')) {
        setStatus('❌ Përdoruesi nuk ka çelës publik të disponueshëm.');
        return;
      }

      const aesKey = await generateAESKey();
      const fileBuffer = await file.arrayBuffer();
      const { encryptedData, iv } = await encryptFileWithAES(aesKey, fileBuffer);

      let receiverPublicKey;
      if (typeof user.publicKey === 'string' && user.publicKey.includes('-----BEGIN PUBLIC KEY-----')) {
        const jwk = await pemPublicKeyToJwk(user.publicKey);
        receiverPublicKey = await importPublicKey(jwk);
      } else {
        receiverPublicKey = await importPublicKey(user.publicKey);
      }

      const rawKey = await exportAESKeyRaw(aesKey);
      const encryptedAESKey = await encryptAESKeyWithRSA(receiverPublicKey, rawKey);

      const formData = new FormData();
      formData.append('file', new Blob([encryptedData], { type: file.type }), file.name);
      formData.append('encryptedKey', btoa(String.fromCharCode(...new Uint8Array(encryptedAESKey))));
      formData.append('iv', btoa(String.fromCharCode(...new Uint8Array(iv))));

      const uploadRes = await api.post('/files/upload', formData);

      if (!uploadRes.data?.fileId) {
        setStatus('❌ Ngarkimi i skedarit dështoi.');
        return;
      }

      setStatus('✅ Skedari u ruajt me sukses!');
      setFile(null);
      fetchMyFiles();
    } catch (err) {
      console.error('❌ Gabim në ngarkim:', err);
      setStatus('❌ Dështoi ruajtja!');
    }
  };

  const handleDownload = async (fileId) => {
    try {
      // 1. Merr metadata e skedarit
      const metaRes = await api.get(`/files/metadata/${fileId}`);
      const { encryptedKey, iv, filePath, originalname } = metaRes.data;
  
      // 2. Merr skedarin e enkriptuar nga serveri
      const fileBlobRes = await fetch(`http://localhost:5001/${filePath}`);
      if (!fileBlobRes.ok) {
        throw new Error('Skedari nuk u gjet në server.');
      }
  
      const encryptedBlob = await fileBlobRes.blob();
      const encryptedBuffer = await encryptedBlob.arrayBuffer();
  
      // 3. Merr dhe importo çelësin privat të përdoruesit nga localStorage
      const privateKeyJWK = JSON.parse(localStorage.getItem('decryptedPrivateKey'));
      const privateKey = await importPrivateKey(privateKeyJWK);
  
      // 4. Dekripto çelësin AES me çelësin privat RSA
      const encryptedKeyBuffer = Uint8Array.from(atob(encryptedKey), c => c.charCodeAt(0));
      const aesKeyBuffer = await window.crypto.subtle.decrypt(
        { name: 'RSA-OAEP' },
        privateKey,
        encryptedKeyBuffer
      );
  
      // 5. Importo çelësin AES për dekriptim
      const aesCryptoKey = await window.crypto.subtle.importKey(
        'raw',
        aesKeyBuffer,
        { name: 'AES-GCM' },
        false,
        ['decrypt']
      );
  
      // 6. Dekripto IV (initialization vector)
      const ivBuffer = Uint8Array.from(atob(iv), c => c.charCodeAt(0));
  
      // 7. Dekripto skedarin
      const decryptedData = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: ivBuffer },
        aesCryptoKey,
        encryptedBuffer
      );
  
      // 8. Krijo Blob dhe shkarko
      const decryptedBlob = new Blob([decryptedData]);
      const url = URL.createObjectURL(decryptedBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = originalname || 'skedar';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
  
    } catch (err) {
      console.error('❌ Gabim në shkarkim/dekriptim:', err);
      setStatus && setStatus('❌ Dështoi shkarkimi i skedarit');
    }
  };

  const handleDeleteFile = async (fileId) => {
    try {
      await api.delete(`/files/delete/${fileId}`);
      setMyFiles(files => files.filter(f => f._id !== fileId));
      alert('Skedari u fshi me sukses!');
    } catch (err) {
      console.error('Gabim gjatë fshirjes së skedarit:', err);
      alert('Dështoi fshirja e skedarit.');
    }
  };

  return (
    <div className="files-page" style={{ padding: '1rem', maxWidth: '700px', margin: '0 auto', fontFamily: 'Arial, sans-serif' }}>
      <h2>🗂️ Skedarët e Mi Personalë</h2>

      <div style={{ marginBottom: '1rem' }}>
        <input type="file" onChange={handleFileChange} />
        <button
          onClick={handleUpload}
          disabled={!file}
          style={{
            marginLeft: '1rem',
            padding: '0.4rem 1rem',
            fontSize: '1rem',
            cursor: file ? 'pointer' : 'not-allowed',
            backgroundColor: file ? '#4a90e2' : '#a0c4ff',
            border: 'none',
            borderRadius: '4px',
            color: 'white',
            transition: 'background-color 0.3s'
          }}
        >
          📤 Ruaj Skedarin
        </button>
      </div>
      <p style={{ minHeight: '1.5rem', color: status.startsWith('❌') ? 'red' : 'green' }}>{status}</p>

      <hr />
      <h3>📁 Skedarët e Ruajtur</h3>
      <ul style={{ listStyleType: 'none', padding: 0 }}>
        {myFiles.map((f) => (
          <li
            key={f._id}
            style={{
              marginBottom: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              border: '1px solid #ccc',
              borderRadius: '4px',
              padding: '0.5rem 1rem',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}
          >
            <span style={{ fontWeight: '500', color: '#333' }}>
              {f.originalname || 'Skedar'} - {new Date(f.uploadedAt).toLocaleString()}
            </span>
            <div>
              <button
                onClick={() => handleDownload(f._id)}
                style={{
                  marginRight: '0.5rem',
                  backgroundColor: '#4a90e2',
                  border: 'none',
                  padding: '0.3rem 0.7rem',
                  color: 'white',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  transition: 'background-color 0.3s'
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#357ABD'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = '#4a90e2'}
              >
                ⬇️ Shkarko
              </button>
              <button
                onClick={() => handleDeleteFile(f._id)}
                style={{
                  backgroundColor: '#e74c3c',
                  border: 'none',
                  padding: '0.3rem 0.7rem',
                  color: 'white',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  transition: 'background-color 0.3s'
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#c0392b'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = '#e74c3c'}
              >
                🗑️ Fshi
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FilesPage;