const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../db');

// Registers a new user under a specific tenant
router.post('/register', async (req, res) => {
  const { email, password, tenantId, role } = req.body;

  if (!email || !password || !tenantId) {
    return res.status(400).json({ error: 'email, password, and tenantId are required' });
  }

  try {
    // Check if tenant exists
    const tenant = await prisma.tenant.findUnique({ where: { id: Number(tenantId) } });
    if (!tenant) {
      return res.status(400).json({ error: 'tenant not found' });
    }

    // Hash the password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create the user
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        tenantId: Number(tenantId),
        role: role === 'ADMIN' ? 'ADMIN' : 'MEMBER',
      },
    });

    // Return user without passwordHash
    const { passwordHash: _, ...userWithoutPassword } = user;
    res.status(201).json(userWithoutPassword);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(400).json({ error: 'email already exists in this tenant' });
    }
    res.status(500).json({ error: 'Failed to register user' });
  }
});

// Logs in a user and returns a JWT token
router.post('/login', async (req, res) => {
  const { email, password, tenantId } = req.body;

  if (!email || !password || !tenantId) {
    return res.status(400).json({ error: 'email, password, and tenantId are required' });
  }

  try {
    // Find user by email AND tenantId
    const user = await prisma.user.findUnique({
      where: { email_tenantId: { email, tenantId: Number(tenantId) } },
    });

    if (!user) {
      return res.status(401).json({ error: 'invalid credentials' });
    }

    // Compare password
    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ error: 'invalid credentials' });
    }

    // Sign JWT with userId, tenantId, role — expires in 7 days
    const token = jwt.sign(
      { userId: user.id, tenantId: user.tenantId, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: 'Failed to login' });
  }
});

module.exports = router;
