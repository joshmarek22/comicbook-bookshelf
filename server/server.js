import express from 'express';

import authRoutes from './routes/authRoutes.js';
import comicBookRoutes from './routes/comicBookRoutes.js';
import errorHandler from './middleware/errorHandler.js';
import readingListRoutes from './routes/readingListRoutes.js';
import { mountReviewRoutes } from './routes/reviewRoutes.js';
import userRoutes from './routes/userRoutes.js';

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use('/api/v1/auth', authRoutes);
mountReviewRoutes(app);
app.use('/api/v1/comics', comicBookRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/users/:userId/reading-list', readingListRoutes);
app.use(errorHandler);

app.listen(port, () => {
  console.log(`API listening on port ${port}`);
});
