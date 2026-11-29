const mongoose = require('mongoose');

async function conectarBanco() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('A variável MONGODB_URI não foi configurada.');
  }

  await mongoose.connect(uri);
  console.log('Conectado ao MongoDB.');
}

module.exports = conectarBanco;