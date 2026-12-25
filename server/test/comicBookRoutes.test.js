import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import express from 'express';

import comicBookRoutes from '../routes/comicBookRoutes.js';

let server;
let baseUrl;
const originalFetch = globalThis.fetch;
const originalApiKey = process.env.COMIC_VINE_API_KEY;

before(async () => {
  process.env.COMIC_VINE_API_KEY = 'test-key';
  const app = express();
  app.use('/api/v1/comics', comicBookRoutes);
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/comics`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  globalThis.fetch = originalFetch;
  if (originalApiKey === undefined) delete process.env.COMIC_VINE_API_KEY;
  else process.env.COMIC_VINE_API_KEY = originalApiKey;
});

for (const query of ['', '?ids=', '?ids=1,x', '?ids=0', '?ids=1.5']) {
  test(`writer lookup rejects invalid ids ${query}`, async () => {
    const response = await fetch(`${baseUrl}/volumes/writers${query}`);
    assert.equal(response.status, 400);
  });
}

test('writer lookup returns first-issue writers for valid volume ids', async () => {
  globalThis.fetch = async (url) => {
    if (new URL(url).origin === new URL(baseUrl).origin) return originalFetch(url);

    const { pathname } = new URL(url);
    const volumeId = pathname.match(/volume\/4050-(\d+)/)?.[1];
    if (volumeId) {
      return new Response(JSON.stringify({
        status_code: 1,
        results: { first_issue: { id: Number(volumeId) + 1000 } },
      }));
    }

    const issueId = pathname.match(/issue\/4000-(\d+)/)?.[1];
    if (issueId) {
      return new Response(JSON.stringify({
        status_code: 1,
        results: {
          person_credits: [
            { name: `Writer ${issueId}`, role: 'writer' },
            { name: 'Artist One', role: 'artist' },
          ],
        },
      }));
    }

    throw new Error(`Unexpected Comic Vine path: ${pathname}`);
  };

  const response = await fetch(`${baseUrl}/volumes/writers?ids=920001,920002`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    results: [
      { id: 920001, writers: ['Writer 921001'] },
      { id: 920002, writers: ['Writer 921002'] },
    ],
  });
});
