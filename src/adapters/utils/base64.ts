/**
 * Runtime-safe Base64 encoding/decoding utilities.
 *
 * Works in both browser and Node.js environments without relying on
 * the deprecated `btoa`/`atob` + `unescape`/`escape` pattern.
 */

/**
 * Encode a Uint8Array to a Base64 string.
 * Uses `btoa` in browser and `Buffer` in Node.js.
 */
export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  // Browser fallback: chunked btoa to avoid stack overflow on large arrays
  let binary = '';
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/**
 * Decode a Base64 string to a Uint8Array.
 * Uses `Buffer` in Node.js and `atob` in browser.
 */
export function base64ToBytes(base64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }
  // Browser fallback
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encode a Unicode string to Base64.
 * Safely handles multi-byte characters by encoding through UTF-8.
 */
export function stringToBase64(str: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(str, 'utf-8').toString('base64');
  }
  // Browser: encode to UTF-8 bytes, then to base64
  const bytes = new TextEncoder().encode(str);
  return bytesToBase64(bytes);
}

/**
 * Decode a Base64 string to a Unicode string.
 */
export function base64ToString(base64: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(base64, 'base64').toString('utf-8');
  }
  // Browser: decode base64 to bytes, then decode UTF-8
  const bytes = base64ToBytes(base64);
  return new TextDecoder().decode(bytes);
}