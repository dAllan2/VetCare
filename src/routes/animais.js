const express = require('express');
const mongoose = require('mongoose');
const Animal = require('../models/Animal');
const Tutor = require('../models/Tutor');
const Consulta = require('../models/Consulta');

const router = express.Router();

const texto = (valor) => (
  typeof valor === 'string' ? valor.trim() : ''
);

const escaparRegex = (valor) => (
  valor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
);

const dadosDoFormulario = (body) => ({
  nome: body.nome,
  especie: body.especie,
  raca: body.raca,
  dataNascimento: body.dataNascimento || null,
  tutorId: body.tutorId
});

const mensagensDeValidacao = (erro) => (
  Object.values(erro.errors || {}).map((campo) => campo.message)
);

async function mostrarFormulario(res, animal, erros = [], status = 200) {
  const tutores = await Tutor.find().sort({ nome: 1 });

  return res.status(status).render('animais/form', {
    animal,
    tutores,
    erros
  });
}

async function tutorExiste(id) {
  if (!mongoose.isValidObjectId(id)) {
    return false;
  }

  return Boolean(await Tutor.exists({ _id: id }));
}

router.get('/', async (req, res, next) => {
  try {
    const busca = texto(req.query.busca);
    let filtro = {};

    if (busca) {
      const regex = new RegExp(escaparRegex(busca), 'i');
      const tutoresEncontrados = await Tutor
        .find({ nome: regex })
        .distinct('_id');

      filtro = {
        $or: [
          { nome: regex },
          { especie: regex },
          { raca: regex },
          { tutorId: { $in: tutoresEncontrados } }
        ]
      };
    }

    const animais = await Animal.find(filtro)
      .populate('tutorId', 'nome telefone')
      .sort({ nome: 1 });

    res.render('animais/index', {
      animais,
      busca,
      sucesso: texto(req.query.sucesso),
      aviso: texto(req.query.aviso)
    });
  } catch (erro) {
    next(erro);
  }
});

router.get('/novo', async (req, res, next) => {
  try {
    await mostrarFormulario(res, {});
  } catch (erro) {
    next(erro);
  }
});

router.post('/', async (req, res, next) => {
  const dados = dadosDoFormulario(req.body);

  try {
    if (!(await tutorExiste(dados.tutorId))) {
      return mostrarFormulario(
        res,
        dados,
        ['Selecione um tutor válido.'],
        422
      );
    }

    await Animal.create(dados);

    const mensagem = encodeURIComponent('Animal cadastrado com sucesso.');
    res.redirect(`/animais?sucesso=${mensagem}`);
  } catch (erro) {
    if (erro.name === 'ValidationError') {
      return mostrarFormulario(
        res,
        dados,
        mensagensDeValidacao(erro),
        422
      );
    }

    next(erro);
  }
});

router.get('/:id/editar', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.sendStatus(404);
    }

    const animal = await Animal.findById(req.params.id);

    if (!animal) {
      return res.sendStatus(404);
    }

    await mostrarFormulario(res, animal);
  } catch (erro) {
    next(erro);
  }
});

router.put('/:id', async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.sendStatus(404);
  }

  const dados = dadosDoFormulario(req.body);

  try {
    if (!(await tutorExiste(dados.tutorId))) {
      return mostrarFormulario(
        res,
        { ...dados, _id: req.params.id },
        ['Selecione um tutor válido.'],
        422
      );
    }

    const animal = await Animal.findByIdAndUpdate(
      req.params.id,
      dados,
      { new: true, runValidators: true }
    );

    if (!animal) {
      return res.sendStatus(404);
    }

    const mensagem = encodeURIComponent('Animal atualizado com sucesso.');
    res.redirect(`/animais?sucesso=${mensagem}`);
  } catch (erro) {
    if (erro.name === 'ValidationError') {
      return mostrarFormulario(
        res,
        { ...dados, _id: req.params.id },
        mensagensDeValidacao(erro),
        422
      );
    }

    next(erro);
  }
});

router.delete('/:id', async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.sendStatus(404);
  }

  try {
    const possuiConsultas = await Consulta.exists({
      animalId: req.params.id
    });

    if (possuiConsultas) {
      const aviso = encodeURIComponent(
        'Este animal possui consultas e não pode ser excluído.'
      );
      return res.redirect(`/animais?aviso=${aviso}`);
    }

    const animal = await Animal.findByIdAndDelete(req.params.id);

    if (!animal) {
      return res.sendStatus(404);
    }

    const mensagem = encodeURIComponent('Animal excluído com sucesso.');
    res.redirect(`/animais?sucesso=${mensagem}`);
  } catch (erro) {
    next(erro);
  }
});

module.exports = router;