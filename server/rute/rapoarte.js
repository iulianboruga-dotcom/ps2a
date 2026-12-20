// Rutele pentru rapoarte. Interogările sunt aceleași ca în sql/03_rapoarte.sql.
// (Camerele ocupate vin din /api/camere, rezervările pe lună din /api/rezervari,
//  inventarul și consumabilele unei camere din /api/camere/:id.)
const express = require('express');
const { query } = require('../db');
const { eroareValidare, esteData } = require('../validare');

const router = express.Router();

function citesteData(req) {
  if (!esteData(req.query.data)) {
    throw eroareValidare('Alegeți o dată validă');
  }
  return req.query.data;
}

// GET /api/rapoarte/clienti?data=2027-01-15 – toți clienții din hotel la o dată (raportul 2.3)
router.get('/clienti', async (req, res) => {
  res.json(await query(`
    SELECT cl.id, cl.nume, cl.prenume, cl.cnp, cl.serie_ci, cl.numar_ci,
           cl.data_nasterii, cl.adresa, cl.telefon,
           c.numar AS camera, r.data_sosire, r.data_plecare,
           CASE WHEN cl.id = r.id_client THEN 1 ELSE 0 END AS este_titular
    FROM rezervare r
    JOIN ocupant o ON o.id_rezervare = r.id
    JOIN client cl ON cl.id = o.id_client
    JOIN camera c  ON c.id  = r.id_camera
    WHERE r.data_sosire  <= @data
      AND r.data_plecare >  @data
      AND r.stare IN ('cazat', 'finalizata')
    ORDER BY c.numar, este_titular DESC, cl.nume`, { data: citesteData(req) }));
});

// GET /api/rapoarte/incasari-cheltuieli – totalurile pe luni (rapoartele 2.4 și 2.5)
router.get('/incasari-cheltuieli', async (req, res) => {
  const incasari = await query(`
    SELECT FORMAT(data_emiterii, 'yyyy-MM') AS luna, COUNT(*) AS nr_chitante, SUM(suma) AS total_incasat
    FROM chitanta
    GROUP BY FORMAT(data_emiterii, 'yyyy-MM')
    ORDER BY luna`);
  const cheltuieli = await query(`
    SELECT FORMAT(data, 'yyyy-MM') AS luna, SUM(cantitate * pret_unitar) AS total_cheltuieli
    FROM aprovizionare
    GROUP BY FORMAT(data, 'yyyy-MM')
    ORDER BY luna`);
  res.json({ incasari, cheltuieli });
});

// GET /api/rapoarte/necesar?data=2027-01-15 – consumabilele necesare în hotel într-o zi (raportul 2.7b)
router.get('/necesar', async (req, res) => {
  res.json(await query(`
    SELECT co.denumire, co.unitate_masura, SUM(n.cantitate_zilnica) AS necesar
    FROM rezervare r
    JOIN necesar_consumabil n ON n.id_camera = r.id_camera
    JOIN consumabil co        ON co.id = n.id_consumabil
    WHERE r.data_sosire  <= @data
      AND r.data_plecare >  @data
      AND r.stare <> 'anulata'
    GROUP BY co.denumire, co.unitate_masura
    ORDER BY co.denumire`, { data: citesteData(req) }));
});

module.exports = router;
