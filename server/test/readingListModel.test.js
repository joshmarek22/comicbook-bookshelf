import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';

// Runs against a real database, only when TEST_DATABASE_URL is set.
// The schema is applied to it first. Never point this at production data.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe('reading list model', { skip: !testDatabaseUrl && 'TEST_DATABASE_URL is not set' }, () => {
  let pool;
  let model;
  let userId;

  before(async () => {
    process.env.DATABASE_URL = testDatabaseUrl;
    ({ default: pool } = await import('../config/database.js'));
    model = await import('../models/readingListModel.js');

    const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
    await pool.query(schema);

    const { rows } = await pool.query(`
      INSERT INTO users (email, password_hash, name)
      VALUES ($1, 'x', 'Reader Test')
      RETURNING id
    `, [`reader.${Date.now()}@example.test`]);
    userId = Number(rows[0].id);
  });

  after(async () => {
    if (!pool) return;
    await pool.query('DELETE FROM users WHERE id = $1', [userId]);
    await pool.end();
  });

  test('a status change matches the Comic Vine id, never another item\'s row id', async () => {
    const other = await model.addItem(userId, { comicVineComicId: 9_000_000_001 });
    const collidingId = Number(other.id);
    const target = await model.addItem(userId, { comicVineComicId: collidingId });

    const updated = await model.updateStatus(userId, collidingId, 'finished');
    assert.equal(updated.id, target.id);

    const items = await model.findByUserId(userId);
    assert.equal(items.find(({ id }) => id === other.id).status, 'want_to_read');
    assert.equal(items.find(({ id }) => id === target.id).status, 'finished');
  });

  test('a row id alone does not match an item', async () => {
    const item = await model.addItem(userId, { comicVineComicId: 9_000_000_002 });
    assert.equal(await model.updateStatus(userId, Number(item.id), 'reading'), null);
  });
});
