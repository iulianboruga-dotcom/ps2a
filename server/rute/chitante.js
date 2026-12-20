// Rutele pentru chitanțe: lista și o chitanță pentru tipărire.
const express = require('express');
const { query } = require('../db');

const router = express.Router();

// Coloanele comune pentru listă și pentru o singură chitanță
const SELECT_CHITANTA = `
  SELECT ch.id, ch.data_emiterii, ch.suma, ch.tip, ch.id_rezervare,
         cl.nume, cl.prenume, cl.cnp, c.numar AS camera,
         r.data_sosire, r.data_plecare, u.nume_complet AS operator
  FROM chitanta ch
  JOIN rezervare r  ON r.id  = ch.id_rezervare
  JOIN client cl    ON cl.id = r.id_client
  JOIN camera c     ON c.id  = r.id_camera
  JOIN utilizator u ON u.id  = ch.emisa_de`;

// GET /api/chitante – toate chitanțele, cele mai noi primele
router.get('/', async (req, res) => {
  res.json(await query(SELECT_CHITANTA + ' ORDER BY ch.id DESC'));
});

// GET /api/chitante/12 – o chitanță, pentru pagina de tipărire
router.get('/:id', async (req, res) => {
  const chitanta = (await query(SELECT_CHITANTA + ' WHERE ch.id = @id', { id: Number(req.params.id) }))[0];
  if (!chitanta) {
    return res.status(404).json({ eroare: 'Chitanța nu există' });
  }
  res.json(chitanta);
});

module.exports = router;
