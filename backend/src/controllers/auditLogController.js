
const AuditLog = require('../models/AuditLog');

const getAuditLogs = async (req, res) => {
  try {
    const filter = {};

    if (req.query.action) {
      filter.action = req.query.action;
    }

    if (req.query.resource) {
      filter.resource = req.query.resource;
    }

    if (req.query.user) {
      filter.user = req.query.user;
    }

    const logs = await AuditLog.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error retrieving audit logs',
      error: error.message,
    });
  }
};

module.exports = {
  getAuditLogs,
};
