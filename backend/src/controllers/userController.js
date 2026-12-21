const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

async function audit(req, action, targetId, details = '') {
  await AuditLog.create({
    user: req.user._id,
    userEmail: req.user.email,
    action,
    resource: 'User',
    resourceId: String(targetId),
    details,
    ip: req.ip,
  });
}

// POST /api/users : créer un utilisateur
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (
      typeof name !== 'string' || !name.trim() ||
      typeof email !== 'string' || !email.trim() ||
      typeof password !== 'string' || password.length < 6
    ) {
      return res.status(400).json({
        message: 'Nom, email et mot de passe (6 caractères min) requis',
      });
    }
    if (role !== undefined && !['ADMIN', 'USER'].includes(role)) {
      return res.status(400).json({ message: 'Rôle invalide' });
    }

    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      return res.status(409).json({ message: 'Email déjà utilisé' });
    }

    const user = await User.create({ name, email, password, role: role || 'USER' });
    await audit(req, 'USER_CREATED', user._id, `role=${user.role}`);

    res.status(201).json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// GET /api/users : lister les utilisateurs
exports.listUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// PUT /api/users/:id : modifier nom / rôle / mot de passe
exports.updateUser = async (req, res) => {
  try {
    const { name, role, password } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable' });
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ message: 'Nom invalide' });
      }
      user.name = name;
    }
    if (role !== undefined) {
      if (!['ADMIN', 'USER'].includes(role)) {
        return res.status(400).json({ message: 'Rôle invalide' });
      }
      user.role = role;
    }
    if (password !== undefined) {
      if (typeof password !== 'string' || password.length < 6) {
        return res.status(400).json({ message: 'Mot de passe trop court' });
      }
      user.password = password;
    }

    await user.save();
    await audit(req, 'USER_UPDATED', user._id, `role=${user.role}`);

    res.json({ id: user._id, name: user.name, email: user.email, role: user.role });
  } catch (err) {
    res.status(400).json({ message: 'Requête invalide' });
  }
};

// DELETE /api/users/:id : supprimer un utilisateur
exports.deleteUser = async (req, res) => {
  try {
    if (String(req.user._id) === req.params.id) {
      return res.status(400).json({ message: 'Vous ne pouvez pas vous supprimer' });
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable' });
    }

    await audit(req, 'USER_DELETED', user._id, user.email);
    res.json({ message: 'Utilisateur supprimé' });
  } catch (err) {
    res.status(400).json({ message: 'Requête invalide' });
  }
};