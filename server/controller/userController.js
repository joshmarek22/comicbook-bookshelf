import {
  findById,
  remove,
  update,
} from '../models/userModel.js';

// GET /api/v1/users/:id
export async function getUserById(req, res) {
  const id = getUserId(req, res);
  if (id === null) return;

  const user = await findById(id);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  return res.json(user);
}

// PATCH /api/v1/users/:id
export async function updateUser(req, res) {
  const id = getUserId(req, res);
  if (id === null) return;

  const { name, email } = req.body ?? {};
  if (name !== undefined && !isNonBlankString(name)) {
    return res.status(400).json({ error: 'name must be a non-empty string' });
  }
  if (email !== undefined && !isNonBlankString(email)) {
    return res.status(400).json({ error: 'email must be a non-empty string' });
  }
  if (name === undefined && email === undefined) {
    return res.status(400).json({ error: 'name or email is required' });
  }

  let user;
  try {
    user = await update(id, {
      name: name?.trim(),
      email: email?.trim().toLowerCase(),
    });
  } catch (error) {
    if (error?.code === '23505') {
      return res.status(409).json({ error: 'An account with that email already exists' });
    }
    throw error;
  }
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  return res.json(user);
}

// DELETE /api/v1/users/:id
export async function deleteUser(req, res) {
  const id = getUserId(req, res);
  if (id === null) return;

  const deleted = await remove(id);
  if (!deleted) {
    return res.status(404).json({ error: 'User not found' });
  }

  return res.status(204).send();
}

function getUserId(req, res) {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id < 1) {
    res.status(400).json({ error: 'User id must be a positive integer' });
    return null;
  }

  return id;
}

function isNonBlankString(value) {
  return typeof value === 'string' && value.trim() !== '';
}