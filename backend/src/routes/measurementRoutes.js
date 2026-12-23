
const express = require('express');
const router = express.Router();

const {
  getMeasurements,
  getDeviceMeasurements,
} = require('../controllers/measurementController');

const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', getMeasurements);
router.get('/device/:deviceId', getDeviceMeasurements);

module.exports = router;
