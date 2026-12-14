import {
  findReviews,
  findSummaries,
  findSummary,
  findUserReview,
  removeReview,
  upsertReview,
} from '../models/reviewModel.js';

export const TARGET_TYPES = new Set(['issue', 'volume']);
export const MAX_BODY_LENGTH = 5000;
export const MAX_TITLE_LENGTH = 300;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;
const MAX_BATCH_IDS = 200;

// Route handlers for one target type: mounted once for issues
// (/comics/:comicId/reviews) and once for series (/comics/volumes/:volumeId/reviews).
export function createReviewHandlers(targetType) {
  if (!TARGET_TYPES.has(targetType)) throw new Error(`Unknown review target ${targetType}`);
  const paramName = targetType === 'issue' ? 'comicId' : 'volumeId';
  const label = targetType === 'issue' ? 'Comic id' : 'Volume id';

  function getTargetId(req, res) {
    return getPositiveInteger(req.params[paramName], res, label);
  }

  // GET .../reviews?limit=10&offset=0
  async function getReviews(req, res) {
    const comicVineId = getTargetId(req, res);
    if (comicVineId === null) return;

    const limit = getBoundedInteger(req.query.limit, DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE, res, 'limit');
    if (limit === null) return;
    const offset = getBoundedInteger(req.query.offset, 0, 0, Number.MAX_SAFE_INTEGER, res, 'offset');
    if (offset === null) return;

    const userId = req.user?.id ?? null;
    const [summary, page, mine] = await Promise.all([
      findSummary(targetType, comicVineId),
      findReviews(targetType, comicVineId, { limit, offset, excludeUserId: userId }),
      userId === null ? null : findUserReview(userId, targetType, comicVineId),
    ]);

    return res.json({
      summary: toSummaryJson(summary),
      mine: mine ? toReviewJson(mine) : null,
      reviews: page.reviews.map(toReviewJson),
      total: page.total,
      limit,
      offset,
    });
  }

  // PUT .../reviews/mine
  async function putMyReview(req, res) {
    const comicVineId = getTargetId(req, res);
    if (comicVineId === null) return;

    const parsed = parseReviewInput(req.body ?? {}, targetType);
    if (parsed.error) return res.status(400).json({ error: parsed.error });

    const review = await upsertReview(req.user.id, targetType, comicVineId, parsed.value);
    const summary = await findSummary(targetType, comicVineId);

    return res.status(review.was_created ? 201 : 200).json({
      review: toReviewJson(review),
      summary: toSummaryJson(summary),
    });
  }

  // DELETE .../reviews/mine
  async function deleteMyReview(req, res) {
    const comicVineId = getTargetId(req, res);
    if (comicVineId === null) return;

    const deleted = await removeReview(req.user.id, targetType, comicVineId);
    if (!deleted) return res.status(404).json({ error: 'You have not rated this yet' });

    return res.status(204).send();
  }

  return { getReviews, putMyReview, deleteMyReview };
}

// GET /api/v1/comics/ratings?type=issue&ids=1,2,3
export async function getRatingSummaries(req, res) {
  const targetType = req.query.type ?? 'issue';
  if (!TARGET_TYPES.has(targetType)) {
    return res.status(400).json({ error: 'type must be issue or volume' });
  }

  const rawIds = typeof req.query.ids === 'string' ? req.query.ids.split(',') : [];
  if (rawIds.length === 0 || rawIds.length > MAX_BATCH_IDS) {
    return res.status(400).json({ error: `ids must list between 1 and ${MAX_BATCH_IDS} ids` });
  }

  const ids = [];
  for (const rawId of rawIds) {
    const id = getPositiveInteger(rawId.trim(), res, 'Each id');
    if (id === null) return;
    ids.push(id);
  }

  const rows = await findSummaries(targetType, [...new Set(ids)]);
  return res.json(Object.fromEntries(
    rows.map((row) => [String(row.comic_vine_id), toSummaryJson(row)]),
  ));
}

// Validates a PUT body. Returns { value } with normalized fields, or { error }.
export function parseReviewInput(body, targetType) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object' };
  }

  if (body.rating === undefined || body.rating === null) {
    return { error: 'rating is required' };
  }
  if (!isStarValue(body.rating)) return { error: 'rating must be a whole number from 1 to 5' };

  for (const field of ['storyRating', 'artRating']) {
    const value = body[field];
    if (value !== undefined && value !== null && !isStarValue(value)) {
      return { error: `${field} must be a whole number from 1 to 5, or null` };
    }
  }

  let text = null;
  if (body.body !== undefined && body.body !== null) {
    if (typeof body.body !== 'string') return { error: 'body must be a string' };
    text = body.body.trim() || null;
    if (text && text.length > MAX_BODY_LENGTH) {
      return { error: `body must be ${MAX_BODY_LENGTH} characters or fewer` };
    }
  }

  if (body.containsSpoilers !== undefined && typeof body.containsSpoilers !== 'boolean') {
    return { error: 'containsSpoilers must be true or false' };
  }

  let title;
  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim() === '') {
      return { error: 'title must be a non-empty string' };
    }
    title = body.title.trim();
    if (title.length > MAX_TITLE_LENGTH) {
      return { error: `title must be ${MAX_TITLE_LENGTH} characters or fewer` };
    }
  }

  let volumeId;
  if (body.volumeId !== undefined && body.volumeId !== null) {
    if (targetType !== 'issue') return { error: 'volumeId is only allowed on issue reviews' };
    if (!Number.isSafeInteger(body.volumeId) || body.volumeId < 1) {
      return { error: 'volumeId must be a positive integer' };
    }
    volumeId = body.volumeId;
  }

  return {
    value: {
      rating: body.rating,
      storyRating: body.storyRating ?? null,
      artRating: body.artRating ?? null,
      body: text,
      containsSpoilers: text ? (body.containsSpoilers ?? false) : false,
      title,
      volumeId,
    },
  };
}

export function toReviewJson(row) {
  return {
    id: String(row.id),
    user: { id: String(row.user_id), name: row.user_name },
    rating: row.rating,
    storyRating: row.story_rating,
    artRating: row.art_rating,
    body: row.body,
    containsSpoilers: row.contains_spoilers,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toSummaryJson(row) {
  return {
    ratingCount: row?.rating_count ?? 0,
    averageRating: row?.average_rating ?? null,
    storyCount: row?.story_count ?? 0,
    averageStory: row?.average_story ?? null,
    artCount: row?.art_count ?? 0,
    averageArt: row?.average_art ?? null,
    reviewCount: row?.review_count ?? 0,
    distribution: {
      1: row?.stars_1 ?? 0,
      2: row?.stars_2 ?? 0,
      3: row?.stars_3 ?? 0,
      4: row?.stars_4 ?? 0,
      5: row?.stars_5 ?? 0,
    },
  };
}

function isStarValue(value) {
  return Number.isInteger(value) && value >= 1 && value <= 5;
}

function getPositiveInteger(value, res, label) {
  const number = Number(value);
  if (value === '' || !Number.isSafeInteger(number) || number < 1) {
    res.status(400).json({ error: `${label} must be a positive integer` });
    return null;
  }
  return number;
}

function getBoundedInteger(value, fallback, minimum, maximum, res, label) {
  if (value === undefined) return fallback;
  const number = Number(value);
  if (value === '' || !Number.isSafeInteger(number) || number < minimum || number > maximum) {
    res.status(400).json({ error: `${label} must be an integer from ${minimum} to ${maximum}` });
    return null;
  }
  return number;
}
