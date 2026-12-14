import express from 'express';

import { optionalAuth, requireAuth } from '../controller/authController.js';
import { createReviewHandlers } from '../controller/reviewController.js';

// One router per target type. The path params are comicId and volumeId,
// never id or userId: requireAuth treats those as account ids.
export function createReviewRoutes(targetType) {
  const { getReviews, putMyReview, deleteMyReview } = createReviewHandlers(targetType);
  const router = express.Router({ mergeParams: true });

  // GET .../reviews?limit=10&offset=0
  router.get('/', optionalAuth, getReviews);

  // PUT .../reviews/mine
  router.put('/mine', requireAuth, putMyReview);

  // DELETE .../reviews/mine
  router.delete('/mine', requireAuth, deleteMyReview);

  return router;
}

// Mounts both review routers on an app or router.
export function mountReviewRoutes(app) {
  app.use('/api/v1/comics/volumes/:volumeId/reviews', createReviewRoutes('volume'));
  app.use('/api/v1/comics/:comicId/reviews', createReviewRoutes('issue'));
}
