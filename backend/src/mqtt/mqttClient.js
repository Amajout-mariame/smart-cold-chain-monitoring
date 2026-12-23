
const mqtt = require('mqtt');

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
      [
        { topic: telemetryTopic, qos: 0 },
        { topic: statusTopic, qos: 0 },
      ],
      (error) => {
        if (error) {
          console.error('MQTT subscription error:', error.message);
          return;
        }

        console.log('Subscribed to:', telemetryTopic);
        console.log('Subscribed to:', statusTopic);
      }
    );
  });

  client.on('message', (topic, message) => {
    if (topic === telemetryTopic && onTelemetry) {
      onTelemetry(message);
    }

    if (topic === statusTopic && onStatus) {
      onStatus(message);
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
  if (!client || !client.connected) {
    throw new Error('MQTT client is not connected');
  }

  client.publish(
    commandsTopic,
    JSON.stringify(command),
    { qos: 0 },
    (error) => {
      if (error) {
        console.error('MQTT publish error:', error.message);
        return;
      }

      console.log('Command published to:', commandsTopic);
    }
  );
}

module.exports = {
  connectMQTT,
  publishCommand,
};
