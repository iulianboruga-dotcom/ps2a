// Rutele pentru clienți: căutare și adăugare.
const express = require('express');
const { query } = require('../db');
const { eroareValidare, esteData } = require('../validare');

const router = express.Router();

// GET /api/clienti?cautare=pop – clienții al căror nume, prenume sau CNP conține textul
router.get('/', async (req, res) => {
  const cautare = '%' + (req.query.cautare || '') + '%';
  res.json(await query(`
    SELECT * FROM client
    WHERE nume LIKE @cautare OR prenume LIKE @cautare OR cnp LIKE @cautare
    ORDER BY nume, prenume`, { cautare }));
});

// POST /api/clienti – adaugă un client cu datele din buletin
router.post('/', async (req, res) => {
  const c = req.body;
  if (!c.nume || !c.prenume || !c.adresa) {
    throw eroareValidare('Numele, prenumele și adresa sunt obligatorii');
  }
  if (!/^\d{13}$/.test(c.cnp || '')) {
    throw eroareValidare('CNP-ul trebuie să aibă exact 13 cifre');
  }
  if (!/^[A-Za-z]{2}$/.test(c.serie_ci || '') || !/^\d{6}$/.test(c.numar_ci || '')) {
    throw eroareValidare('Seria buletinului are 2 litere, iar numărul are 6 cifre');
  }
  if (!esteData(c.data_nasterii)) {
    throw eroareValidare('Data nașterii nu este validă');
  }

  const existent = await query('SELECT id FROM client WHERE cnp = @cnp', { cnp: c.cnp });
  if (existent.length > 0) {
    throw eroareValidare('Există deja un client cu acest CNP');
  }

  // OUTPUT INSERTED.id întoarce id-ul generat pentru clientul nou
  const linii = await query(`
    INSERT INTO client (nume, prenume, cnp, serie_ci, numar_ci, data_nasterii, adresa, telefon)
    OUTPUT INSERTED.id
    VALUES (@nume, @prenume, @cnp, @serie_ci, @numar_ci, @data_nasterii, @adresa, @telefon)`,
    {
      nume: c.nume, prenume: c.prenume, cnp: c.cnp,
      serie_ci: c.serie_ci.toUpperCase(), numar_ci: c.numar_ci,
      data_nasterii: c.data_nasterii, adresa: c.adresa, telefon: c.telefon || null,
    });
  res.status(201).json({ id: linii[0].id });
});

module.exports = router;
