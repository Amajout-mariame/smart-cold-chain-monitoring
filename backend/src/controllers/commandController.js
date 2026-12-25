
const Command = require('../models/Command');
const Device = require('../models/Device');
const AuditLog = require('../models/AuditLog');
const { publishCommand } = require('../mqtt/mqttClient');

const sendCommand = async (req, res) => {
  try {
    const { deviceId, action } = req.body;

    if (!deviceId || !['LED_ON', 'LED_OFF'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'deviceId and a valid action (LED_ON or LED_OFF) are required',
      });
    }

    const device = await Device.findOne({ deviceId });

    if (!device) {
      return res.status(404).json({
        success: false,
        message: 'Device not found',
      });
    }

    const command = await Command.create({
      deviceId,
      action,
      sentBy: req.user._id,
      status: 'pending',
    });

    const mqttAction = action === 'LED_ON' ? 'ON' : 'OFF';

    try {
      await publishCommand({
        commandId: command._id.toString(),
        command: mqttAction,
      });
    } catch (error) {
      command.status = 'failed';
      await command.save();

      return res.status(503).json({
        success: false,
        message: 'Unable to publish command to MQTT',
        error: error.message,
        data: command,
      });
    }

    await AuditLog.create({
      user: req.user._id,
      userEmail: req.user.email,
      action: 'COMMAND_SENT',
      resource: 'Command',
      resourceId: command._id.toString(),
      details: `${action} sent to device ${deviceId}`,
      ip: req.ip,
    });

    return res.status(201).json({
      success: true,
      message: 'Command sent successfully',
      data: command,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error sending command',
      error: error.message,
    });
  }
};

const getCommands = async (req, res) => {
  try {
    const filter = {};

    if (req.query.deviceId) {
      filter.deviceId = req.query.deviceId;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const commands = await Command.find(filter)
      .sort({ sentAt: -1 })
      .populate('sentBy', 'name email');

    return res.status(200).json({
      success: true,
      count: commands.length,
      data: commands,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error retrieving commands',
      error: error.message,
    });
  }
};

module.exports = {
  sendCommand,
  getCommands,
};
