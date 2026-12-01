// Demo auth for the Text2Query Worker.
// Passwords are stored as PBKDF2-SHA256 (salt + hash); sessions are signed cookies.

const COOKIE = 't2q_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const ATTEMPT_WINDOW_MS = 5 * 60 * 1000;
const ATTEMPT_LIMIT = 10;

const ACCOUNTS = [
  { username: 'user', displayName: 'Demo User', role: 'user', salt: '730611b8fe252e542acaae5b489c80c9', hash: '45f1db8f71713748c271984ee484b0174bac7df22a7c2b2c519151f1ab7d099d' },
  { username: 'admin', displayName: 'Demo Admin', role: 'admin', salt: '928ae18e6ea4e18b5946a7897dfbcce2', hash: '576fab25e795edccff5e80d9efa098c7b9366c5c815e3f0bafb0e27ea7af0e97' },
];

const attempts = new Map();

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function bytesToHex(bytes) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}
function b64urlEncode(str) {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  return atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
}

async function derive(password, saltHex) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = hexToBytes(saltHex);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 10000, hash: 'SHA-256' }, keyMaterial, 256);
  return bytesToHex(new Uint8Array(bits));
}

export function publicUser(record) {
  if (!record) return null;
  return { username: record.username, displayName: record.displayName, role: record.role };
}

export async function authenticate(username, password) {
  const key = String(username || '').trim().toLowerCase();
  const record = ACCOUNTS.find((a) => a.username === key);
  if (!record || typeof password !== 'string') return null;
  const digest = await derive(password, record.salt);
  // constant-ish compare
  if (digest.length !== record.hash.length) return null;
  let diff = 0;
  for (let i = 0; i < digest.length; i++) diff |= digest.charCodeAt(i) ^ record.hash.charCodeAt(i);
  if (diff !== 0) return null;
  return publicUser(record);
}

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    out[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return out;
}

async function hmac(secret, data) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return bytesToHex(new Uint8Array(sig));
}

export async function readSession(req, secret) {
  const token = parseCookies(req.headers?.get?.('cookie') || req.headers?.cookie || '')[COOKIE];
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  let payload;
  try { payload = JSON.parse(b64urlDecode(payloadB64)); } catch { return null; }
  const expected = await hmac(secret, payloadB64);
  if (sig !== expected) return null;
  if (!payload.exp || Date.now() > payload.exp) return null;
  return { username: payload.u, displayName: payload.d, role: payload.r };
}

export async function startSession(res, user, secret, options = {}) {
  const payload = { u: user.username, d: user.displayName, r: user.role, exp: Date.now() + SESSION_TTL_MS };
  const payloadB64 = b64urlEncode(JSON.stringify(payload));
  const sig = await hmac(secret, payloadB64);
  const token = `${payloadB64}.${sig}`;
  const secure = options.secure ? '; Secure' : '';
  res.headers.set('Set-Cookie', `${COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}${secure}`);
  return token;
}

export function endSession(res, options = {}) {
  const secure = options.secure ? '; Secure' : '';
  res.headers.set('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
}

export function throttle(ip) {
  const now = Date.now();
  // opportunistic cleanup of expired entries
  if (attempts.size > 1000) {
    for (const [key, entry] of attempts) {
      if (now > entry.resetAt) attempts.delete(key);
    }
  }
  const entry = attempts.get(ip);
  if (!entry || now > entry.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + ATTEMPT_WINDOW_MS });
    return { blocked: false, retryAfterSeconds: 0 };
  }
  entry.count += 1;
  return {
    blocked: entry.count > ATTEMPT_LIMIT,
    retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
  };
}

export function resetThrottle(ip) {
  attempts.delete(ip);
}
