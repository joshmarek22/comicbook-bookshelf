import assert from 'node:assert/strict'
import test from 'node:test'
import {
  formatAverage,
  ratingCountLabel,
  reviewsPath,
  toDraft,
  toReviewBody,
  validateDraft,
} from './review.js'

test('builds the reviews path for issues and series', () => {
  assert.equal(reviewsPath('issue', 42), '/api/v1/comics/42/reviews')
  assert.equal(reviewsPath('volume', '9'), '/api/v1/comics/volumes/9/reviews')
  assert.throws(() => reviewsPath('creator', 1))
})

test('formats averages to one decimal, with a dash when unrated', () => {
  assert.equal(formatAverage(4.21), '4.2')
  assert.equal(formatAverage(5), '5.0')
  assert.equal(formatAverage(null), '–')
  assert.equal(formatAverage(undefined), '–')
})

test('labels rating counts', () => {
  assert.equal(ratingCountLabel(0), '0 ratings')
  assert.equal(ratingCountLabel(1), '1 rating')
  assert.equal(ratingCountLabel(1234), '1,234 ratings')
})

test('turns a saved review into a draft, and nothing into a blank one', () => {
  assert.deepEqual(toDraft(null), {
    rating: null, storyRating: null, artRating: null, body: '', containsSpoilers: false,
  })
  assert.deepEqual(
    toDraft({ rating: 4, storyRating: 5, artRating: null, body: 'Good', containsSpoilers: true }),
    { rating: 4, storyRating: 5, artRating: null, body: 'Good', containsSpoilers: true },
  )
})

test('validates a draft like the server does', () => {
  assert.equal(validateDraft(toDraft(null)), 'Pick a star rating.')
  assert.equal(validateDraft({ ...toDraft(null), rating: 3 }), '')
  assert.match(validateDraft({ ...toDraft(null), rating: 3, artRating: 7 }), /Art/)
  assert.match(validateDraft({ ...toDraft(null), rating: 3, body: 'x'.repeat(5001) }), /5,000/)
  assert.equal(validateDraft({ ...toDraft(null), rating: 3, body: ` ${'x'.repeat(5000)} ` }), '')
})

test('builds the save body, trimming text and dropping spoilers without text', () => {
  assert.deepEqual(
    toReviewBody({ rating: 4, storyRating: null, artRating: 2, body: '  ', containsSpoilers: true }),
    { rating: 4, storyRating: null, artRating: 2, body: null, containsSpoilers: false },
  )
  assert.deepEqual(
    toReviewBody(
      { rating: 5, storyRating: 5, artRating: null, body: ' Wow ', containsSpoilers: true },
      { title: 'Saga #1', volumeId: '9' },
    ),
    { rating: 5, storyRating: 5, artRating: null, body: 'Wow', containsSpoilers: true, title: 'Saga #1', volumeId: 9 },
  )
})
