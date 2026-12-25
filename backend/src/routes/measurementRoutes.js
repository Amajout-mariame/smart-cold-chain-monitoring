
const express = require('express');
const router = express.Router();


const {
  getMeasurements,
  getDeviceMeasurements,
  getMeasurementStats,
} = require('../controllers/measurementController');


const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/stats', getMeasurementStats);
router.get('/', getMeasurements);
router.get('/device/:deviceId', getDeviceMeasurements);


module.exports = router;
