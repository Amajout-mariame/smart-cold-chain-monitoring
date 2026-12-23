
const Alert = require('../models/Alert');

const getAlerts = async (req, res) => {
  try {
    const { status, deviceId, type } = req.query;

    const filter = {};

    if (status) {
      filter.status = status;
    }

    if (deviceId) {
      filter.deviceId = deviceId;
    }

    if (type) {
      filter.type = type;
    }

    const alerts = await Alert.find(filter)
      .sort({ createdAt: -1 })
      .populate('batch', 'code productName')
      .populate('readBy', 'name email');

    res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving alerts',
      error: error.message,
    });
  }
};

const markAlertAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    const alert = await Alert.findById(id);

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found',
      });
    }

    alert.status = 'read';
    alert.readBy = req.user._id;
    alert.readAt = new Date();

    await alert.save();

    res.status(200).json({
      success: true,
      message: 'Alert marked as read',
      data: alert,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating alert',
      error: error.message,
    });
  }
};

module.exports = {
  getAlerts,
  markAlertAsRead,
};
