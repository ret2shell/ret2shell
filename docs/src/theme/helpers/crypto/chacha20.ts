const encoder = new TextEncoder();
const decoder = new TextDecoder();

const SIGMA = new Uint32Array([
  0x61707865, // "expa"
  0x3320646e, // "nd 3"
  0x79622d32, // "2-by"
  0x6b206574, // "te k"
]);

export interface SerializedChaCha20 {
  nonce: string;
  ciphertext: string;
}

const getCrypto = () =>
  typeof globalThis !== "undefined" && typeof globalThis.crypto !== "undefined"
    ? globalThis.crypto
    : undefined;

const toBase64 = (bytes: Uint8Array) => {
  if (typeof Buffer !== "undefined")
    return Buffer.from(bytes).toString("base64");
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
};

const fromBase64 = (value: string) => {
  if (typeof Buffer !== "undefined")
    return new Uint8Array(Buffer.from(value, "base64"));
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const normalizeKey = (source: Uint8Array) => {
  const key = new Uint8Array(32);
  if (source.length === 0) return key;
  let acc = 0;
  for (let i = 0; i < key.length; i += 1) {
    const value = source[i % source.length];
    acc = (acc + value + i) & 0xff;
    key[i] = (value ^ acc) & 0xff;
  }
  return key;
};

const deriveKey = async (keyMaterial: string | Uint8Array) => {
  if (keyMaterial instanceof Uint8Array) {
    if (keyMaterial.length === 32) {
      return new Uint8Array(keyMaterial);
    }

    return normalizeKey(keyMaterial);
  }

  const crypto = getCrypto();
  const data = encoder.encode(keyMaterial);
  if (crypto?.subtle?.digest) {
    try {
      const hash = await crypto.subtle.digest("SHA-256", data);
      return new Uint8Array(hash);
    } catch (error) {
      console.warn("webcrypto digest failed, falling back", error);
    }
  }
  return normalizeKey(data);
};

const randomNonce = () => {
  const nonce = new Uint8Array(12);
  const crypto = getCrypto();
  if (crypto?.getRandomValues) {
    crypto.getRandomValues(nonce);
    return nonce;
  }
  for (let i = 0; i < nonce.length; i += 1) {
    nonce[i] = Math.floor(Math.random() * 256) & 0xff;
  }
  return nonce;
};

const rotl32 = (value: number, shift: number) =>
  ((value << shift) | (value >>> (32 - shift))) >>> 0;

const quarterRound = (
  state: Uint32Array,
  a: number,
  b: number,
  c: number,
  d: number,
) => {
  state[a] = (state[a] + state[b]) >>> 0;
  state[d] = rotl32(state[d] ^ state[a], 16);
  state[c] = (state[c] + state[d]) >>> 0;
  state[b] = rotl32(state[b] ^ state[c], 12);
  state[a] = (state[a] + state[b]) >>> 0;
  state[d] = rotl32(state[d] ^ state[a], 8);
  state[c] = (state[c] + state[d]) >>> 0;
  state[b] = rotl32(state[b] ^ state[c], 7);
};

const chacha20Block = (key: Uint8Array, nonce: Uint8Array, counter: number) => {
  const state = new Uint32Array(16);
  state.set(SIGMA, 0);

  const keyView = new DataView(key.buffer, key.byteOffset, key.byteLength);
  for (let i = 0; i < 8; i += 1) {
    state[4 + i] = keyView.getUint32(i * 4, true);
  }

  const nonceView = new DataView(
    nonce.buffer,
    nonce.byteOffset,
    nonce.byteLength,
  );
  state[12] = counter;
  state[13] = nonceView.getUint32(0, true);
  state[14] = nonceView.getUint32(4, true);
  state[15] = nonceView.getUint32(8, true);

  const working = new Uint32Array(state);
  for (let i = 0; i < 10; i += 1) {
    // column rounds
    quarterRound(working, 0, 4, 8, 12);
    quarterRound(working, 1, 5, 9, 13);
    quarterRound(working, 2, 6, 10, 14);
    quarterRound(working, 3, 7, 11, 15);
    // diagonal rounds
    quarterRound(working, 0, 5, 10, 15);
    quarterRound(working, 1, 6, 11, 12);
    quarterRound(working, 2, 7, 8, 13);
    quarterRound(working, 3, 4, 9, 14);
  }

  for (let i = 0; i < 16; i += 1) {
    working[i] = (working[i] + state[i]) >>> 0;
  }

  const output = new Uint8Array(64);
  const view = new DataView(
    output.buffer,
    output.byteOffset,
    output.byteLength,
  );
  for (let i = 0; i < 16; i += 1) {
    view.setUint32(i * 4, working[i], true);
  }
  return output;
};

const chacha20Xor = (key: Uint8Array, nonce: Uint8Array, data: Uint8Array) => {
  const output = new Uint8Array(data.length);
  const blocks = Math.ceil(data.length / 64);
  for (let block = 0; block < blocks; block += 1) {
    const keystream = chacha20Block(key, nonce, block + 1);
    const offset = block * 64;
    const length = Math.min(64, data.length - offset);
    for (let i = 0; i < length; i += 1) {
      output[offset + i] = data[offset + i] ^ keystream[i];
    }
  }
  return output;
};

export const encryptChaCha20 = async (
  plaintext: string,
  keyMaterial: string | Uint8Array,
) => {
  const key = await deriveKey(keyMaterial);
  const nonce = randomNonce();
  const data = encoder.encode(plaintext);
  //   console.log("Encrypting data:", { plaintext, keyMaterial, key, nonce, data });

  const ciphertext = chacha20Xor(key, nonce, data);

  const payload: SerializedChaCha20 = {
    nonce: toBase64(nonce),
    ciphertext: toBase64(ciphertext),
  };

  return JSON.stringify(payload);
};

export const decryptChaCha20 = async (
  serialized: string,
  keyMaterial: string | Uint8Array,
) => {
  let payload: SerializedChaCha20;
  try {
    payload = JSON.parse(serialized) as SerializedChaCha20;
  } catch (error) {
    throw new Error("Invalid encrypted payload");
  }

  if (!payload || !payload.nonce || !payload.ciphertext) {
    throw new Error("Invalid encrypted payload");
  }

  const key = await deriveKey(keyMaterial);
  const nonce = fromBase64(payload.nonce);
  const ciphertext = fromBase64(payload.ciphertext);
  //   console.log("Decrypting data:", { serialized, keyMaterial, key, nonce, ciphertext });

  const plain = chacha20Xor(key, nonce, ciphertext);
  return decoder.decode(plain);
};
