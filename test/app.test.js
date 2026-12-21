import assert from 'node:assert/strict';
import { once } from 'node:events';
import { before, after, test } from 'node:test';
import { createApp } from '../app.js';
import pg from 'pg';

const app = createApp();
let base;

before(async () => {
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  base = 'http://127.0.0.1:' + app.address().port;
});
after(() => app.close());

test('GET / returns the project title', async () => {
  const response = await fetch(base + '/');
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'DevOps Final Project');
});

test('GET /health returns JSON', async () => {
  const response = await fetch(base + '/health');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await response.json(), { status: 'ok' });
});

test('GET /metrics exposes default metrics and counts requests per route', async () => {
  async function scrape() {
    const response = await fetch(base + '/metrics');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/plain; version=0.0.4/);
    const text = await response.text();
    assert.match(text, /^process_cpu_user_seconds_total /m);
    assert.match(text, /^# TYPE http_requests_total counter$/m);
    return Number(text.match(/^http_requests_total\{route="\/health",status="200"\} (\d+)/m)?.[1] ?? 0);
  }
  const initial = await scrape();
  await fetch(base + '/health?probe=1');
  assert.equal(await scrape(), initial + 1);
});

test('unknown paths and unsupported methods are rejected', async () => {
  assert.equal((await fetch(base + '/missing')).status, 404);
  assert.equal((await fetch(base + '/', { method: 'POST' })).status, 405);
});

test('PostgreSQL service accepts queries', { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const db = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL });
  await db.connect();
  try {
    const result = await db.query('SELECT 1 AS ok');
    assert.equal(result.rows[0].ok, 1);
  } finally {
    await db.end();
  }
});
