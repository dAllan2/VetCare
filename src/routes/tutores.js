const express = require('express');
const mongoose = require('mongoose');
const Tutor = require('../models/Tutor');
const Animal = require('../models/Animal');

const router = express.Router();

const texto = (valor) => (
  typeof valor === 'string' ? valor.trim() : ''
);

const escaparRegex = (valor) => (
  valor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
);

const dadosDoFormulario = (body) => ({
  nome: body.nome,
  telefone: body.telefone,
  email: body.email,
  endereco: body.endereco,
  ativo: body.ativo !== 'false'
});

const mensagensDeValidacao = (erro) => (
  Object.values(erro.errors || {}).map((campo) => campo.message)
);

router.get('/', async (req, res, next) => {
  try {
    const busca = texto(req.query.busca);
    const regex = busca ? new RegExp(escaparRegex(busca), 'i') : null;

    const filtro = regex
      ? {
          $or: [
            { nome: regex },
            { telefone: regex },
            { email: regex }
          ]
        }
      : {};

    const tutores = await Tutor.find(filtro).sort({ nome: 1 });

    res.render('tutores/index', {
      tutores,
      busca,
      sucesso: texto(req.query.sucesso),
      aviso: texto(req.query.aviso)
    });
  } catch (erro) {
    next(erro);
  }
});

router.get('/novo', (req, res) => {
  res.render('tutores/form', {
    tutor: { ativo: true },
    erros: []
  });
});

router.post('/', async (req, res, next) => {
  const dados = dadosDoFormulario(req.body);

  try {
    await Tutor.create(dados);

    const mensagem = encodeURIComponent('Tutor cadastrado com sucesso.');
    res.redirect(`/tutores?sucesso=${mensagem}`);
  } catch (erro) {
    if (erro.name === 'ValidationError') {
      return res.status(422).render('tutores/form', {
        tutor: dados,
        erros: mensagensDeValidacao(erro)
      });
    }

    next(erro);
  }
});

router.get('/:id/editar', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.sendStatus(404);
    }

    const tutor = await Tutor.findById(req.params.id);

    if (!tutor) {
      return res.sendStatus(404);
    }

    res.render('tutores/form', { tutor, erros: [] });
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
    const tutor = await Tutor.findByIdAndUpdate(
      req.params.id,
      dados,
      { new: true, runValidators: true }
    );

    if (!tutor) {
      return res.sendStatus(404);
    }

    const mensagem = encodeURIComponent('Tutor atualizado com sucesso.');
    res.redirect(`/tutores?sucesso=${mensagem}`);
  } catch (erro) {
    if (erro.name === 'ValidationError') {
      return res.status(422).render('tutores/form', {
        tutor: { ...dados, _id: req.params.id },
        erros: mensagensDeValidacao(erro)
      });
    }

    next(erro);
  }
});

router.delete('/:id', async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.sendStatus(404);
  }

  try {
    const possuiAnimais = await Animal.exists({ tutorId: req.params.id });

    if (possuiAnimais) {
      const aviso = encodeURIComponent(
        'Este tutor possui animais cadastrados e não pode ser excluído.'
      );
      return res.redirect(`/tutores?aviso=${aviso}`);
    }

    const tutor = await Tutor.findByIdAndDelete(req.params.id);

    if (!tutor) {
      return res.sendStatus(404);
    }

    const mensagem = encodeURIComponent('Tutor excluído com sucesso.');
    res.redirect(`/tutores?sucesso=${mensagem}`);
  } catch (erro) {
    next(erro);
  }
});

module.exports = router;