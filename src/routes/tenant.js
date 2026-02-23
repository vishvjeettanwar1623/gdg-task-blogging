const express = require('express');
const router = express.Router();
const prisma = require('../db');

// Creates a new tenant with the given name
router.post('/', async (req, res) => {
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'name is required' });
  }

  try {
    const tenant = await prisma.tenant.create({
      data: { name },
    });
    res.status(201).json(tenant);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create tenant' });
  }
});

module.exports = router;
