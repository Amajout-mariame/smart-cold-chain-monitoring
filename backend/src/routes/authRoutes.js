const express = require('express');
const { login } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// POST /api/auth/login
router.post('/login', login);

// GET /api/auth/me : tout utilisateur connecté
router.get('/me', protect, (req, res) => {
  res.json({ id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role });
});

// GET /api/auth/admin-test : ADMIN uniquement
router.get('/admin-test', protect, authorize('ADMIN'), (req, res) => {
  res.json({ message: 'Bienvenue ADMIN' });
});

module.exports = router;