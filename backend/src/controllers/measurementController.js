
const Measurement = require('../models/Measurement');

const getMeasurements = async (req, res) => {
  try {
    const { deviceId, batchId, limit = 100 } = req.query;

    const filter = {};

    if (deviceId) {
      filter.deviceId = deviceId;
    }

    if (batchId) {
      filter.batch = batchId;
    }

    const safeLimit = Math.min(
      Math.max(Number.parseInt(limit, 10) || 100, 1),
      500
    );

    const measurements = await Measurement.find(filter)
      .sort({ timestamp: -1 })
      .limit(safeLimit)
      .populate('batch', 'code productName');

    res.status(200).json({
      success: true,
      count: measurements.length,
      data: measurements,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving measurements',
      error: error.message,
    });
  }
};

const getDeviceMeasurements = async (req, res) => {
  try {
    const { deviceId } = req.params;

    const measurements = await Measurement.find({ deviceId })
      .sort({ timestamp: -1 })
      .limit(100);

    res.status(200).json({
      success: true,
      count: measurements.length,
      data: measurements,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving device measurements',
      error: error.message,
    });
  }
};

module.exports = {
  getMeasurements,
  getDeviceMeasurements,
};
