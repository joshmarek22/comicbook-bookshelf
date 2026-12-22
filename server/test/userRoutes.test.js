import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import express from 'express';

process.env.AUTH_SECRET ||= 'test-secret';

const { createSessionToken } = await import('../controller/authController.js');
const { default: userRoutes } = await import('../routes/userRoutes.js');

let server;
let baseUrl;

before(async () => {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/users', userRoutes);
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/users`;
});

after(() => new Promise((resolve) => server.close(resolve)));

function asUser(id) {
  return { cookie: `panelhaus_session=${createSessionToken(id)}` };
}

test('listing every account is gone', async () => {
  const response = await fetch(baseUrl, { headers: asUser(1) });
  assert.equal(response.status, 404);
});

test('creating an account outside registration is gone', async () => {
  const response = await fetch(baseUrl, {
    method: 'POST',
    headers: { ...asUser(1), 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'x', email: 'x@example.com', passwordHash: 'x' }),
  });
  assert.equal(response.status, 404);
});

for (const method of ['GET', 'PATCH', 'DELETE']) {
  test(`${method} another user's account is refused`, async () => {
    const response = await fetch(`${baseUrl}/2`, {
      method,
      headers: { ...asUser(1), 'Content-Type': 'application/json' },
      body: method === 'PATCH' ? JSON.stringify({ name: 'Hacked' }) : undefined,
    });
    assert.equal(response.status, 403);
  });

  test(`${method} without a session is refused`, async () => {
    const response = await fetch(`${baseUrl}/1`, { method });
    assert.equal(response.status, 401);
  });
}

test('PATCH with no body is a 400, not a 500', async () => {
  const response = await fetch(`${baseUrl}/1`, { method: 'PATCH', headers: asUser(1) });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'name or email is required' });
});
