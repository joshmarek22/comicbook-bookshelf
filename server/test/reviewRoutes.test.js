import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import express from 'express';

process.env.AUTH_SECRET ||= 'test-secret';

// These tests stop before any database call: auth and validation only.
const { createSessionToken } = await import('../controller/authController.js');
const { mountReviewRoutes } = await import('../routes/reviewRoutes.js');
const { default: comicBookRoutes } = await import('../routes/comicBookRoutes.js');

let server;
let baseUrl;

before(async () => {
  const app = express();
  app.use(express.json());
  mountReviewRoutes(app);
  app.use('/api/v1/comics', comicBookRoutes);
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/comics`;
});

after(() => new Promise((resolve) => server.close(resolve)));

const asUser = (id) => ({ cookie: `panelhaus_session=${createSessionToken(id)}` });
const json = { 'Content-Type': 'application/json' };
const targets = [
  ['issue', `/42/reviews`],
  ['series', `/volumes/42/reviews`],
];

for (const [label, path] of targets) {
  for (const method of ['PUT', 'DELETE']) {
    test(`${method} a ${label} review without a session is refused`, async () => {
      const response = await fetch(`${baseUrl}${path}/mine`, {
        method,
        headers: json,
        body: method === 'PUT' ? JSON.stringify({ rating: 4 }) : undefined,
      });
      assert.equal(response.status, 401);
    });
  }

  test(`PUT a ${label} review with an invalid rating is a 400`, async () => {
    const response = await fetch(`${baseUrl}${path}/mine`, {
      method: 'PUT',
      headers: { ...asUser(1), ...json },
      body: JSON.stringify({ rating: 9 }),
    });
    assert.equal(response.status, 400);
    assert.match((await response.json()).error, /rating/);
  });

  test(`PUT a ${label} review with no body is a 400, not a 500`, async () => {
    const response = await fetch(`${baseUrl}${path}/mine`, {
      method: 'PUT',
      headers: asUser(1),
    });
    assert.equal(response.status, 400);
  });
}

for (const badId of ['abc', '0', '-3', '1.5']) {
  test(`issue reviews for id ${badId} are a 400`, async () => {
    const response = await fetch(`${baseUrl}/${badId}/reviews`);
    assert.equal(response.status, 400);
  });

  test(`series reviews for id ${badId} are a 400`, async () => {
    const response = await fetch(`${baseUrl}/volumes/${badId}/reviews`);
    assert.equal(response.status, 400);
  });
}

test('a page size over 50 is a 400', async () => {
  const response = await fetch(`${baseUrl}/42/reviews?limit=51`);
  assert.equal(response.status, 400);
});

test('a malformed session cookie on a public read is not a 500', async () => {
  const response = await fetch(`${baseUrl}/abc/reviews`, {
    headers: { cookie: 'panelhaus_session=%E0%A4%A' },
  });
  assert.equal(response.status, 400);
});

test('the ratings batch endpoint validates its ids', async () => {
  for (const query of ['', '?ids=', '?ids=1,x', '?type=series&ids=1']) {
    const response = await fetch(`${baseUrl}/ratings${query}`);
    assert.equal(response.status, 400, query);
  }
  const tooMany = Array.from({ length: 201 }, (_, index) => index + 1).join(',');
  const response = await fetch(`${baseUrl}/ratings?ids=${tooMany}`);
  assert.equal(response.status, 400);
});
