const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

// 1) Vérifie que le token JWT est présent et valide
exports.protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ message: 'Token manquant' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ message: 'Utilisateur introuvable' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token invalide ou expiré' });
  }
};

// 2) Vérifie que le rôle de l'utilisateur est autorisé
exports.authorize = (...roles) => {
  return async (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      await AuditLog.create({
        user: req.user ? req.user._id : null,
        userEmail: req.user ? req.user.email : '',
        action: 'ACCESS_DENIED',
        resource: req.originalUrl,
        ip: req.ip,
      });
      return res.status(403).json({ message: 'Accès interdit' });
    }
    next();
  };
};