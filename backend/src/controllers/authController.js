const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation stricte des entrées
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return res.status(400).json({ message: 'Email et mot de passe requis' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    const passwordOk = user ? await user.comparePassword(password) : false;

    if (!passwordOk) {
      await AuditLog.create({
        userEmail: email,
        action: 'LOGIN_FAILED',
        ip: req.ip,
      });
      return res.status(401).json({ message: 'Identifiants invalides' });
    }

    await AuditLog.create({
      user: user._id,
      userEmail: user.email,
      action: 'LOGIN_SUCCESS',
      ip: req.ip,
    });

    res.json({
      token: signToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};