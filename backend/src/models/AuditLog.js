const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    // Utilisateur qui a effectué l'action (null si échec de connexion)
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    // Email saisi (utile pour tracer les tentatives de connexion échouées)
    userEmail: {
      type: String,
      trim: true,
      default: '',
    },
    action: {
      type: String,
      enum: [
        'LOGIN_SUCCESS',
        'LOGIN_FAILED',
        'USER_CREATED',
        'USER_UPDATED',
        'USER_DELETED',
        'DEVICE_CREATED',
        'DEVICE_UPDATED',
        'DEVICE_DELETED',
        'BATCH_CREATED',
        'BATCH_UPDATED',
        'BATCH_DELETED',
        'COMMAND_SENT',
        'ACCESS_DENIED',
      ],
      required: true,
    },
    // Ressource concernée (ex: "Device", "Batch")
    resource: {
      type: String,
      trim: true,
      default: '',
    },
    resourceId: {
      type: String,
      trim: true,
      default: '',
    },
    // Détails libres (ex: ancien rôle -> nouveau rôle)
    details: {
      type: String,
      trim: true,
      default: '',
    },
    ip: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

// Index : consulter le journal par date
auditLogSchema.index({ createdAt: -1 });

// Index : actions d'un utilisateur
auditLogSchema.index({ user: 1, createdAt: -1 });

// Index : filtrer par type d'action
auditLogSchema.index({ action: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);