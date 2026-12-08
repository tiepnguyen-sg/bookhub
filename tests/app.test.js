import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wrangler = path.join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js');

function environment(temp) {
  return { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false', XDG_CONFIG_HOME: temp, WRANGLER_LOG_PATH: path.join(temp, 'wrangler.log') };
}

function migrate(temp) {
  const result = spawnSync(process.execPath, [wrangler, 'd1', 'migrations', 'apply', 'DB', '--local', '--force', '--persist-to', temp], {
    cwd: root, env: environment(temp), encoding: 'utf8', timeout: 30_000
  });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
}

function startWorker(temp, port) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [wrangler, 'dev', '--local', '--ip', '127.0.0.1', '--port', String(port), '--persist-to', temp, '--show-interactive-dev-session=false'], {
      cwd: root, env: environment(temp), stdio: ['ignore', 'pipe', 'pipe']
    });
    let output = '';
    let settled = false;
    const timer = setTimeout(() => { child.kill(); reject(new Error(`Worker startup timed out: ${output}`)); }, 30_000);
    const onData = chunk => {
      output += chunk.toString();
      if (!settled && output.includes(`Ready on http://127.0.0.1:${port}`)) {
        settled = true;
        clearTimeout(timer);
        resolve({ child, url: `http://127.0.0.1:${port}` });
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('exit', code => { if (!settled) { clearTimeout(timer); reject(new Error(`Worker exited ${code}: ${output}`)); } });
  });
}

async function stopWorker(child) {
  if (!child || child.exitCode !== null) return;
  await new Promise(resolve => { child.once('exit', resolve); child.kill('SIGINT'); });
}

async function request(url, route, body, cookie) {
  const response = await fetch(`${url}/api${route}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  return { status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] };
}

test('Worker serves React assets and D1 retains accounts and orders after restart', async () => {
  const temp = mkdtempSync(path.join(tmpdir(), 'bookhub-worker-test-'));
  const port = 20_000 + Math.floor(Math.random() * 20_000);
  let running;
  try {
    migrate(temp);
    running = await startWorker(temp, port);
    const username = 'assessor_test';
    const password = 'sample-password-123';
    assert.equal((await request(running.url, '/health')).data.ok, true);
    if (existsSync(path.join(root, 'dist', 'index.html'))) {
      assert.equal((await fetch(running.url)).status, 200);
      assert.equal((await fetch(`${running.url}/assets/hero-figma-desktop.png`)).status, 200);
      assert.equal((await fetch(`${running.url}/assets/hero-figma-mobile.png`)).status, 200);
    }
    const registered = await request(running.url, '/register', { username, password });
    assert.equal(registered.status, 201);
    assert.equal(registered.data.user.username, username);
    assert.ok(registered.cookie?.startsWith('bookhub_session='));
    assert.equal((await request(running.url, '/register', { username, password })).status, 409);
    assert.equal((await request(running.url, '/me', undefined, registered.cookie)).data.user.username, username);
    assert.equal((await request(running.url, '/orders', { items: [{ bookId: 'hobbit', quantity: 1 }] })).status, 401);
    assert.equal((await request(running.url, '/orders', { items: [{ bookId: 'missing', quantity: 1 }] }, registered.cookie)).status, 400);
    const order = await request(running.url, '/orders', { items: [{ bookId: 'hobbit', quantity: 2 }, { bookId: 'atomic', quantity: 1 }] }, registered.cookie);
    assert.equal(order.status, 201);
    assert.equal(order.data.totalCents, 5097);
    const orders = await request(running.url, '/orders', undefined, registered.cookie);
    assert.equal(orders.data.orders.length, 1);
    assert.equal(orders.data.orders[0].items[0].title, 'The Hobbit');
    assert.ok(Number.isFinite(Date.parse(orders.data.orders[0].createdAt)));
    assert.equal((await request(running.url, '/logout', {}, registered.cookie)).status, 200);
    assert.equal((await request(running.url, '/orders', undefined, registered.cookie)).status, 401);
    assert.equal((await request(running.url, '/login', { username, password: 'wrong-password' })).status, 401);
    await stopWorker(running.child);
    running = await startWorker(temp, port);
    const login = await request(running.url, '/login', { username, password });
    assert.equal(login.status, 200);
    assert.equal((await request(running.url, '/orders', undefined, login.cookie)).data.orders.length, 1);
  } finally {
    await stopWorker(running?.child);
    rmSync(temp, { recursive: true, force: true });
  }
});
