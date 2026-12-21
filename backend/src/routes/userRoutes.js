const express = require('express');
const {
  createUser,
  listUsers,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Toutes les routes ci-dessous : token valide + rôle ADMIN obligatoires
router.use(protect, authorize('ADMIN'));

router.post('/', createUser);        // POST   /api/users
router.get('/', listUsers);          // GET    /api/users
router.put('/:id', updateUser);      // PUT    /api/users/:id
router.delete('/:id', deleteUser);   // DELETE /api/users/:id

module.exports = router;