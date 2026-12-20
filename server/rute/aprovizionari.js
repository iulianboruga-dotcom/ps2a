// Rutele pentru aprovizionări: lista, consumabilele disponibile, adăugarea.
const express = require('express');
const { query } = require('../db');
const { eroareValidare, esteData } = require('../validare');

const router = express.Router();

// GET /api/aprovizionari – toate aprovizionările, cele mai noi primele
router.get('/', async (req, res) => {
  res.json(await query(`
    SELECT a.id, a.data, co.denumire AS consumabil, co.unitate_masura, a.cantitate, a.pret_unitar,
           a.cantitate * a.pret_unitar AS valoare, a.furnizor, u.nume_complet AS operator
    FROM aprovizionare a
    JOIN consumabil co ON co.id = a.id_consumabil
    JOIN utilizator u  ON u.id  = a.inregistrata_de
    ORDER BY a.data DESC, a.id DESC`));
});

// GET /api/aprovizionari/consumabile – lista pentru câmpul de selecție din formular
router.get('/consumabile', async (req, res) => {
  res.json(await query('SELECT id, denumire, unitate_masura FROM consumabil ORDER BY denumire'));
});

// POST /api/aprovizionari – înregistrează o cumpărare de consumabile
router.post('/', async (req, res) => {
  const a = req.body;
  const cantitate = Number(a.cantitate);
  const pretUnitar = Number(a.pret_unitar);
  if (!esteData(a.data)) {
    throw eroareValidare('Data nu este validă');
  }
  if (!a.id_consumabil) {
    throw eroareValidare('Alegeți consumabilul');
  }
  if (!(cantitate > 0) || !(pretUnitar > 0)) {
    throw eroareValidare('Cantitatea și prețul trebuie să fie mai mari decât 0');
  }

  const linii = await query(`
    INSERT INTO aprovizionare (data, id_consumabil, cantitate, pret_unitar, furnizor, inregistrata_de)
    OUTPUT INSERTED.id
    VALUES (@data, @id_consumabil, @cantitate, @pret_unitar, @furnizor, @inregistrata_de)`,
    {
      data: a.data, id_consumabil: Number(a.id_consumabil), cantitate, pret_unitar: pretUnitar,
      furnizor: a.furnizor || null, inregistrata_de: req.utilizator.id,
    });
  res.status(201).json({ id: linii[0].id });
});

module.exports = router;
