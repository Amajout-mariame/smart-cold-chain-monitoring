const mongoose = require('mongoose');

const commandSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: true,
      trim: true,
    },
    // Type d'action : pour l'instant LED, extensible plus tard
    action: {
      type: String,
      enum: ['LED_ON', 'LED_OFF'],
      required: true,
    },
    // Utilisateur qui a envoyé la commande
    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // pending = envoyée, confirmed = l'ESP32 a répondu, failed = erreur
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'failed'],
      default: 'pending',
    },
    sentAt: {
      type: Date,
      default: Date.now,
    },
    confirmedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Index : historique des commandes par appareil
commandSchema.index({ deviceId: 1, sentAt: -1 });

// Index : commandes d'un utilisateur
commandSchema.index({ sentBy: 1, sentAt: -1 });

module.exports = mongoose.model('Command', commandSchema);