const mongoose = require('mongoose');
const Device = require('../models/Device');
const Batch = require('../models/Batch');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

async function audit(req, action, targetId, details = '') {
  await AuditLog.create({
    user: req.user._id,
    userEmail: req.user.email,
    action,
    resource: 'Device',
    resourceId: String(targetId),
    details,
    ip: req.ip,
  });
}

// Champs que l'ADMIN peut définir (liste blanche).
// status, lastSeen et ledState sont gérés par MQTT, pas par l'API.
const FIELDS = ['deviceId', 'name', 'location'];

function pickFields(body) {
  const data = {};
  for (const f of FIELDS) {
    if (body[f] !== undefined) data[f] = body[f];
  }
  return data;
}

// Vérifie batch et authorizedUsers ; renvoie un message d'erreur ou null
async function validateLinks(body) {
  if (body.batch !== undefined && body.batch !== null) {
    if (!mongoose.isValidObjectId(body.batch)) return 'Lot invalide';
    const exists = await Batch.exists({ _id: body.batch });
    if (!exists) return 'Lot introuvable';
  }

  if (body.authorizedUsers !== undefined) {
    if (!Array.isArray(body.authorizedUsers)) {
      return 'authorizedUsers doit être un tableau';
    }
    if (!body.authorizedUsers.every((id) => mongoose.isValidObjectId(id))) {
      return 'Identifiant utilisateur invalide';
    }
    const count = await User.countDocuments({ _id: { $in: body.authorizedUsers } });
    if (count !== new Set(body.authorizedUsers.map(String)).size) {
      return 'Utilisateur introuvable';
    }
  }
  return null;
}

// POST /api/devices (ADMIN)
exports.createDevice = async (req, res) => {
  try {
    const linkError = await validateLinks(req.body);
    if (linkError) return res.status(400).json({ message: linkError });

    const data = pickFields(req.body);
    if (req.body.batch !== undefined) data.batch = req.body.batch;
    if (req.body.authorizedUsers !== undefined) {
      data.authorizedUsers = req.body.authorizedUsers;
    }

    const device = await Device.create(data);
    await audit(req, 'DEVICE_CREATED', device._id, device.deviceId);
    res.status(201).json(device);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'deviceId déjà utilisé' });
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// GET /api/devices (ADMIN : tous, USER : seulement les siens)
exports.listDevices = async (req, res) => {
  try {
    const filter = req.user.role === 'ADMIN' ? {} : { authorizedUsers: req.user._id };
    const devices = await Device.find(filter)
      .populate('batch', 'code productName verdict')
      .sort({ createdAt: -1 });
    res.json(devices);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// GET /api/devices/:id (ADMIN : tout, USER : seulement les siens)
exports.getDevice = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    const device = await Device.findById(req.params.id).populate(
      'batch',
      'code productName tempMin tempMax humidityMin humidityMax verdict'
    );
    if (!device) {
      return res.status(404).json({ message: 'Appareil introuvable' });
    }

    if (req.user.role !== 'ADMIN') {
      const allowed = device.authorizedUsers.some(
        (id) => String(id) === String(req.user._id)
      );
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

    res.json(device);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// PUT /api/devices/:id (ADMIN) : modifier infos, lot, utilisateurs autorisés
exports.updateDevice = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    const device = await Device.findById(req.params.id);
    if (!device) {
      return res.status(404).json({ message: 'Appareil introuvable' });
    }

    const linkError = await validateLinks(req.body);
    if (linkError) return res.status(400).json({ message: linkError });

    Object.assign(device, pickFields(req.body));
    if (req.body.batch !== undefined) device.batch = req.body.batch;
    if (req.body.authorizedUsers !== undefined) {
      device.authorizedUsers = req.body.authorizedUsers;
    }

    await device.save();
    await audit(req, 'DEVICE_UPDATED', device._id, device.deviceId);
    res.json(device);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'deviceId déjà utilisé' });
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// DELETE /api/devices/:id (ADMIN)
exports.deleteDevice = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    const device = await Device.findByIdAndDelete(req.params.id);
    if (!device) {
      return res.status(404).json({ message: 'Appareil introuvable' });
    }

    await audit(req, 'DEVICE_DELETED', device._id, device.deviceId);
    res.json({ message: 'Appareil supprimé' });
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};