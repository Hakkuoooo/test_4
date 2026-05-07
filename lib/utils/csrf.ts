/**
 * Double-submit-cookie CSRF protection.
 *
 * The token lives in a non-HttpOnly cookie *and* a request header. The server
 * verifies they match. This relies on browser same-origin policy keeping the
 * cookie unreadable by attacker scripts on other domains — pair with
 * SameSite=Lax cookies for layered defence.
 */

const TOKEN_BYTES = 32;

export function generateCsrfToken(): string {
  const bytes = new Uint8Array(TOKEN_BYTES);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < TOKEN_BYTES; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Buffer.from(bytes).toString('base64url');
}

export function verifyCsrfToken(headerToken: string | null, cookieToken: string | null): boolean {
  if (!headerToken || !cookieToken) return false;
  if (headerToken.length !== cookieToken.length) return false;
  let mismatch = 0;
  for (let i = 0; i < headerToken.length; i++) {
    mismatch |= headerToken.charCodeAt(i) ^ cookieToken.charCodeAt(i);
  }
  return mismatch === 0;
}
