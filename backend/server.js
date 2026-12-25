require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./src/config/db');
const authRoutes = require('./src/routes/authRoutes');
const userRoutes = require('./src/routes/userRoutes');
const batchRoutes = require('./src/routes/batchRoutes');
const deviceRoutes = require('./src/routes/deviceRoutes');
const { connectMQTT } = require('./src/mqtt/mqtt');
const { connectMQTT: connectMQTTClient } = require('./src/mqtt/mqttClient');
const { handleMeasurement } = require('./src/mqtt/measurementHandler');
const { handleStatus } = require('./src/mqtt/statusHandler');
const measurementRoutes = require('./src/routes/measurementRoutes');
const alertRoutes = require('./src/routes/alertRoutes');
const commandRoutes = require('./src/routes/commandRoutes');
const auditLogRoutes = require('./src/routes/auditLogRoutes');

const app = express();

app.use(cors());
app.use(express.json());

// Route de test
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', project: 'smart-cold-chain', time: new Date() });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/measurements', measurementRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/commands', commandRoutes);
app.use('/api/auditlogs', auditLogRoutes);


const PORT = process.env.PORT || 5000;




connectDB()
    .then(() => {

        console.log('MongoDB connected successfully');

        // Connect to MQTT Broker
        //connectMQTT();
        
        connectMQTTClient({
            onTelemetry: handleMeasurement,
            onStatus: handleStatus,
        });

        app.listen(PORT, () => {
            console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
        });

    })
    .catch((error) => {
        console.error('Server startup error:', error);
        process.exit(1);
    });



    