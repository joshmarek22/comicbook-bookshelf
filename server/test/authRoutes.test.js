import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';

import express from 'express';

process.env.AUTH_SECRET ||= 'test-secret';

// Runs against a real database, only when TEST_DATABASE_URL is set.
// The schema is applied to it first. Never point this at production data.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe('GET /auth/me', { skip: !testDatabaseUrl && 'TEST_DATABASE_URL is not set' }, () => {
  let pool;
  let server;
  let url;
  let userId;
  let headers;

  before(async () => {
    process.env.DATABASE_URL = testDatabaseUrl;
    ({ default: pool } = await import('../config/database.js'));
    const { createSessionToken } = await import('../controller/authController.js');
    const { default: authRoutes } = await import('../routes/authRoutes.js');

    const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
    await pool.query(schema);

    const { rows } = await pool.query(`
      INSERT INTO users (email, password_hash, name)
      VALUES ($1, 'x', 'Session Test')
      RETURNING id
    `, [`session.${Date.now()}@example.test`]);
    userId = rows[0].id;
    headers = { cookie: `panelhaus_session=${createSessionToken(userId)}` };

    const app = express();
    app.use('/api/v1/auth', authRoutes);
    await new Promise((resolve) => {
      server = app.listen(0, resolve);
    });
    url = `http://127.0.0.1:${server.address().port}/api/v1/auth/me`;
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (!pool) return;
    await pool.query('DELETE FROM users WHERE id = $1', [userId]);
    await pool.end();
  });

  test('returns the account, then a 401 once it is deleted', async () => {
    const signedIn = await fetch(url, { headers });
    assert.equal(signedIn.status, 200);
    assert.equal((await signedIn.json()).id, userId);

    await pool.query('DELETE FROM users WHERE id = $1', [userId]);

    const deleted = await fetch(url, { headers });
    assert.equal(deleted.status, 401);
    assert.deepEqual(await deleted.json(), { error: 'Authentication required' });
  });
});
