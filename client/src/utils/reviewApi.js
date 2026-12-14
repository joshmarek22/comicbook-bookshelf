import { readJson } from './http.js'
import { reviewsPath } from './review.js'

export const REVIEW_PAGE_SIZE = 10

// { summary, mine, reviews, total, limit, offset }
export async function fetchReviews({ targetType, targetId, offset = 0, signal }) {
  const response = await fetch(
    `${reviewsPath(targetType, targetId)}?limit=${REVIEW_PAGE_SIZE}&offset=${offset}`,
    { credentials: 'include', cache: 'no-store', signal },
  )
  return readJson(response, 'Unable to load ratings')
}

// Creates or replaces the signed-in reader's review. Resolves to { review, summary }.
export async function saveReview({ targetType, targetId, body }) {
  const response = await fetch(`${reviewsPath(targetType, targetId)}/mine`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  })
  return readJson(response, 'Unable to save your rating')
}

// Deletes the signed-in reader's review. A 404 means it was already gone.
export async function deleteReview({ targetType, targetId }) {
  const response = await fetch(`${reviewsPath(targetType, targetId)}/mine`, {
    method: 'DELETE',
    credentials: 'include',
  })
  if (!response.ok && response.status !== 404) {
    await readJson(response, 'Unable to delete your rating')
  }
}

// Rating summaries keyed by Comic Vine id; unrated ids are left out.
export async function fetchRatingSummaries({ targetType = 'issue', ids, signal }) {
  if (ids.length === 0) return {}
  const response = await fetch(
    `/api/v1/comics/ratings?type=${targetType}&ids=${ids.map(encodeURIComponent).join(',')}`,
    { cache: 'no-store', signal },
  )
  return readJson(response, 'Unable to load ratings')
}
