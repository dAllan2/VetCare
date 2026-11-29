require('dotenv').config();

const methodOverride = require('method-override');
const express = require('express');
const path = require('path');

const conectarBanco = require('./src/config/database');
const tutoresRoutes = require('./src/routes/tutores');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'));
app.use('/tutores', tutoresRoutes);
app.use('/animais', require('./src/routes/animais'));
app.use('/consultas', require('./src/routes/consultas'));

const dashboardRoutes = require('./src/routes/dashboard');
app.use('/', dashboardRoutes);

async function iniciarServidor() {
  try {
    await conectarBanco();

    app.listen(PORT, () => {
      console.log(`VetCare disponível em http://localhost:${PORT}`);
    });
  } catch (erro) {
    console.error('Erro ao iniciar o VetCare:', erro.message);
    process.exit(1);
  }
}

iniciarServidor();