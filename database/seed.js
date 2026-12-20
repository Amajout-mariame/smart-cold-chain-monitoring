const path = require('path');
require('../backend/node_modules/dotenv').config({ path: path.join(__dirname, '../backend/.env') });

const mongoose = require('../backend/node_modules/mongoose');
const User = require('../backend/src/models/User');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connecté à MongoDB Atlas');

    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    const name = process.env.ADMIN_NAME || 'Admin';

    if (!email || !password) {
      throw new Error('ADMIN_EMAIL et ADMIN_PASSWORD doivent être définis dans .env');
    }

    const existing = await User.findOne({ email });
    if (existing) {
      console.log('ℹ️  Un ADMIN existe déjà avec cet email, rien à faire.');
    } else {
      await User.create({ name, email, password, role: 'ADMIN' });
      console.log('✅ Premier ADMIN créé :', email);
    }
  } catch (err) {
    console.error('❌ Erreur seed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();