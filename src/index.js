require('dotenv').config();

const express = require('express');
const tenantRoutes = require('./routes/tenant');
const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');

const app = express();

// Parse incoming JSON requests
app.use(express.json());

// Mount routes
app.use('/tenants', tenantRoutes);
app.use('/auth', authRoutes);
app.use('/posts', postRoutes);

// Catch-all error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
