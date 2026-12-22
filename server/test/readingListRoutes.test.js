import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import express from 'express';

process.env.AUTH_SECRET ||= 'test-secret';

// These tests stop before any database call: validation only.
const { createSessionToken } = await import('../controller/authController.js');
const { default: readingListRoutes } = await import('../routes/readingListRoutes.js');

let server;
let baseUrl;

before(async () => {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/users/:userId/reading-list', readingListRoutes);
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/users/1/reading-list`;
});

after(() => new Promise((resolve) => server.close(resolve)));

const asUser = (id) => ({ cookie: `panelhaus_session=${createSessionToken(id)}` });

test('POST with no body is a 400, not a 500', async () => {
  const response = await fetch(baseUrl, { method: 'POST', headers: asUser(1) });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: 'comicVineComicId must be a positive integer',
  });
});

test('PATCH with no body is a 400, not a 500', async () => {
  const response = await fetch(`${baseUrl}/42`, { method: 'PATCH', headers: asUser(1) });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: 'status must be want_to_read, reading, finished, or completed',
  });
});
