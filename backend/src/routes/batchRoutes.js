const express = require('express');
const {
  createBatch,
  listBatches,
  getBatch,
  updateBatch,
  deleteBatch,
} = require('../controllers/batchController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Toutes les routes : token valide obligatoire
router.use(protect);

// Lecture : ADMIN et USER (le contrôleur filtre ce que chacun voit)
router.get('/', listBatches);        // GET    /api/batches
router.get('/:id', getBatch);        // GET    /api/batches/:id

// Écriture : ADMIN uniquement
router.post('/', authorize('ADMIN'), createBatch);        // POST   /api/batches
router.put('/:id', authorize('ADMIN'), updateBatch);      // PUT    /api/batches/:id
router.delete('/:id', authorize('ADMIN'), deleteBatch);   // DELETE /api/batches/:id

module.exports = router;