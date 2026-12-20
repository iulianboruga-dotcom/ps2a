// Autentificarea recepționerilor.
// 1. POST /api/login verifică parola și întoarce un token.
// 2. verificaToken rulează înaintea tuturor celorlalte rute și refuză cererile fără token valid.
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('./db');

const router = express.Router();

router.post('/login', async (req, res) => {
  const { username, parola } = req.body;
  const linii = await query(
    'SELECT id, parola_hash, nume_complet FROM utilizator WHERE username = @username',
    { username: username || '' }
  );
  const utilizator = linii[0];

  // compareSync compară parola primită cu hash-ul salvat în baza de date
  if (!utilizator || !bcrypt.compareSync(parola || '', utilizator.parola_hash)) {
    return res.status(401).json({ eroare: 'Utilizator sau parolă greșită' });
  }

  // Tokenul conține id-ul și numele utilizatorului, semnate cu cheia secretă din .env.
  // Nu poate fi modificat fără cheie, deci serverul poate avea încredere în el.
  const token = jwt.sign(
    { id: utilizator.id, nume: utilizator.nume_complet },
    process.env.JWT_SECRET,
    { expiresIn: '12h' }
  );
  res.json({ token, nume: utilizator.nume_complet });
});

// Verifică tokenul trimis în antetul „Authorization: Bearer <token>”.
// Dacă e valid, pune utilizatorul în req.utilizator, ca rutele să știe cine lucrează.
function verificaToken(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    req.utilizator = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ eroare: 'Trebuie să vă autentificați' });
  }
}

module.exports = { router, verificaToken };
