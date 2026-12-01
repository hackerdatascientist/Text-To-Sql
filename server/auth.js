import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';

const COOKIE = 't2q_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const ATTEMPT_WINDOW_MS = 5 * 60 * 1000;
const ATTEMPT_LIMIT = 10;

/**
 * Demo accounts (diagram block 12, the thin RBAC slice). Two roles only:
 * `user` reads its own audit trail, `admin` reads every user's.
 * Passwords are hashed with scrypt at boot; nothing is stored on disk.
 */
const ACCOUNTS = [
  { username: 'user', displayName: 'Demo User', role: 'user', password: 'user123' },
  { username: 'admin', displayName: 'Demo Admin', role: 'admin', password: 'admin123' },
];

const users = new Map();
for (const account of ACCOUNTS) {
  const salt = randomBytes(16);
  users.set(account.username, {
    username: account.username,
    displayName: account.displayName,
    role: account.role,
    salt,
    digest: scryptSync(account.password, salt, 32),
  });
}

/** token -> { username, displayName, role, createdAt, lastSeenAt } */
const sessions = new Map();
/** ip -> { count, resetAt } */
const attempts = new Map();

export const sessionCookieName = COOKIE;

export function publicUser(record) {
  if (!record) return null;
  return { username: record.username, displayName: record.displayName, role: record.role };
}

/** Compares in constant time; the hash runs even for unknown usernames. */
export function authenticate(username, password) {
  const key = String(username || '').trim().toLowerCase();
  const record = users.get(key) || { salt: randomBytes(16), digest: Buffer.alloc(32) };
  if (typeof password !== 'string') return null;
  const digest = scryptSync(password, record.salt, 32);
  const ok = record.username ? timingSafeEqual(digest, record.digest) : false;
  return ok ? publicUser(record) : null;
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

export function readSession(req) {
  const token = parseCookies(req.headers?.cookie)[COOKIE];
  if (!token) return null;
  const entry = sessions.get(token);
  if (!entry) return null;
  if (Date.now() - entry.lastSeenAt > SESSION_TTL_MS) {
    sessions.delete(token);
    return null;
  }
  entry.lastSeenAt = Date.now();
  return { token, ...publicUser(entry) };
}

export function startSession(res, user) {
  const token = `${randomUUID()}${randomBytes(16).toString('hex')}`;
  sessions.set(token, { ...user, createdAt: Date.now(), lastSeenAt: Date.now() });
  // No `secure` flag: the middleware is served over plain http on the local machine.
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: SESSION_TTL_MS });
  return token;
}

export function endSession(req, res) {
  const token = parseCookies(req.headers?.cookie)[COOKIE];
  if (token) sessions.delete(token);
  res.clearCookie(COOKIE, { httpOnly: true, sameSite: 'lax', path: '/' });
}

/** Simple per-address throttle so password guessing is not free. */
export function throttle(ip) {
  const now = Date.now();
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
