// Blocks access if the logged-in user is not an ADMIN
function requireAdmin(req, res, next) {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'admin access required' });
  }
  next();
}

module.exports = { requireAdmin };
