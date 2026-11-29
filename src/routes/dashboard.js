const express = require('express');
const Tutor = require('../models/Tutor');
const Animal = require('../models/Animal');
const Consulta = require('../models/Consulta');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const [tutores, animais, consultas, agendadas, proximas] =
      await Promise.all([
        Tutor.countDocuments(),
        Animal.countDocuments(),
        Consulta.countDocuments(),
        Consulta.countDocuments({ situacao: 'Agendada' }),
        Consulta.find({
          situacao: 'Agendada',
          dataHora: { $gte: new Date() }
        })
          .sort({ dataHora: 1 })
          .limit(5)
          .populate({
            path: 'animalId',
            select: 'nome tutorId',
            populate: {
              path: 'tutorId',
              select: 'nome'
            }
          })
      ]);

    res.render('dashboard', {
      tutores,
      animais,
      consultas,
      agendadas,
      proximas
    });
  } catch (erro) {
    next(erro);
  }
});

module.exports = router;