const mongoose = require('mongoose');

const measurementSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: true,
    trim: true,
  },
  batch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Batch',
    default: null,
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now,
  },
  temperature: {
    type: Number,
    required: true,
  },
  humidity: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
  // 'real' = capteur physique, 'simulated' = valeur simulée
  source: {
    type: String,
    enum: ['real', 'simulated'],
    required: true,
  },
  // Hors plage au moment de la mesure ?
  outOfRange: {
    type: Boolean,
    default: false,
  },
});

// Index composé : requêtes par appareil + période (très fréquentes)
measurementSchema.index({ deviceId: 1, timestamp: -1 });

// Index composé : requêtes par lot + période
measurementSchema.index({ batch: 1, timestamp: -1 });

// TTL : suppression automatique après 90 jours
measurementSchema.index(
  { timestamp: 1 },
  { expireAfterSeconds: 60 * 60 * 24 * 90 }
);

module.exports = mongoose.model('Measurement', measurementSchema);