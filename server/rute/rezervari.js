// Rutele pentru rezervări: lista pe o lună, detalii, creare, check-in, check-out, anulare.
const express = require('express');
const { query, tranzactie } = require('../db');
const { calculeazaRezervare, rotunjeste } = require('../calcule');
const { eroareValidare, esteData } = require('../validare');

const router = express.Router();

// GET /api/rezervari?luna=2027-01 – rezervările care au cel puțin o noapte în lună (raportul 2.2)
router.get('/', async (req, res) => {
  const luna = req.query.luna || '';
  if (!/^\d{4}-\d{2}$/.test(luna)) {
    throw eroareValidare('Luna trebuie dată ca an-lună, ex. 2027-01');
  }
  const [an, l] = luna.split('-').map(Number);
  const primaZi = `${luna}-01`;
  const primaZiLunaUrmatoare = l === 12 ? `${an + 1}-01-01` : `${an}-${String(l + 1).padStart(2, '0')}-01`;

  res.json(await query(`
    SELECT r.id, c.numar AS camera, cl.nume, cl.prenume,
           r.data_sosire, r.data_plecare, r.nr_ocupanti, r.stare, r.avans,
           u.nume_complet AS operator
    FROM rezervare r
    JOIN camera c     ON c.id  = r.id_camera
    JOIN client cl    ON cl.id = r.id_client
    JOIN utilizator u ON u.id  = r.creat_de
    WHERE r.data_sosire  < @prima_zi_luna_urmatoare
      AND r.data_plecare > @prima_zi
      AND r.stare <> 'anulata'
    ORDER BY r.data_sosire, c.numar`,
    { prima_zi: primaZi, prima_zi_luna_urmatoare: primaZiLunaUrmatoare }));
});

// GET /api/rezervari/7 – o rezervare, cu ocupanții, chitanțele și calculul sumelor
router.get('/:id', async (req, res) => {
  const p = { id: Number(req.params.id) };
  const rezervare = (await query(`
    SELECT r.*, c.numar AS camera, u.nume_complet AS operator
    FROM rezervare r
    JOIN camera c     ON c.id = r.id_camera
    JOIN utilizator u ON u.id = r.creat_de
    WHERE r.id = @id`, p))[0];
  if (!rezervare) {
    return res.status(404).json({ eroare: 'Rezervarea nu există' });
  }
  rezervare.ocupanti = await query(`
    SELECT cl.id, cl.nume, cl.prenume, cl.cnp
    FROM ocupant o JOIN client cl ON cl.id = o.id_client
    WHERE o.id_rezervare = @id ORDER BY cl.nume, cl.prenume`, p);
  rezervare.chitante = await query(`
    SELECT ch.id, ch.data_emiterii, ch.suma, ch.tip, u.nume_complet AS operator
    FROM chitanta ch JOIN utilizator u ON u.id = ch.emisa_de
    WHERE ch.id_rezervare = @id ORDER BY ch.id`, p);
  rezervare.calcul = calculeazaRezervare(rezervare.tarif_noapte, rezervare.data_sosire, rezervare.data_plecare);
  res.json(rezervare);
});

// POST /api/rezervari – rezervare nouă, cu ocupanții și chitanța de avans
// Corpul cererii: { id_client, id_camera, data_sosire, data_plecare, alti_ocupanti: [id, ...] }
router.post('/', async (req, res) => {
  const { id_client, id_camera, data_sosire, data_plecare } = req.body;
  const altiOcupanti = req.body.alti_ocupanti || [];
  const ocupanti = [id_client, ...altiOcupanti].map(Number);   // titularul este și el ocupant

  if (!id_client || !id_camera) {
    throw eroareValidare('Alegeți camera și titularul');
  }
  if (!esteData(data_sosire) || !esteData(data_plecare) || data_plecare <= data_sosire) {
    throw eroareValidare('Data plecării trebuie să fie după data sosirii');
  }
  if (new Set(ocupanti).size !== ocupanti.length) {
    throw eroareValidare('O persoană apare de două ori printre ocupanți');
  }

  // Totul se face într-o tranzacție: rezervarea, ocupanții și chitanța se salvează împreună.
  const rezultat = await tranzactie(async (q) => {
    const camera = (await q(`
      SELECT t.nr_paturi, tf.pret_noapte
      FROM camera c
      JOIN tip_camera t ON t.id = c.id_tip_camera
      LEFT JOIN tarif tf ON tf.id_tip_camera = t.id AND tf.nr_ocupanti = @nr_ocupanti
      WHERE c.id = @id_camera`,
      { id_camera, nr_ocupanti: ocupanti.length }))[0];
    if (!camera) {
      throw eroareValidare('Camera nu există');
    }
    if (ocupanti.length > camera.nr_paturi) {
      throw eroareValidare(`Camera are doar ${camera.nr_paturi} paturi`);
    }
    if (camera.pret_noapte === null) {
      throw eroareValidare('Nu există tarif pentru acest număr de ocupanți');
    }

    // O cameră nu poate avea două rezervări active care se suprapun.
    const suprapuneri = await q(`
      SELECT COUNT(*) AS numar FROM rezervare
      WHERE id_camera = @id_camera
        AND stare IN ('rezervata', 'cazat')
        AND data_sosire  < @data_plecare
        AND data_plecare > @data_sosire`,
      { id_camera, data_sosire, data_plecare });
    if (suprapuneri[0].numar > 0) {
      throw eroareValidare('Camera este deja rezervată în această perioadă');
    }

    const calcul = calculeazaRezervare(camera.pret_noapte, data_sosire, data_plecare);

    const rezervare = (await q(`
      INSERT INTO rezervare (id_client, id_camera, data_sosire, data_plecare, nr_ocupanti,
                             tarif_noapte, avans, stare, creat_de)
      OUTPUT INSERTED.id
      VALUES (@id_client, @id_camera, @data_sosire, @data_plecare, @nr_ocupanti,
              @tarif_noapte, @avans, 'rezervata', @creat_de)`,
      {
        id_client, id_camera, data_sosire, data_plecare, nr_ocupanti: ocupanti.length,
        tarif_noapte: camera.pret_noapte, avans: calcul.avans, creat_de: req.utilizator.id,
      }))[0];

    for (const id of ocupanti) {
      const client = await q('SELECT id FROM client WHERE id = @id', { id });
      if (client.length === 0) {
        throw eroareValidare(`Clientul cu id-ul ${id} nu există`);   // tranzacția se anulează
      }
      await q('INSERT INTO ocupant (id_rezervare, id_client) VALUES (@id_rezervare, @id_client)',
        { id_rezervare: rezervare.id, id_client: id });
    }

    const chitanta = (await q(`
      INSERT INTO chitanta (id_rezervare, data_emiterii, suma, tip, emisa_de)
      OUTPUT INSERTED.id
      VALUES (@id_rezervare, CAST(GETDATE() AS DATE), @suma, 'avans', @emisa_de)`,
      { id_rezervare: rezervare.id, suma: calcul.avans, emisa_de: req.utilizator.id }))[0];

    return { id: rezervare.id, id_chitanta: chitanta.id, ...calcul };
  });

  res.status(201).json(rezultat);
});

// Citește starea unei rezervări și verifică dacă permite operația cerută.
async function verificaStare(q, id, stareNecesara, operatie) {
  const rezervare = (await q('SELECT * FROM rezervare WHERE id = @id', { id }))[0];
  if (!rezervare) {
    throw eroareValidare('Rezervarea nu există');
  }
  if (rezervare.stare !== stareNecesara) {
    throw eroareValidare(`${operatie} se poate face doar pentru o rezervare în starea „${stareNecesara}”`);
  }
  return rezervare;
}

// POST /api/rezervari/7/checkin – clientul a sosit: rezervata → cazat
router.post('/:id/checkin', async (req, res) => {
  const id = Number(req.params.id);
  await verificaStare(query, id, 'rezervata', 'Check-in-ul');
  await query("UPDATE rezervare SET stare = 'cazat' WHERE id = @id", { id });
  res.json({ id, stare: 'cazat' });
});

// POST /api/rezervari/7/checkout – clientul pleacă: se emite chitanța pentru rest, cazat → finalizata
router.post('/:id/checkout', async (req, res) => {
  const id = Number(req.params.id);
  const rezultat = await tranzactie(async (q) => {
    const rezervare = await verificaStare(q, id, 'cazat', 'Check-out-ul');
    const calcul = calculeazaRezervare(rezervare.tarif_noapte, rezervare.data_sosire, rezervare.data_plecare);

    const platit = (await q(
      'SELECT COALESCE(SUM(suma), 0) AS suma FROM chitanta WHERE id_rezervare = @id', { id }))[0].suma;
    const rest = rotunjeste(calcul.total - platit);

    let idChitanta = null;
    if (rest > 0) {
      idChitanta = (await q(`
        INSERT INTO chitanta (id_rezervare, data_emiterii, suma, tip, emisa_de)
        OUTPUT INSERTED.id
        VALUES (@id, CAST(GETDATE() AS DATE), @suma, 'rest', @emisa_de)`,
        { id, suma: rest, emisa_de: req.utilizator.id }))[0].id;
    }
    await q("UPDATE rezervare SET stare = 'finalizata' WHERE id = @id", { id });
    return { id, ...calcul, platit, rest, id_chitanta: idChitanta };
  });
  res.json(rezultat);
});

// POST /api/rezervari/7/anulare – rezervata → anulata (avansul nu se returnează)
router.post('/:id/anulare', async (req, res) => {
  const id = Number(req.params.id);
  await verificaStare(query, id, 'rezervata', 'Anularea');
  await query("UPDATE rezervare SET stare = 'anulata' WHERE id = @id", { id });
  res.json({ id, stare: 'anulata' });
});

module.exports = router;
