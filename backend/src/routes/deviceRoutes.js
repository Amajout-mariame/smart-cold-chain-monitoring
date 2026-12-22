const express = require('express');
const {
  createDevice,
  listDevices,
  getDevice,
  updateDevice,
  deleteDevice,
} = require('../controllers/deviceController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Toutes les routes : token valide obligatoire
router.use(protect);

// Lecture : ADMIN et USER (le contrôleur filtre ce que chacun voit)
router.get('/', listDevices);        // GET    /api/devices
router.get('/:id', getDevice);       // GET    /api/devices/:id

// Écriture : ADMIN uniquement
router.post('/', authorize('ADMIN'), createDevice);        // POST   /api/devices
router.put('/:id', authorize('ADMIN'), updateDevice);      // PUT    /api/devices/:id
router.delete('/:id', authorize('ADMIN'), deleteDevice);   // DELETE /api/devices/:id

module.exports = router;