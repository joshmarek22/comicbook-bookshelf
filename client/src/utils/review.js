export const MAX_REVIEW_LENGTH = 5000

export const EMPTY_SUMMARY = {
  ratingCount: 0,
  averageRating: null,
  storyCount: 0,
  averageStory: null,
  artCount: 0,
  averageArt: null,
  reviewCount: 0,
  distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
}

// API path for the reviews of an issue or a series.
export function reviewsPath(targetType, targetId) {
  const id = encodeURIComponent(targetId)
  if (targetType === 'volume') return `/api/v1/comics/volumes/${id}/reviews`
  if (targetType === 'issue') return `/api/v1/comics/${id}/reviews`
  throw new Error(`Unknown review target ${targetType}`)
}

// "4.2", or "–" when nothing has been rated yet.
export function formatAverage(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(1) : '–'
}

export function ratingCountLabel(count) {
  const n = count ?? 0
  return `${n.toLocaleString('en-US')} ${n === 1 ? 'rating' : 'ratings'}`
}

// A blank form, or the reader's saved review ready to edit.
export function toDraft(review) {
  return {
    rating: review?.rating ?? null,
    storyRating: review?.storyRating ?? null,
    artRating: review?.artRating ?? null,
    body: review?.body ?? '',
    containsSpoilers: review?.containsSpoilers ?? false,
  }
}

// Same rules as the server; returns an error message or ''.
export function validateDraft(draft) {
  if (!isStar(draft.rating)) return 'Pick a star rating.'
  if (draft.storyRating != null && !isStar(draft.storyRating)) return 'Story must be 1 to 5 stars.'
  if (draft.artRating != null && !isStar(draft.artRating)) return 'Art must be 1 to 5 stars.'
  if ((draft.body ?? '').trim().length > MAX_REVIEW_LENGTH) {
    return `Reviews can be up to ${MAX_REVIEW_LENGTH.toLocaleString('en-US')} characters.`
  }
  return ''
}

// The PUT body for a draft. `extra` carries title and volumeId snapshots.
export function toReviewBody(draft, extra = {}) {
  const body = (draft.body ?? '').trim() || null
  const payload = {
    rating: draft.rating,
    storyRating: draft.storyRating ?? null,
    artRating: draft.artRating ?? null,
    body,
    containsSpoilers: body ? Boolean(draft.containsSpoilers) : false,
  }
  if (extra.title) payload.title = extra.title
  if (extra.volumeId != null) payload.volumeId = Number(extra.volumeId)
  return payload
}

function isStar(value) {
  return Number.isInteger(value) && value >= 1 && value <= 5
}
