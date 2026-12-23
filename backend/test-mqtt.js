require('dotenv').config();
const mqtt = require('mqtt');

const prefix = process.env.MQTT_TOPIC_PREFIX;
const topic = `${prefix}/test`;

const client = mqtt.connect(
  `mqtts://${process.env.MQTT_HOST}:${process.env.MQTT_PORT}`,
  {
    username: process.env.MQTT_USERNAME,
    password: process.env.MQTT_PASSWORD,
  }
);

client.on('connect', () => {
  console.log('✅ Connecté au broker EMQX');
  client.subscribe(topic, (err) => {
    if (err) return console.error('❌ Erreur subscribe:', err.message);
    console.log('📥 Abonné à', topic);
    client.publish(topic, JSON.stringify({ hello: 'backend' }));
  });
});

client.on('message', (t, msg) => {
  console.log('📨 Reçu sur', t, ':', msg.toString());
  client.end();
});

client.on('error', (err) => {
  console.error('❌ Erreur MQTT:', err.message);
  client.end();
});