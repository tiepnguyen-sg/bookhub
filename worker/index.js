import { books, byId } from '../src/data.js';
import { allowAuthAttempt, authenticate, createUser, newSession, revokeSession, userForToken, validPassword, validUsername } from './db.js';

const SESSION_NAME = 'bookhub_session';
const SESSION_SECONDS = 7 * 24 * 60 * 60;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }
  });
}

function tokenFrom(request) {
  const cookie = request.headers.get('cookie') || '';
  return cookie.split(';').map(part => part.trim()).find(part => part.startsWith(`${SESSION_NAME}=`))?.slice(SESSION_NAME.length + 1) || '';
}

function sessionCookie(token, request) {
  return `${SESSION_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_SECONDS}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
}

function clearCookie(request) {
  return `${SESSION_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
}

async function bodyJson(request) {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return null;
  const raw = await request.text();
  if (raw.length > 16_384) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

async function api(request, db) {
  const { pathname } = new URL(request.url);
  const method = request.method;

  if (pathname === '/api/health' && method === 'GET') {
    await db.prepare('SELECT 1').first();
    return json({ ok: true });
  }
  if (pathname === '/api/me' && method === 'GET') return json({ user: await userForToken(db, tokenFrom(request)) });

  if ((pathname === '/api/register' || pathname === '/api/login') && method === 'POST') {
    if (!await allowAuthAttempt(db, request.headers.get('cf-connecting-ip') || 'local')) return json({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
    const body = await bodyJson(request);
    const { username, password } = body || {};
    if (pathname === '/api/register') {
      if (!validUsername(username)) return json({ error: 'Use 3–32 English letters, digits, underscores or hyphens. No spaces.' }, 400);
      if (!validPassword(password)) return json({ error: 'Use a password of 8–128 characters.' }, 400);
      try {
        const user = await createUser(db, username, password);
        return json({ user }, 201, { 'Set-Cookie': sessionCookie(await newSession(db, user.id), request) });
      } catch (error) {
        if (String(error).includes('UNIQUE constraint failed')) return json({ error: 'That username is already taken.' }, 409);
        throw error;
      }
    }
    const user = await authenticate(db, username, password);
    if (!user) return json({ error: 'Invalid username or password.' }, 401);
    return json({ user }, 200, { 'Set-Cookie': sessionCookie(await newSession(db, user.id), request) });
  }

  if (pathname === '/api/logout' && method === 'POST') {
    await revokeSession(db, tokenFrom(request));
    return json({ ok: true }, 200, { 'Set-Cookie': clearCookie(request) });
  }

  if (pathname === '/api/orders' && (method === 'GET' || method === 'POST')) {
    const user = await userForToken(db, tokenFrom(request));
    if (!user) return json({ error: 'Please log in first.' }, 401);
    if (method === 'GET') {
      const { results } = await db.prepare('SELECT id, items_json, total_cents, created_at FROM orders WHERE user_id = ? ORDER BY id DESC').bind(user.id).all();
      return json({ orders: results.map(row => ({ id: row.id, items: JSON.parse(row.items_json), totalCents: row.total_cents, createdAt: `${row.created_at.replace(' ', 'T')}Z` })) });
    }
    const items = (await bodyJson(request))?.items;
    if (!Array.isArray(items) || !items.length || items.length > books.length) return json({ error: 'Choose at least one book.' }, 400);
    const seen = new Set();
    const clean = [];
    for (const item of items) {
      const book = byId(item?.bookId);
      if (!book || seen.has(book.id) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) return json({ error: 'Invalid cart item.' }, 400);
      seen.add(book.id);
      clean.push({ bookId: book.id, title: book.title, quantity: item.quantity, unitCents: Math.round(book.price * 100) });
    }
    const totalCents = clean.reduce((sum, item) => sum + item.unitCents * item.quantity, 0);
    const row = await db.prepare('INSERT INTO orders (user_id, items_json, total_cents) VALUES (?, ?, ?) RETURNING id').bind(user.id, JSON.stringify(clean), totalCents).first();
    return json({ orderId: row.id, totalCents }, 201);
  }
  return json({ error: 'Not found.' }, 404);
}

export default {
  async fetch(request, env) {
    if (!new URL(request.url).pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try { return await api(request, env.DB); }
    catch (error) {
      console.error('BookHub API error', error);
      return json({ error: 'Server error. Please try again.' }, 500);
    }
  }
};
