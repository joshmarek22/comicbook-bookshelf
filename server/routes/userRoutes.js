import express from 'express';

import { requireAuth } from '../controller/authController.js';
import {
  deleteUser,
  getUserById,
  updateUser,
} from '../controller/userController.js';

const router = express.Router();

// requireAuth runs per route, not through router.use: only a route sees
// req.params.id, and requireAuth needs it to refuse other users' accounts.
// Accounts are created through POST /api/v1/auth/register; there is no list.

// GET /api/v1/users/:id
router.get('/:id', requireAuth, getUserById);

// PATCH /api/v1/users/:id
router.patch('/:id', requireAuth, updateUser);

// DELETE /api/v1/users/:id
router.delete('/:id', requireAuth, deleteUser);

export default router;
