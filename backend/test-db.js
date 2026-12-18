require('dotenv').config();
const mongoose = require('mongoose');

mongoose.connect(process.env.MONGODB_URI)
  .then(() => { console.log('Connecté à MongoDB Atlas'); process.exit(0); })
  .catch(err => { console.error('Erreur:', err.message); process.exit(1); });