
const express = require('express');
const router = express.Router();

const {
  getAlerts,
  markAlertAsRead,
} = require('../controllers/alertController');

const { protect, admin } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', getAlerts);
router.patch('/:id/read', markAlertAsRead);

module.exports = router;
