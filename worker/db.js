const encoder = new TextEncoder();
// Keep login within the Workers Free 10 ms CPU budget; verify again after deployment.
const PASSWORD_ITERATIONS = 50_000;
const SESSION_LIFETIME = 7 * 24 * 60 * 60 * 1000;

function hex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

function randomHex(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return hex(bytes);
}

async function sha256(value) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
}

async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: PASSWORD_ITERATIONS, hash: 'SHA-256' }, key, 256);
  return hex(new Uint8Array(bits));
}

function equalHex(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return difference === 0;
}

export function validUsername(username) {
  return typeof username === 'string' && /^[A-Za-z0-9_-]{3,32}$/.test(username);
}

export function validPassword(password) {
  return typeof password === 'string' && password.length >= 8 && password.length <= 128;
}

export async function createUser(db, username, password) {
  const salt = randomHex(16);
  const hash = await passwordHash(password, salt);
  const result = await db.prepare('INSERT INTO users (username, password_salt, password_hash) VALUES (?, ?, ?) RETURNING id').bind(username, salt, hash).first();
  return { id: result.id, username };
}

export async function authenticate(db, username, password) {
  if (!validUsername(username) || typeof password !== 'string') return null;
  const row = await db.prepare('SELECT id, username, password_salt, password_hash FROM users WHERE username = ?').bind(username).first();
  if (!row) return null;
  const hash = await passwordHash(password, row.password_salt);
  return equalHex(hash, row.password_hash) ? { id: row.id, username: row.username } : null;
}

export async function newSession(db, userId) {
  const token = randomHex(32);
  await db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').bind(await sha256(token), userId, Date.now() + SESSION_LIFETIME).run();
  return token;
}

export async function userForToken(db, token) {
  if (!/^[a-f0-9]{64}$/.test(token || '')) return null;
  return await db.prepare('SELECT users.id, users.username FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ? AND sessions.expires_at > ?').bind(await sha256(token), Date.now()).first();
}

export async function revokeSession(db, token) {
  if (!/^[a-f0-9]{64}$/.test(token || '')) return;
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
}

export async function allowAuthAttempt(db, ip) {
  const key = await sha256(ip || 'unknown');
  const now = Date.now();
  const until = now + 15 * 60 * 1000;
  const row = await db.prepare(`INSERT INTO auth_attempts (key, count, reset_at) VALUES (?, 1, ?)
    ON CONFLICT(key) DO UPDATE SET
      count = CASE WHEN reset_at <= ? THEN 1 ELSE count + 1 END,
      reset_at = CASE WHEN reset_at <= ? THEN ? ELSE reset_at END
    RETURNING count`).bind(key, until, now, now, until).first();
  return row.count <= 10;
}
