const express = require('express');
const mongoose = require('mongoose');
const Consulta = require('../models/Consulta');
const Animal = require('../models/Animal');

const router = express.Router();
const SITUACOES = ['Agendada', 'Realizada', 'Cancelada'];
const FUSO = 'America/Sao_Paulo';
const DESLOCAMENTO = '-03:00';

const texto = (valor) => (
  typeof valor === 'string' ? valor.trim() : ''
);

const escaparRegex = (valor) => (
  valor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
);

const dadosDoFormulario = (body) => ({
  animalId: body.animalId,
  dataHora: body.dataHora
    ? new Date(`${body.dataHora}:00${DESLOCAMENTO}`)
    : null,
  motivo: body.motivo,
  veterinario: body.veterinario,
  situacao: body.situacao || 'Agendada'
});

const mensagensDeValidacao = (erro) => (
  Object.values(erro.errors || {}).map((campo) => campo.message)
);

async function mostrarFormulario(res, consulta, erros = [], status = 200) {
  const animais = await Animal.find()
    .populate('tutorId', 'nome')
    .sort({ nome: 1 });

  return res.status(status).render('consultas/form', {
    consulta,
    animais,
    situacoes: SITUACOES,
    erros
  });
}

function intervaloDoDia(data) {
  const inicio = new Date(`${data}T00:00:00${DESLOCAMENTO}`);

  if (Number.isNaN(inicio.getTime())) {
    return null;
  }

  const fim = new Date(inicio.getTime() + 24 * 60 * 60 * 1000);

  return { $gte: inicio, $lt: fim };
}

router.get('/', async (req, res, next) => {
  try {
    const filtros = {
      animal: texto(req.query.animal),
      veterinario: texto(req.query.veterinario),
      data: texto(req.query.data),
      situacao: texto(req.query.situacao)
    };

    const filtro = {};

    if (filtros.animal) {
      const regex = new RegExp(escaparRegex(filtros.animal), 'i');
      const animaisEncontrados = await Animal
        .find({ nome: regex })
        .distinct('_id');

      filtro.animalId = { $in: animaisEncontrados };
    }

    if (filtros.veterinario) {
      filtro.veterinario = new RegExp(
        escaparRegex(filtros.veterinario),
        'i'
      );
    }

    if (filtros.data) {
      const intervalo = intervaloDoDia(filtros.data);

      if (intervalo) {
        filtro.dataHora = intervalo;
      }
    }

    if (SITUACOES.includes(filtros.situacao)) {
      filtro.situacao = filtros.situacao;
    }

    const consultas = await Consulta.find(filtro)
      .populate({
        path: 'animalId',
        populate: { path: 'tutorId', select: 'nome' }
      })
      .sort({ dataHora: -1 });

    res.render('consultas/index', {
      consultas,
      filtros,
      situacoes: SITUACOES,
      fuso: FUSO,
      sucesso: texto(req.query.sucesso),
      aviso: texto(req.query.aviso)
    });
  } catch (erro) {
    next(erro);
  }
});

router.get('/novo', async (req, res, next) => {
  try {
    await mostrarFormulario(res, { situacao: 'Agendada' });
  } catch (erro) {
    next(erro);
  }
});

router.post('/', async (req, res, next) => {
  const dados = dadosDoFormulario(req.body);

  try {
    if (
      !mongoose.isValidObjectId(dados.animalId) ||
      !(await Animal.exists({ _id: dados.animalId }))
    ) {
      return mostrarFormulario(
        res,
        dados,
        ['Selecione um animal válido.'],
        422
      );
    }

    await Consulta.create(dados);

    const mensagem = encodeURIComponent('Consulta cadastrada com sucesso.');
    res.redirect(`/consultas?sucesso=${mensagem}`);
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

    const consulta = await Consulta.findById(req.params.id);

    if (!consulta) {
      return res.sendStatus(404);
    }

    await mostrarFormulario(res, consulta);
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
    if (
      !mongoose.isValidObjectId(dados.animalId) ||
      !(await Animal.exists({ _id: dados.animalId }))
    ) {
      return mostrarFormulario(
        res,
        { ...dados, _id: req.params.id },
        ['Selecione um animal válido.'],
        422
      );
    }

    const consulta = await Consulta.findByIdAndUpdate(
      req.params.id,
      dados,
      { new: true, runValidators: true }
    );

    if (!consulta) {
      return res.sendStatus(404);
    }

    const mensagem = encodeURIComponent('Consulta atualizada com sucesso.');
    res.redirect(`/consultas?sucesso=${mensagem}`);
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
    const consulta = await Consulta.findByIdAndDelete(req.params.id);

    if (!consulta) {
      return res.sendStatus(404);
    }

    const mensagem = encodeURIComponent('Consulta excluída com sucesso.');
    res.redirect(`/consultas?sucesso=${mensagem}`);
  } catch (erro) {
    next(erro);
  }
});

module.exports = router;