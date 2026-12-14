import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.AUTH_SECRET ||= 'test-secret';

const {
  parseReviewInput,
  toReviewJson,
  toSummaryJson,
} = await import('../controller/reviewController.js');

test('accepts a rating on its own and fills the defaults', () => {
  assert.deepEqual(parseReviewInput({ rating: 4 }, 'issue'), {
    value: {
      rating: 4,
      storyRating: null,
      artRating: null,
      body: null,
      containsSpoilers: false,
      title: undefined,
      volumeId: undefined,
    },
  });
});

test('accepts a full issue review', () => {
  const { value } = parseReviewInput({
    rating: 5,
    storyRating: 5,
    artRating: 3,
    body: '  Loved it.  ',
    containsSpoilers: true,
    title: ' Saga #1 ',
    volumeId: 9,
  }, 'issue');
  assert.deepEqual(value, {
    rating: 5,
    storyRating: 5,
    artRating: 3,
    body: 'Loved it.',
    containsSpoilers: true,
    title: 'Saga #1',
    volumeId: 9,
  });
});

for (const rating of [0, 6, 3.5, '4', true]) {
  test(`refuses rating ${JSON.stringify(rating)}`, () => {
    assert.match(parseReviewInput({ rating }, 'issue').error, /rating must be/);
  });
}

test('requires a rating', () => {
  assert.equal(parseReviewInput({ body: 'Text only' }, 'issue').error, 'rating is required');
  assert.equal(parseReviewInput({ rating: null }, 'issue').error, 'rating is required');
});

test('refuses a body that is not an object', () => {
  assert.ok(parseReviewInput(null, 'issue').error);
  assert.ok(parseReviewInput([], 'issue').error);
});

test('allows Story and Art to be null or left out, but not out of range', () => {
  assert.equal(parseReviewInput({ rating: 3, storyRating: null }, 'issue').value.storyRating, null);
  assert.match(parseReviewInput({ rating: 3, artRating: 0 }, 'issue').error, /artRating/);
  assert.match(parseReviewInput({ rating: 3, storyRating: 6 }, 'issue').error, /storyRating/);
});

test('turns an empty or blank body into null and drops the spoiler flag', () => {
  for (const body of ['', '   ', null]) {
    const { value } = parseReviewInput({ rating: 3, body, containsSpoilers: true }, 'issue');
    assert.equal(value.body, null);
    assert.equal(value.containsSpoilers, false);
  }
});

test('limits the body to 5000 characters', () => {
  assert.ok(parseReviewInput({ rating: 3, body: 'x'.repeat(5000) }, 'issue').value);
  assert.match(parseReviewInput({ rating: 3, body: 'x'.repeat(5001) }, 'issue').error, /5000/);
});

test('refuses a non-string body and a non-boolean spoiler flag', () => {
  assert.match(parseReviewInput({ rating: 3, body: 12 }, 'issue').error, /body must be a string/);
  assert.match(
    parseReviewInput({ rating: 3, body: 'x', containsSpoilers: 'yes' }, 'issue').error,
    /containsSpoilers/,
  );
});

test('refuses a blank title', () => {
  assert.match(parseReviewInput({ rating: 3, title: ' ' }, 'issue').error, /title/);
});

test('allows volumeId only on issue reviews', () => {
  assert.match(parseReviewInput({ rating: 3, volumeId: 9 }, 'volume').error, /only allowed on issue/);
  assert.match(parseReviewInput({ rating: 3, volumeId: '9' }, 'issue').error, /positive integer/);
});

test('summary of a target with no ratings has zero counts and null averages', () => {
  assert.deepEqual(toSummaryJson(undefined), {
    ratingCount: 0,
    averageRating: null,
    storyCount: 0,
    averageStory: null,
    artCount: 0,
    averageArt: null,
    reviewCount: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });
});

test('review JSON names the reviewer without their email', () => {
  const json = toReviewJson({
    id: '17',
    user_id: '2',
    user_name: 'Kamala Khan',
    email: 'kamala.khan@example.com',
    rating: 5,
    story_rating: null,
    art_rating: 4,
    body: 'Great',
    contains_spoilers: false,
    created_at: 'c',
    updated_at: 'u',
  });
  assert.deepEqual(json.user, { id: '2', name: 'Kamala Khan' });
  assert.equal(JSON.stringify(json).includes('example.com'), false);
});
