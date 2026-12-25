
const express = require('express');

const {
  sendCommand,
  getCommands,
} = require('../controllers/commandController');

const {
  protect,
  authorize,
} = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.use(authorize('ADMIN'));

router.get('/', getCommands);
router.post('/', sendCommand);

module.exports = router;
