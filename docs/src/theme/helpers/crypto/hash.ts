const encoder = new TextEncoder();

const getCrypto = () =>
  typeof globalThis !== "undefined" && typeof globalThis.crypto !== "undefined"
    ? globalThis.crypto
    : undefined;

export const bytesToHex = (value: Uint8Array) =>
  Array.from(value, (byte) => byte.toString(16).padStart(2, "0")).join("");

export const hexToBytes = (value: string) => {
  if (value.length % 2 !== 0) {
    throw new Error("Invalid hex string");
  }

  const bytes = new Uint8Array(value.length / 2);
  for (let i = 0; i < value.length; i += 2) {
    bytes[i / 2] = Number.parseInt(value.slice(i, i + 2), 16);
  }

  return bytes;
};

export const sha256Hex = async (value: string | Uint8Array) => {
  const crypto = getCrypto();
  if (!crypto?.subtle?.digest) {
    throw new Error("SHA-256 is unavailable in the current runtime");
  }

  const data = typeof value === "string" ? encoder.encode(value) : value;
  const normalized = new Uint8Array(data.byteLength);
  normalized.set(data);

  const hash = await crypto.subtle.digest("SHA-256", normalized.buffer);
  return bytesToHex(new Uint8Array(hash));
};
