-- =============================================================================
-- 03_rapoarte.sql – vederea pentru starea camerelor și interogările de raport
--
-- Se rulează după 02_date_test.sql. Partea 1 creează vederea (o singură dată).
-- Partea 2 conține rapoartele cerute; parametrii se schimbă în blocul DECLARE.
-- Aceleași interogări sunt folosite de server (server/rute/*.js).
-- =============================================================================

-- ======================================================= 1. vederea ===

-- Starea fiecărei camere: ocupată sau nu, data ocupării și a eliberării,
-- data următoarei rezervări. Nu se stochează nicăieri: se calculează mereu
-- din rezervări, ca să nu poată contrazice rezervările.
DROP VIEW IF EXISTS v_stare_camera;
GO

CREATE VIEW v_stare_camera AS
SELECT c.id,
       c.numar,
       c.etaj,
       t.denumire  AS tip,
       t.nr_paturi,
       CASE WHEN r.id IS NULL THEN 0 ELSE 1 END AS ocupata,
       r.data_sosire  AS data_ocuparii,
       r.data_plecare AS data_eliberarii,
       (SELECT MIN(r2.data_sosire)
          FROM rezervare r2
         WHERE r2.id_camera = c.id
           AND r2.stare = 'rezervata') AS urmatoarea_rezervare
FROM camera c
JOIN tip_camera t ON t.id = c.id_tip_camera
LEFT JOIN rezervare r ON r.id_camera = c.id AND r.stare = 'cazat';
GO


-- ===================================================== 2. rapoartele ===

-- Parametrii rapoartelor
DECLARE @data          DATE = CAST(GETDATE() AS DATE);                    -- ziua pentru rapoartele 2.3 și 2.7
DECLARE @prima_zi      DATE = DATEFROMPARTS(YEAR(@data), MONTH(@data), 1); -- luna pentru raportul 2.2
DECLARE @prima_zi_luna_urmatoare DATE = DATEADD(MONTH, 1, @prima_zi);
DECLARE @id_camera     INT  = 1;                                          -- camera pentru 2.6 și 2.7
DECLARE @sosire        DATE = DATEADD(DAY, 3, @data);                     -- perioada pentru 2.8
DECLARE @plecare       DATE = DATEADD(DAY, 6, @data);
DECLARE @nr_ocupanti   INT  = 2;


-- 2.1 Camerele ocupate în acest moment
SELECT numar, tip, data_ocuparii, data_eliberarii
FROM v_stare_camera
WHERE ocupata = 1
ORDER BY numar;


-- 2.2 Situația rezervărilor pe o lună
-- Intră orice rezervare care are cel puțin o noapte în lună,
-- inclusiv cele care încep în luna precedentă sau se termină în cea următoare.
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
ORDER BY r.data_sosire, c.numar;


-- 2.3 Toți clienții aflați în hotel la o anumită dată, cu toate datele lor
-- O persoană e în hotel în noaptea de @data dacă a sosit cel târziu atunci
-- și pleacă după acea zi.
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
ORDER BY c.numar, este_titular DESC, cl.nume;


-- 2.4 Încasările lunare (suma chitanțelor emise în fiecare lună)
SELECT FORMAT(data_emiterii, 'yyyy-MM') AS luna,
       COUNT(*)  AS nr_chitante,
       SUM(suma) AS total_incasat
FROM chitanta
GROUP BY FORMAT(data_emiterii, 'yyyy-MM')
ORDER BY luna;


-- 2.5 Cheltuielile lunare (valoarea aprovizionărilor din fiecare lună)
SELECT FORMAT(data, 'yyyy-MM') AS luna,
       SUM(cantitate * pret_unitar) AS total_cheltuieli
FROM aprovizionare
GROUP BY FORMAT(data, 'yyyy-MM')
ORDER BY luna;


-- 2.6 Lista de inventar (mijloace fixe) pentru o cameră
SELECT m.denumire, i.cantitate
FROM inventar_camera i
JOIN mijloc_fix m ON m.id = i.id_mijloc_fix
WHERE i.id_camera = @id_camera
ORDER BY m.denumire;


-- 2.7a Necesarul zilnic de consumabile pentru o cameră
SELECT co.denumire, co.unitate_masura, n.cantitate_zilnica
FROM necesar_consumabil n
JOIN consumabil co ON co.id = n.id_consumabil
WHERE n.id_camera = @id_camera
ORDER BY co.denumire;


-- 2.7b Necesarul de consumabile pe tot hotelul într-o zi
-- (adunat pe camerele care au oaspeți în acea zi: rezervări viitoare, în curs sau încheiate)
SELECT co.denumire, co.unitate_masura, SUM(n.cantitate_zilnica) AS necesar
FROM rezervare r
JOIN necesar_consumabil n ON n.id_camera = r.id_camera
JOIN consumabil co        ON co.id = n.id_consumabil
WHERE r.data_sosire  <= @data
  AND r.data_plecare >  @data
  AND r.stare <> 'anulata'
GROUP BY co.denumire, co.unitate_masura
ORDER BY co.denumire;


-- 2.8 Camerele libere într-o perioadă, pentru un număr de ocupanți, cu prețul
-- Legătura cu TARIF păstrează doar camerele care au tarif pentru acest număr
-- de ocupanți, deci și doar pe cele cu destule paturi.
-- Două perioade se suprapun dacă una începe înainte ca cealaltă să se termine.
SELECT c.id, c.numar, t.denumire AS tip, t.nr_paturi, tf.pret_noapte
FROM camera c
JOIN tip_camera t ON t.id = c.id_tip_camera
JOIN tarif tf     ON tf.id_tip_camera = t.id AND tf.nr_ocupanti = @nr_ocupanti
WHERE NOT EXISTS (
        SELECT 1
        FROM rezervare r
        WHERE r.id_camera = c.id
          AND r.stare IN ('rezervata', 'cazat')
          AND r.data_sosire  < @plecare
          AND r.data_plecare > @sosire)
ORDER BY tf.pret_noapte, c.numar;
