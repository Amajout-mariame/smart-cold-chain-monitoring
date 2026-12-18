const mongoose = require('mongoose');

const batchSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    // Plage de température autorisée (°C)
    tempMin: {
      type: Number,
      required: true,
    },
    tempMax: {
      type: Number,
      required: true,
    },
    // Plage d'humidité autorisée (%)
    humidityMin: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    humidityMax: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    // Durée maximale tolérée hors plage (en minutes)
    maxOutOfRangeMinutes: {
      type: Number,
      default: 30,
      min: 0,
    },
    // Durée cumulée hors plage (mise à jour par le backend)
    outOfRangeMinutes: {
      type: Number,
      default: 0,
    },
    verdict: {
      type: String,
      enum: ['conforme', 'non_conforme', 'en_cours'],
      default: 'en_cours',
    },
    status: {
      type: String,
      enum: ['active', 'closed'],
      default: 'active',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

// Vérifier que min < max avant de sauvegarder
batchSchema.pre('validate', function () {
  if (this.tempMin >= this.tempMax) {
    this.invalidate('tempMin', 'tempMin doit être inférieur à tempMax');
  }
  if (this.humidityMin >= this.humidityMax) {
    this.invalidate('humidityMin', 'humidityMin doit être inférieur à humidityMax');
  }
});

module.exports = mongoose.model('Batch', batchSchema);