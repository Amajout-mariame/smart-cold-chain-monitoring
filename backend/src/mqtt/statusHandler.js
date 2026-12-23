
const Device = require('../models/Device');
const Alert = require('../models/Alert');

async function handleStatus(message) {
  try {
    const data = JSON.parse(message.toString());

    const { deviceId, status } = data;

    if (
      typeof deviceId !== 'string' ||
      !deviceId.trim() ||
      !['online', 'offline'].includes(status)
    ) {
      console.error('Invalid device status:', data);
      return;
    }

    const device = await Device.findOne({
      deviceId: deviceId.trim(),
    });

    if (!device) {
      console.warn(`Device not registered: ${deviceId}`);
      return;
    }

    device.status = status;

    if (status === 'online') {
      device.lastSeen = new Date();
    }

    await device.save();

    console.log(`Device ${deviceId} is now ${status}`);

    if (status === 'offline') {
      const existingAlert = await Alert.findOne({
        type: 'DEVICE_OFFLINE',
        deviceId: deviceId.trim(),
        status: 'new',
      });

      if (!existingAlert) {
        await Alert.create({
          type: 'DEVICE_OFFLINE',
          deviceId: deviceId.trim(),
          message: `Device ${deviceId} is offline`,
          severity: 'warning',
        });
      }
    }
  } catch (error) {
    console.error('Status processing error:', error.message);
  }
}

module.exports = { handleStatus };
