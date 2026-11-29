const mongoose = require('mongoose');

const consultaSchema = new mongoose.Schema({
  animalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Animal',
    required: true
  },
  dataHora: {
    type: Date,
    required: true
  },
  motivo: {
    type: String,
    required: true,
    trim: true
  },
  veterinario: {
    type: String,
    required: true,
    trim: true
  },
  situacao: {
    type: String,
    enum: ['Agendada', 'Realizada', 'Cancelada'],
    default: 'Agendada',
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Consulta', consultaSchema);