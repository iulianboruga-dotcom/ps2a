// Rutele pentru camere: lista cu starea lor, camerele libere, detaliile unei camere.
const express = require('express');
const { query } = require('../db');
const { calculeazaRezervare } = require('../calcule');
const { eroareValidare, esteData } = require('../validare');

const router = express.Router();

// GET /api/camere – toate camerele, cu starea calculată de vederea v_stare_camera
router.get('/', async (req, res) => {
  res.json(await query('SELECT * FROM v_stare_camera ORDER BY numar'));
});

// GET /api/camere/libere?sosire=2027-01-20&plecare=2027-01-25&ocupanti=2
// Camerele libere în perioadă, cu prețul și calculul (total, reducere, avans) pentru fiecare.
router.get('/libere', async (req, res) => {
  const { sosire, plecare } = req.query;
  const ocupanti = Number(req.query.ocupanti);
  if (!esteData(sosire) || !esteData(plecare) || plecare <= sosire) {
    throw eroareValidare('Data plecării trebuie să fie după data sosirii');
  }
  if (!(ocupanti >= 1)) {
    throw eroareValidare('Numărul de ocupanți trebuie să fie cel puțin 1');
  }

  // Aceeași interogare ca raportul 2.8 din sql/03_rapoarte.sql
  const camere = await query(`
    SELECT c.id, c.numar, t.denumire AS tip, t.nr_paturi, tf.pret_noapte
    FROM camera c
    JOIN tip_camera t ON t.id = c.id_tip_camera
    JOIN tarif tf     ON tf.id_tip_camera = t.id AND tf.nr_ocupanti = @nr_ocupanti
    WHERE NOT EXISTS (
            SELECT 1 FROM rezervare r
            WHERE r.id_camera = c.id
              AND r.stare IN ('rezervata', 'cazat')
              AND r.data_sosire  < @plecare
              AND r.data_plecare > @sosire)
    ORDER BY tf.pret_noapte, c.numar`,
    { sosire, plecare, nr_ocupanti: ocupanti });

  // la fiecare cameră adăugăm nopțile, totalul, reducerea și avansul
  res.json(camere.map((c) => ({ ...c, ...calculeazaRezervare(c.pret_noapte, sosire, plecare) })));
});

// GET /api/camere/5 – o cameră, cu dotările, inventarul și necesarul de consumabile
router.get('/:id', async (req, res) => {
  const p = { id: Number(req.params.id) };
  const camera = (await query('SELECT * FROM v_stare_camera WHERE id = @id', p))[0];
  if (!camera) {
    return res.status(404).json({ eroare: 'Camera nu există' });
  }

  const dotari = await query(`
    SELECT d.denumire FROM camera_dotare cd JOIN dotare d ON d.id = cd.id_dotare
    WHERE cd.id_camera = @id ORDER BY d.denumire`, p);
  camera.dotari = dotari.map((d) => d.denumire);

  // raportul 2.6: lista de inventar
  camera.inventar = await query(`
    SELECT m.denumire, i.cantitate FROM inventar_camera i JOIN mijloc_fix m ON m.id = i.id_mijloc_fix
    WHERE i.id_camera = @id ORDER BY m.denumire`, p);

  // raportul 2.7a: necesarul zilnic de consumabile
  camera.consumabile = await query(`
    SELECT co.denumire, co.unitate_masura, n.cantitate_zilnica
    FROM necesar_consumabil n JOIN consumabil co ON co.id = n.id_consumabil
    WHERE n.id_camera = @id ORDER BY co.denumire`, p);

  res.json(camera);
});

module.exports = router;
