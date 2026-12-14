import pool from '../config/database.js';

const REVIEW_COLUMNS = `
  reviews.id, reviews.user_id, reviews.target_type, reviews.comic_vine_id,
  reviews.comic_vine_volume_id, reviews.title_snapshot, reviews.rating,
  reviews.story_rating, reviews.art_rating, reviews.body,
  reviews.contains_spoilers, reviews.created_at, reviews.updated_at
`;

const SUMMARY_COLUMNS = `
  COUNT(*)::int AS rating_count,
  ROUND(AVG(rating), 2)::float8 AS average_rating,
  COUNT(story_rating)::int AS story_count,
  ROUND(AVG(story_rating), 2)::float8 AS average_story,
  COUNT(art_rating)::int AS art_count,
  ROUND(AVG(art_rating), 2)::float8 AS average_art,
  COUNT(body)::int AS review_count,
  COUNT(*) FILTER (WHERE rating = 1)::int AS stars_1,
  COUNT(*) FILTER (WHERE rating = 2)::int AS stars_2,
  COUNT(*) FILTER (WHERE rating = 3)::int AS stars_3,
  COUNT(*) FILTER (WHERE rating = 4)::int AS stars_4,
  COUNT(*) FILTER (WHERE rating = 5)::int AS stars_5
`;

export async function findSummary(targetType, comicVineId) {
  const { rows } = await pool.query(`
    SELECT ${SUMMARY_COLUMNS}
    FROM reviews
    WHERE target_type = $1 AND comic_vine_id = $2
  `, [targetType, comicVineId]);

  return rows[0];
}

// Summaries for many targets at once; targets with no ratings are left out.
export async function findSummaries(targetType, comicVineIds) {
  if (comicVineIds.length === 0) return [];

  const { rows } = await pool.query(`
    SELECT comic_vine_id, ${SUMMARY_COLUMNS}
    FROM reviews
    WHERE target_type = $1 AND comic_vine_id = ANY($2::bigint[])
    GROUP BY comic_vine_id
  `, [targetType, comicVineIds]);

  return rows;
}

// Written reviews (rows with a body), newest first, with the reviewer's name.
export async function findReviews(targetType, comicVineId, {
  limit,
  offset,
  excludeUserId,
}) {
  const filter = `
    WHERE reviews.target_type = $1
      AND reviews.comic_vine_id = $2
      AND reviews.body IS NOT NULL
      AND ($3::bigint IS NULL OR reviews.user_id <> $3::bigint)
  `;
  const filterValues = [targetType, comicVineId, excludeUserId ?? null];

  const [page, count] = await Promise.all([
    pool.query(`
      SELECT ${REVIEW_COLUMNS}, users.name AS user_name
      FROM reviews
      JOIN users ON users.id = reviews.user_id
      ${filter}
      ORDER BY reviews.created_at DESC, reviews.id DESC
      LIMIT $4 OFFSET $5
    `, [...filterValues, limit, offset]),
    pool.query(`SELECT COUNT(*)::int AS total FROM reviews ${filter}`, filterValues),
  ]);

  return {
    reviews: page.rows,
    total: count.rows[0].total,
  };
}

export async function findUserReview(userId, targetType, comicVineId) {
  const { rows } = await pool.query(`
    SELECT ${REVIEW_COLUMNS}, users.name AS user_name
    FROM reviews
    JOIN users ON users.id = reviews.user_id
    WHERE reviews.user_id = $1
      AND reviews.target_type = $2
      AND reviews.comic_vine_id = $3
  `, [userId, targetType, comicVineId]);

  return rows[0] ?? null;
}

export async function upsertReview(userId, targetType, comicVineId, {
  rating,
  storyRating,
  artRating,
  body,
  containsSpoilers,
  title,
  volumeId,
}) {
  const { rows } = await pool.query(`
    WITH saved AS (
      INSERT INTO reviews (
        user_id, target_type, comic_vine_id, comic_vine_volume_id,
        title_snapshot, rating, story_rating, art_rating, body,
        contains_spoilers
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT ON CONSTRAINT reviews_one_per_user_per_target DO UPDATE
        SET comic_vine_volume_id = COALESCE(
              EXCLUDED.comic_vine_volume_id,
              reviews.comic_vine_volume_id
            ),
            title_snapshot = COALESCE(EXCLUDED.title_snapshot, reviews.title_snapshot),
            rating = EXCLUDED.rating,
            story_rating = EXCLUDED.story_rating,
            art_rating = EXCLUDED.art_rating,
            body = EXCLUDED.body,
            contains_spoilers = EXCLUDED.contains_spoilers
      RETURNING ${REVIEW_COLUMNS}, (xmax = 0) AS was_created
    )
    SELECT saved.*, users.name AS user_name
    FROM saved
    JOIN users ON users.id = saved.user_id
  `, [
    userId,
    targetType,
    comicVineId,
    volumeId ?? null,
    title ?? null,
    rating,
    storyRating ?? null,
    artRating ?? null,
    body ?? null,
    containsSpoilers ?? false,
  ]);

  return rows[0];
}

export async function removeReview(userId, targetType, comicVineId) {
  const { rowCount } = await pool.query(`
    DELETE FROM reviews
    WHERE user_id = $1 AND target_type = $2 AND comic_vine_id = $3
  `, [userId, targetType, comicVineId]);

  return rowCount > 0;
}
