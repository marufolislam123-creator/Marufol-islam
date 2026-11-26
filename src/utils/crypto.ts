const SALT_BYTES = 16;
const IV_BYTES = 12;

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = window.atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations: 120000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export interface EncryptedVaultEnvelope {
  app: 'Munni AI';
  format: 'AES-256-GCM';
  version: 1;
  exportedAt: string;
  salt: string;
  iv: string;
  ciphertext: string;
}

export async function encryptVaultData(
  payload: unknown,
  passphrase: string
): Promise<EncryptedVaultEnvelope> {
  if (!passphrase.trim()) {
    throw new Error('এনক্রিপশনের জন্য পাসওয়ার্ড লিখো জান।');
  }
  const salt = window.crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv = window.crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await deriveAesKey(passphrase, salt);

  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const encryptedBuf = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as unknown as BufferSource },
    key,
    encoded
  );

  return {
    app: 'Munni AI',
    format: 'AES-256-GCM',
    version: 1,
    exportedAt: new Date().toISOString(),
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encryptedBuf)),
  };
}

export async function decryptVaultData<T>(
  rawText: string,
  passphrase: string
): Promise<T> {
  if (!passphrase.trim()) {
    throw new Error('ডিক্রিপ্ট করার জন্য পাসওয়ার্ড দাও জান।');
  }

  let parsed: Partial<EncryptedVaultEnvelope>;
  try {
    parsed = JSON.parse(rawText) as Partial<EncryptedVaultEnvelope>;
  } catch {
    throw new Error('ফাইলটি বৈধ এনক্রিপ্টেড ভল্ট ফরম্যাটে নেই।');
  }

  if (
    parsed.format !== 'AES-256-GCM' ||
    !parsed.salt ||
    !parsed.iv ||
    !parsed.ciphertext
  ) {
    throw new Error('এটি Munni AI-এর এনক্রিপ্টেড ভল্ট ফাইল নয়।');
  }

  const salt = fromBase64(parsed.salt);
  const iv = fromBase64(parsed.iv);
  const ciphertext = fromBase64(parsed.ciphertext);
  const key = await deriveAesKey(passphrase, salt);

  try {
    const decryptedBuf = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as unknown as BufferSource },
      key,
      ciphertext as unknown as BufferSource
    );
    const decoded = new TextDecoder().decode(decryptedBuf);
    return JSON.parse(decoded) as T;
  } catch {
    throw new Error('পাসওয়ার্ড ভুল হয়েছে অথবা ফাইলটি ক্ষতিগ্রস্ত জান।');
  }
}
