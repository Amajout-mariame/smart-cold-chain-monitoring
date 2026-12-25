
const mqtt = require('mqtt');
const Command = require('../models/Command');
const Device = require('../models/Device');

const host = process.env.MQTT_HOST;
const port = process.env.MQTT_PORT;
const username = process.env.MQTT_USERNAME;
const password = process.env.MQTT_PASSWORD;
const prefix = process.env.MQTT_TOPIC_PREFIX;

if (!host || !port || !username || !password || !prefix) {
  throw new Error('Missing MQTT configuration in .env');
}

const telemetryTopic = `${prefix}/telemetry`;
const statusTopic = `${prefix}/status`;
const commandsTopic = `${prefix}/commands`;
const ackTopic = `${prefix}/+/ack`;

let client = null;

function connectMQTT({ onTelemetry, onStatus } = {}) {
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
    console.log('MQTT connected successfully to EMQX');

    client.subscribe(
        [telemetryTopic, statusTopic, ackTopic],
        { qos: 0 },
        (error) => {
            if (error) {
            console.error('MQTT subscription error:', error.message);
            return;
            }

            console.log('Subscribed to:', telemetryTopic);
            console.log('Subscribed to:', statusTopic);
            console.log('Subscribed to:', ackTopic);
        }
    );
  });

  client.on('message', async (topic, message) => {
    if (topic === telemetryTopic && onTelemetry) {
      onTelemetry(message);
    }

    if (topic === statusTopic && onStatus) {
      onStatus(message);
    }
        if (topic.endsWith('/ack')) {
      try {
        const data = JSON.parse(message.toString());

        const { deviceId, commandId, action, status } = data;

        if (!commandId || !['confirmed', 'failed'].includes(status)) {
          console.error('Invalid command acknowledgement:', data);
          return;
        }

        const command = await Command.findById(commandId);

        if (!command) {
          console.warn('Command not found:', commandId);
          return;
        }

        if (command.deviceId !== deviceId) {
          console.warn('Acknowledgement device mismatch:', data);
          return;
        }

        command.status = status;

        if (status === 'confirmed') {
          command.confirmedAt = new Date();

          const device = await Device.findOne({ deviceId });

          if (device) {
            device.ledState = action === 'ON';
            await device.save();
          }
        }

        await command.save();

        console.log(`Command ${commandId} status: ${status}`);
      } catch (error) {
        console.error('Command acknowledgement error:', error.message);
      }
    }
  });

  client.on('reconnect', () => {
    console.log('Reconnecting to EMQX...');
  });

  client.on('error', (error) => {
    console.error('MQTT error:', error.message);
  });

  client.on('close', () => {
    console.log('MQTT connection closed');
  });

  return client;
}

function publishCommand(command) {
  return new Promise((resolve, reject) => {
    if (!client || !client.connected) {
      return reject(new Error('MQTT client is not connected'));
    }

    client.publish(
      commandsTopic,
      JSON.stringify(command),
      { qos: 0 },
      (error) => {
        if (error) {
          return reject(error);
        }

        console.log('Command published to:', commandsTopic);
        resolve();
      }
    );
  });
}

module.exports = {
  connectMQTT,
  publishCommand,
};
