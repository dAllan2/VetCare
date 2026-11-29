const mongoose = require('mongoose');

const animalSchema = new mongoose.Schema({
  nome: {
    type: String,
    required: true,
    trim: true
  },
  especie: {
    type: String,
    required: true,
    trim: true
  },
  raca: {
    type: String,
    trim: true
  },
  dataNascimento: {
    type: Date
  },
  tutorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tutor',
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Animal', animalSchema);