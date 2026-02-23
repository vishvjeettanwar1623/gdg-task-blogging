const express = require('express');
const router = express.Router();
const prisma = require('../db');
const authMiddleware = require('../middleware/auth');
const { requireAdmin } = require('../middleware/role');

// All routes below require a valid JWT
router.use(authMiddleware);

// Creates a new post for the logged-in user's tenant
router.post('/', async (req, res) => {
  const { title, content } = req.body;

  if (!title || !content) {
    return res.status(400).json({ error: 'title and content are required' });
  }

  try {
    const post = await prisma.post.create({
      data: {
        title,
        content,
        authorId: req.user.userId,
        tenantId: req.user.tenantId,
      },
    });
    res.status(201).json(post);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create post' });
  }
});

// Returns all non-deleted posts for the current tenant, newest first
router.get('/', async (req, res) => {
  const { page = 1, limit = 10, authorId } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  // Build optional author filter
  const authorFilter = authorId ? { authorId: Number(authorId) } : {};

  try {
    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where: {
          tenantId: req.user.tenantId,
          deletedAt: null,
          ...authorFilter,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: Number(limit),
      }),
      prisma.post.count({
        where: {
          tenantId: req.user.tenantId,
          deletedAt: null,
          ...authorFilter,
        },
      }),
    ]);

    res.json({ data: posts, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

// Updates a post — MEMBER can only edit their own, ADMIN can edit any in their tenant
router.put('/:id', async (req, res) => {
  const postId = Number(req.params.id);
  const { title, content } = req.body;

  try {
    // Find the post in this tenant that isn't deleted
    const post = await prisma.post.findFirst({
      where: { id: postId, tenantId: req.user.tenantId, deletedAt: null },
    });

    if (!post) {
      return res.status(404).json({ error: 'post not found' });
    }

    // MEMBER can only edit their own post
    if (req.user.role === 'MEMBER' && post.authorId !== req.user.userId) {
      return res.status(403).json({ error: 'you can only edit your own posts' });
    }

    const updated = await prisma.post.update({
      where: { id: postId },
      data: {
        ...(title && { title }),
        ...(content && { content }),
      },
    });

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update post' });
  }
});

// Soft-deletes a post — ADMIN only
router.delete('/:id', requireAdmin, async (req, res) => {
  const postId = Number(req.params.id);

  try {
    // Find the post in this tenant that isn't already deleted
    const post = await prisma.post.findFirst({
      where: { id: postId, tenantId: req.user.tenantId, deletedAt: null },
    });

    if (!post) {
      return res.status(404).json({ error: 'post not found' });
    }

    // Soft delete: set deletedAt instead of removing the row
    await prisma.post.update({
      where: { id: postId },
      data: { deletedAt: new Date() },
    });

    res.json({ message: 'post deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete post' });
  }
});

module.exports = router;
