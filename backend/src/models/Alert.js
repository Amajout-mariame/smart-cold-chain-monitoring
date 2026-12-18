const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        'TEMP_HIGH',
        'TEMP_LOW',
        'HUMIDITY_HIGH',
        'HUMIDITY_LOW',
        'DEVICE_OFFLINE',
        'BATCH_NON_CONFORME',
      ],
      required: true,
    },
    severity: {
      type: String,
      enum: ['info', 'warning', 'critical'],
      default: 'warning',
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    deviceId: {
      type: String,
      trim: true,
    },
    batch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Batch',
      default: null,
    },
    // Valeur mesurée qui a déclenché l'alerte (si applicable)
    value: {
      type: Number,
      default: null,
    },
    status: {
      type: String,
      enum: ['new', 'read'],
      default: 'new',
    },
    readBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Index : lister les alertes récentes par statut
alertSchema.index({ status: 1, createdAt: -1 });

// Index : alertes par appareil
alertSchema.index({ deviceId: 1, createdAt: -1 });

module.exports = mongoose.model('Alert', alertSchema);