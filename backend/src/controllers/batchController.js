const mongoose = require('mongoose');
const Batch = require('../models/Batch');
const Device = require('../models/Device');
const AuditLog = require('../models/AuditLog');

async function audit(req, action, targetId, details = '') {
  await AuditLog.create({
    user: req.user._id,
    userEmail: req.user.email,
    action,
    resource: 'Batch',
    resourceId: String(targetId),
    details,
    ip: req.ip,
  });
}

// Champs autorisés à la création / modification (liste blanche)
const FIELDS = [
  'code',
  'productName',
  'tempMin',
  'tempMax',
  'humidityMin',
  'humidityMax',
  'maxOutOfRangeMinutes',
  'status',
];

function pickFields(body) {
  const data = {};
  for (const f of FIELDS) {
    if (body[f] !== undefined) data[f] = body[f];
  }
  return data;
}

// POST /api/batches (ADMIN)
exports.createBatch = async (req, res) => {
  try {
    const data = pickFields(req.body);
    const batch = await Batch.create({ ...data, createdBy: req.user._id });
    await audit(req, 'BATCH_CREATED', batch._id, batch.code);
    res.status(201).json(batch);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Code de lot déjà utilisé' });
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// GET /api/batches (ADMIN : tous, USER : seulement ses lots)
exports.listBatches = async (req, res) => {
  try {
    let filter = {};

    if (req.user.role !== 'ADMIN') {
      const devices = await Device.find({ authorizedUsers: req.user._id }).select('batch');
      const batchIds = devices.map((d) => d.batch).filter(Boolean);
      filter = { _id: { $in: batchIds } };
    }

    const batches = await Batch.find(filter).sort({ createdAt: -1 });
    res.json(batches);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// GET /api/batches/:id (ADMIN : tout, USER : seulement ses lots)
exports.getBatch = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    const batch = await Batch.findById(req.params.id);
    if (!batch) {
      return res.status(404).json({ message: 'Lot introuvable' });
    }

    if (req.user.role !== 'ADMIN') {
      const allowed = await Device.exists({
        batch: batch._id,
        authorizedUsers: req.user._id,
      });
      if (!allowed) {
        await AuditLog.create({
          user: req.user._id,
          userEmail: req.user.email,
          action: 'ACCESS_DENIED',
          resource: req.originalUrl,
          ip: req.ip,
        });
        return res.status(403).json({ message: 'Accès interdit' });
      }
    }

    res.json(batch);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// PUT /api/batches/:id (ADMIN)
exports.updateBatch = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    const batch = await Batch.findById(req.params.id);
    if (!batch) {
      return res.status(404).json({ message: 'Lot introuvable' });
    }

    Object.assign(batch, pickFields(req.body));
    await batch.save();
    await audit(req, 'BATCH_UPDATED', batch._id, batch.code);
    res.json(batch);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Code de lot déjà utilisé' });
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// DELETE /api/batches/:id (ADMIN)
exports.deleteBatch = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    const batch = await Batch.findByIdAndDelete(req.params.id);
    if (!batch) {
      return res.status(404).json({ message: 'Lot introuvable' });
    }

    // Détacher le lot des appareils qui l'utilisaient
    await Device.updateMany({ batch: batch._id }, { batch: null });

    await audit(req, 'BATCH_DELETED', batch._id, batch.code);
    res.json({ message: 'Lot supprimé' });
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};