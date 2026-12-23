const mqtt = require('mqtt');

const Device = require('../models/Device');
const Measurement = require('../models/Measurement');

const host = process.env.MQTT_HOST;
const port = process.env.MQTT_PORT;
const username = process.env.MQTT_USERNAME;
const password = process.env.MQTT_PASSWORD;
const prefix = process.env.MQTT_TOPIC_PREFIX;

if (!host || !port || !username || !password || !prefix) {
  throw new Error('Missing MQTT configuration in .env');
}

const telemetryTopic = `${prefix}/telemetry`;
const commandsTopic = `${prefix}/commands`;

let client = null;

async function handleTelemetry(message) {
  try {
    const data = JSON.parse(message.toString());

    const { deviceId, temperature, humidity, source } = data;

    if (
      typeof deviceId !== 'string' ||
      !deviceId.trim() ||
      typeof temperature !== 'number' ||
      !Number.isFinite(temperature) ||
      typeof humidity !== 'number' ||
      !Number.isFinite(humidity) ||
      humidity < 0 ||
      humidity > 100 ||
      !['real', 'simulated'].includes(source)
    ) {
      console.error('Invalid telemetry data:', data);
      return;
    }

    const timestamp = data.timestamp
      ? new Date(data.timestamp)
      : new Date();

    if (Number.isNaN(timestamp.getTime())) {
      console.error('Invalid timestamp:', data.timestamp);
      return;
    }

    
    const device = await Device.findOne({ deviceId }).populate('batch');

    let batchId = null;
    let outOfRange = false;

    if (device) {
      device.status = 'online';
      device.lastSeen = new Date();
      await device.save();

      if (device.batch) {
        batchId = device.batch._id;

        outOfRange =
          temperature < device.batch.tempMin ||
          temperature > device.batch.tempMax ||
          humidity < device.batch.humidityMin ||
          humidity > device.batch.humidityMax;
      }
    } else {
      console.warn(`Device not registered: ${deviceId}`);
    }

   
    const measurement = await Measurement.create({
      deviceId,
      batch: batchId,
      timestamp,
      temperature,
      humidity,
      source,
      outOfRange,
    });

    console.log('✅ Measurement saved:', {
      deviceId: measurement.deviceId,
      temperature: measurement.temperature,
      humidity: measurement.humidity,
      outOfRange: measurement.outOfRange,
    });
  } catch (error) {
    console.error('❌ Error processing telemetry:', error.message);
  }
}


function connectMQTT() {
  if (client) return client;

  client = mqtt.connect(`mqtts://${host}:${port}`, {
    username,
    password,
    clientId: `backend_${process.pid}`,
    clean: true,
    connectTimeout: 30000,
    reconnectPeriod: 5000,
  });

  client.on('connect', () => {
    console.log('✅ MQTT connected successfully to EMQX');

    client.subscribe(telemetryTopic, { qos: 0 }, (error) => {
      if (error) {
        console.error('❌ MQTT subscribe error:', error.message);
        return;
      }

      console.log('📥 Subscribed to:', telemetryTopic);
    });
  });

  client.on('message', (topic, message) => {
    if (topic === telemetryTopic) {
      handleTelemetry(message);
    }
  });

  client.on('reconnect', () => {
    console.log('🔄 Reconnecting to MQTT broker...');
  });

  client.on('error', (error) => {
    console.error('❌ MQTT error:', error.message);
  });

  client.on('close', () => {
    console.log('MQTT connection closed');
  });

  return client;
}


function publishCommand(command) {
  if (!client || !client.connected) {
    throw new Error('MQTT client is not connected');
  }

  const payload = JSON.stringify(command);

  client.publish(commandsTopic, payload, { qos: 0 }, (error) => {
    if (error) {
      console.error('❌ Error publishing command:', error.message);
      return;
    }

    console.log('📤 Command published to:', commandsTopic);
  });
}

module.exports = {
  connectMQTT,
  publishCommand,
};