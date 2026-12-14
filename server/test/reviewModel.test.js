import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';

// Runs against a real database, only when TEST_DATABASE_URL is set, e.g.
// TEST_DATABASE_URL=postgres://localhost:5432/panelhaus_test PGSSL=false npm test
// The schema is applied to it first. Never point this at production data.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe('reviews model', { skip: !testDatabaseUrl && 'TEST_DATABASE_URL is not set' }, () => {
  let pool;
  let model;
  let alice;
  let bob;

  before(async () => {
    process.env.DATABASE_URL = testDatabaseUrl;
    ({ default: pool } = await import('../config/database.js'));
    model = await import('../models/reviewModel.js');

    const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
    await pool.query(schema);

    const stamp = Date.now();
    const { rows } = await pool.query(`
      INSERT INTO users (email, password_hash, name)
      VALUES ($1, 'x', 'Alice Test'), ($2, 'x', 'Bob Test')
      RETURNING id
    `, [`alice.${stamp}@example.test`, `bob.${stamp}@example.test`]);
    [alice, bob] = rows.map(({ id }) => Number(id));
  });

  after(async () => {
    if (!pool) return;
    await pool.query('DELETE FROM users WHERE id = ANY($1::bigint[])', [[alice, bob]]);
    await pool.end();
  });

  // Ids far above real Comic Vine ids, so tests never touch real ratings.
  const ISSUE = 9_000_000_001;
  const VOLUME = 9_000_000_001;
  const OTHER_ISSUE = 9_000_000_002;

  test('a second save updates the same row', async () => {
    const first = await model.upsertReview(alice, 'issue', ISSUE, { rating: 4, title: 'Test #1' });
    assert.equal(first.was_created, true);
    assert.equal(first.user_name, 'Alice Test');

    const second = await model.upsertReview(alice, 'issue', ISSUE, { rating: 5, storyRating: 5 });
    assert.equal(second.was_created, false);
    assert.equal(second.id, first.id);
    assert.equal(second.rating, 5);
    assert.equal(second.title_snapshot, 'Test #1', 'a save without a title keeps the old one');

    const { rows } = await pool.query(
      'SELECT COUNT(*)::int AS n FROM reviews WHERE user_id = $1 AND comic_vine_id = $2',
      [alice, ISSUE],
    );
    assert.equal(rows[0].n, 1);
  });

  test('an issue and a series with the same id are separate targets', async () => {
    await model.upsertReview(alice, 'volume', VOLUME, { rating: 2 });
    const issue = await model.findUserReview(alice, 'issue', ISSUE);
    const volume = await model.findUserReview(alice, 'volume', VOLUME);
    assert.equal(issue.rating, 5);
    assert.equal(volume.rating, 2);
  });

  test('the summary averages ratings and ignores missing sub-scores', async () => {
    await model.upsertReview(bob, 'issue', ISSUE, {
      rating: 2,
      artRating: 3,
      body: 'Not for me',
      containsSpoilers: true,
    });
    const summary = await model.findSummary('issue', ISSUE);
    assert.equal(summary.rating_count, 2);
    assert.equal(summary.average_rating, 3.5);
    assert.equal(summary.story_count, 1);
    assert.equal(summary.average_story, 5);
    assert.equal(summary.art_count, 1);
    assert.equal(summary.average_art, 3);
    assert.equal(summary.review_count, 1);
    assert.equal(summary.stars_2 + summary.stars_5, 2);
  });

  test('a target with no ratings has a zero count and null averages', async () => {
    const summary = await model.findSummary('issue', OTHER_ISSUE);
    assert.equal(summary.rating_count, 0);
    assert.equal(summary.average_rating, null);
  });

  test('the review list leaves out ratings without text and the reader\'s own review', async () => {
    const forAlice = await model.findReviews('issue', ISSUE, { limit: 10, offset: 0, excludeUserId: alice });
    assert.equal(forAlice.total, 1);
    assert.equal(forAlice.reviews[0].user_name, 'Bob Test');
    assert.equal('email' in forAlice.reviews[0], false);

    const forBob = await model.findReviews('issue', ISSUE, { limit: 10, offset: 0, excludeUserId: bob });
    assert.equal(forBob.total, 0, "Alice's rating has no text");
  });

  test('batch summaries cover only rated targets', async () => {
    const rows = await model.findSummaries('issue', [ISSUE, OTHER_ISSUE]);
    assert.equal(rows.length, 1);
    assert.equal(Number(rows[0].comic_vine_id), ISSUE);
  });

  test('the table refuses out-of-range ratings and spoilers without text', async () => {
    await assert.rejects(model.upsertReview(bob, 'issue', OTHER_ISSUE, { rating: 6 }), { code: '23514' });
    await assert.rejects(model.upsertReview(bob, 'issue', OTHER_ISSUE, { rating: 0 }), { code: '23514' });
    await assert.rejects(
      model.upsertReview(bob, 'issue', OTHER_ISSUE, { rating: 3, containsSpoilers: true }),
      { code: '23514' },
    );
  });

  test('removing a review reports whether there was one', async () => {
    assert.equal(await model.removeReview(alice, 'volume', VOLUME), true);
    assert.equal(await model.removeReview(alice, 'volume', VOLUME), false);
  });

  test('deleting a user deletes their reviews', async () => {
    await pool.query('DELETE FROM users WHERE id = $1', [bob]);
    const summary = await model.findSummary('issue', ISSUE);
    assert.equal(summary.rating_count, 1);
  });
});
