-- =============================================================================
-- 02_date_test.sql – introduce datele de test
--
-- Se rulează după 01_schema.sql, pe tabele goale: id-urile (generate automat)
-- pornesc de la 1, iar scriptul se bazează pe asta (ex. camera 1 = 101).
--
-- Datele rezervărilor sunt calculate față de ziua de azi (@azi), ca la demo
-- să existe mereu camere ocupate acum, rezervări viitoare și sejururi trecute.
--
-- Toți utilizatorii au parola: parola123
-- =============================================================================

DECLARE @azi DATE = CAST(GETDATE() AS DATE);


-- ---------------------------------------------------------------- camere ---

INSERT INTO tip_camera (denumire, nr_incaperi, nr_paturi) VALUES
    (N'Dublă',               1, 2),    -- id 1
    (N'Triplă',              1, 3),    -- id 2
    (N'Apartament 1 cameră', 1, 2),    -- id 3
    (N'Apartament 2 camere', 2, 4);    -- id 4

INSERT INTO camera (numar, etaj, id_tip_camera) VALUES
    ('101', 1, 1),    -- id 1
    ('102', 1, 1),    -- id 2
    ('103', 1, 2),    -- id 3
    ('104', 1, 1),    -- id 4
    ('201', 2, 1),    -- id 5
    ('202', 2, 2),    -- id 6
    ('203', 2, 3),    -- id 7
    ('204', 2, 4),    -- id 8
    ('301', 3, 3),    -- id 9
    ('302', 3, 4);    -- id 10

INSERT INTO dotare (denumire) VALUES
    (N'TV'), (N'Frigider'), (N'Aer condiționat'), (N'Minibar'), (N'Seif'), (N'Balcon');
    -- id-uri 1..6, în ordinea de mai sus

INSERT INTO camera_dotare (id_camera, id_dotare) VALUES
    (1, 1), (1, 3),
    (2, 1), (2, 3),
    (3, 1), (3, 2), (3, 3),
    (4, 1), (4, 2), (4, 3),
    (5, 1), (5, 2), (5, 3), (5, 6),
    (6, 1), (6, 2), (6, 3),
    (7, 1), (7, 2), (7, 3), (7, 4), (7, 5), (7, 6),
    (8, 1), (8, 2), (8, 3), (8, 4), (8, 5), (8, 6),
    (9, 1), (9, 2), (9, 3), (9, 4), (9, 5), (9, 6),
    (10, 1), (10, 2), (10, 3), (10, 4), (10, 5), (10, 6);


-- ---------------------------------------------- inventar și consumabile ---

INSERT INTO mijloc_fix (denumire) VALUES
    (N'Pat'), (N'Dulap'), (N'Scaun'), (N'Masă'), (N'Noptieră'), (N'Oglindă'), (N'Canapea');
    -- id-uri 1..7, în ordinea de mai sus

-- (camera, mijloc fix, cantitate); numărul de paturi = capacitatea tipului
INSERT INTO inventar_camera (id_camera, id_mijloc_fix, cantitate) VALUES
    -- camere duble: 101, 102, 104, 201
    (1, 1, 2), (1, 2, 1), (1, 3, 2), (1, 5, 2), (1, 6, 1),
    (2, 1, 2), (2, 2, 1), (2, 3, 2), (2, 5, 2), (2, 6, 1),
    (4, 1, 2), (4, 2, 1), (4, 3, 2), (4, 5, 2), (4, 6, 1),
    (5, 1, 2), (5, 2, 1), (5, 3, 2), (5, 5, 2), (5, 6, 1),
    -- camere triple: 103, 202
    (3, 1, 3), (3, 2, 1), (3, 3, 3), (3, 5, 3), (3, 6, 1),
    (6, 1, 3), (6, 2, 1), (6, 3, 3), (6, 5, 3), (6, 6, 1),
    -- apartamente cu 1 cameră: 203, 301
    (7, 1, 2), (7, 2, 2), (7, 3, 2), (7, 4, 1), (7, 5, 2), (7, 6, 1), (7, 7, 1),
    (9, 1, 2), (9, 2, 2), (9, 3, 2), (9, 4, 1), (9, 5, 2), (9, 6, 1), (9, 7, 1),
    -- apartamente cu 2 camere: 204, 302
    (8, 1, 4), (8, 2, 2), (8, 3, 4), (8, 4, 1), (8, 5, 4), (8, 6, 2), (8, 7, 1),
    (10, 1, 4), (10, 2, 2), (10, 3, 4), (10, 4, 1), (10, 5, 4), (10, 6, 2), (10, 7, 1);

INSERT INTO consumabil (denumire, unitate_masura) VALUES
    (N'Săpun',                    N'buc'),     -- id 1
    (N'Hârtie igienică',          N'rolă'),    -- id 2
    (N'Șampon',                   N'buc'),     -- id 3
    (N'Gel de duș',               N'buc'),     -- id 4
    (N'Pahar de unică folosință', N'buc'),     -- id 5
    (N'Sac menajer',              N'buc');     -- id 6

-- (camera, consumabil, cantitate pe zi)
INSERT INTO necesar_consumabil (id_camera, id_consumabil, cantitate_zilnica) VALUES
    -- camere duble
    (1, 1, 2), (1, 2, 1), (1, 3, 2), (1, 4, 2), (1, 5, 2), (1, 6, 1),
    (2, 1, 2), (2, 2, 1), (2, 3, 2), (2, 4, 2), (2, 5, 2), (2, 6, 1),
    (4, 1, 2), (4, 2, 1), (4, 3, 2), (4, 4, 2), (4, 5, 2), (4, 6, 1),
    (5, 1, 2), (5, 2, 1), (5, 3, 2), (5, 4, 2), (5, 5, 2), (5, 6, 1),
    -- camere triple
    (3, 1, 3), (3, 2, 2), (3, 3, 3), (3, 4, 3), (3, 5, 3), (3, 6, 1),
    (6, 1, 3), (6, 2, 2), (6, 3, 3), (6, 4, 3), (6, 5, 3), (6, 6, 1),
    -- apartamente cu 1 cameră
    (7, 1, 2), (7, 2, 1), (7, 3, 2), (7, 4, 2), (7, 5, 2), (7, 6, 2),
    (9, 1, 2), (9, 2, 1), (9, 3, 2), (9, 4, 2), (9, 5, 2), (9, 6, 2),
    -- apartamente cu 2 camere
    (8, 1, 4), (8, 2, 2), (8, 3, 4), (8, 4, 4), (8, 5, 4), (8, 6, 2),
    (10, 1, 4), (10, 2, 2), (10, 3, 4), (10, 4, 4), (10, 5, 4), (10, 6, 2);


-- ------------------------------------------------------ clienți și tarife ---

INSERT INTO client (nume, prenume, cnp, serie_ci, numar_ci, data_nasterii, adresa, telefon) VALUES
    (N'Popa',      N'Andrei',   '1850312350011', 'TM', '123456', '1985-03-12', N'Timișoara, Str. Mărășești 10',      '0721000001'),  -- 1
    (N'Popa',      N'Elena',    '2870624350012', 'TM', '123457', '1987-06-24', N'Timișoara, Str. Mărășești 10',      '0721000002'),  -- 2
    (N'Stan',      N'Mihai',    '1790105400013', 'RX', '234567', '1979-01-05', N'București, Bd. Unirii 22',          '0721000003'),  -- 3
    (N'Stan',      N'Ioana',    '2810918400014', 'RX', '234568', '1981-09-18', N'București, Bd. Unirii 22',          '0721000004'),  -- 4
    (N'Lungu',     N'Radu',     '1920730120015', 'CJ', '345678', '1992-07-30', N'Cluj-Napoca, Str. Horea 5',         '0721000005'),  -- 5
    (N'Lungu',     N'Maria',    '2940211120016', 'CJ', '345679', '1994-02-11', N'Cluj-Napoca, Str. Horea 5',         NULL),          -- 6
    (N'Dobre',     N'Cristian', '1880415080017', 'BV', '456789', '1988-04-15', N'Brașov, Str. Lungă 40',             '0721000007'),  -- 7
    (N'Neagu',     N'Ana',      '2900822220018', 'IS', '567890', '1990-08-22', N'Iași, Str. Lăpușneanu 3',           '0721000008'),  -- 8
    (N'Șerban',    N'Florin',   '1830127010019', 'AR', '678901', '1983-01-27', N'Arad, Bd. Revoluției 15',           '0721000009'),  -- 9
    (N'Șerban',    N'Daniela',  '2850503010020', 'AR', '678902', '1985-05-03', N'Arad, Bd. Revoluției 15',           NULL),          -- 10
    (N'Șerban',    N'Tudor',    '5150909010021', 'AR', '678903', '2015-09-09', N'Arad, Bd. Revoluției 15',           NULL),          -- 11
    (N'Ionescu',   N'Gabriel',  '1771212460022', 'MS', '789012', '1977-12-12', N'Târgu Mureș, Str. Bolyai 8',        '0721000012');  -- 12

-- (tip cameră, număr de ocupanți, preț pe noapte); 1 ocupant = regim single
INSERT INTO tarif (id_tip_camera, nr_ocupanti, pret_noapte) VALUES
    (1, 1, 150), (1, 2, 200),
    (2, 1, 170), (2, 2, 230), (2, 3, 280),
    (3, 1, 250), (3, 2, 300),
    (4, 1, 350), (4, 2, 400), (4, 3, 450), (4, 4, 500);


-- ------------------------------------------------------------ utilizatori ---

-- hash bcrypt pentru parola "parola123"
INSERT INTO utilizator (username, parola_hash, nume_complet) VALUES
    ('ana',   '$2a$10$NHA2DvtDZCaGnYKGd/xEYOnbiXGaIwTtU4L9K/tgQuKGMlz3EonE.', N'Ana Mureșan'),      -- 1
    ('mihai', '$2a$10$NHA2DvtDZCaGnYKGd/xEYOnbiXGaIwTtU4L9K/tgQuKGMlz3EonE.', N'Mihai Vlad'),       -- 2
    ('ioana', '$2a$10$NHA2DvtDZCaGnYKGd/xEYOnbiXGaIwTtU4L9K/tgQuKGMlz3EonE.', N'Ioana Tănase');     -- 3


-- ------------------------------------------------- rezervări și încasări ---
-- Sume: total = tarif × nopți − reducere (5 % peste 10 nopți); avans = 10 % din total.

INSERT INTO rezervare (id_client, id_camera, data_sosire, data_plecare, nr_ocupanti, tarif_noapte, avans, stare, creat_de) VALUES
    -- 1: finalizată, 5 nopți, cameră 101          total 1000
    (1,  1, DATEADD(DAY, -40, @azi), DATEADD(DAY, -35, @azi), 2, 200, 100, 'finalizata', 1),
    -- 2: finalizată, 12 nopți (cu reducere), 203  brut 3600, reducere 180, total 3420
    (3,  7, DATEADD(DAY, -30, @azi), DATEADD(DAY, -18, @azi), 2, 300, 342, 'finalizata', 2),
    -- 3: finalizată, exact 10 nopți (fără reducere), 103, 3 ocupanți   total 2800
    (5,  3, DATEADD(DAY, -25, @azi), DATEADD(DAY, -15, @azi), 3, 280, 280, 'finalizata', 3),
    -- 4: cazat acum, single în cameră dublă, 102   total 750
    (8,  2, DATEADD(DAY, -2, @azi),  DATEADD(DAY, 3, @azi),   1, 150, 75,  'cazat',      1),
    -- 5: cazat acum, 3 ocupanți, 202               total 1400
    (9,  6, DATEADD(DAY, -1, @azi),  DATEADD(DAY, 4, @azi),   3, 280, 140, 'cazat',      2),
    -- 6: viitoare, apartament 204                 total 1600
    (12, 8, DATEADD(DAY, 5, @azi),   DATEADD(DAY, 9, @azi),   2, 400, 160, 'rezervata',  3),
    -- 7: viitoare, 102, începe în ziua în care pleacă rezervarea 4   total 600
    (2,  2, DATEADD(DAY, 3, @azi),   DATEADD(DAY, 6, @azi),   2, 200, 60,  'rezervata',  1),
    -- 8: anulată, 101                             total 450
    (6,  1, DATEADD(DAY, 2, @azi),   DATEADD(DAY, 5, @azi),   1, 150, 45,  'anulata',    2),
    -- 9: viitoare, trece din luna viitoare în cea de după (EOMONTH = ultima zi a lunii), 301   total 1500
    (4,  9, DATEADD(DAY, -2, EOMONTH(@azi, 1)), DATEADD(DAY, 3, EOMONTH(@azi, 1)), 2, 300, 150, 'rezervata', 3);

-- toate persoanele cazate; titularul este și el ocupant
INSERT INTO ocupant (id_rezervare, id_client) VALUES
    (1, 1), (1, 2),
    (2, 3), (2, 4),
    (3, 5), (3, 6), (3, 7),
    (4, 8),
    (5, 9), (5, 10), (5, 11),
    (6, 12), (6, 1),
    (7, 2), (7, 5),
    (8, 6),
    (9, 4), (9, 7);

INSERT INTO chitanta (id_rezervare, data_emiterii, suma, tip, emisa_de) VALUES
    (1, DATEADD(DAY, -50, @azi), 100,  'avans', 1),
    (1, DATEADD(DAY, -35, @azi), 900,  'rest',  2),
    (2, DATEADD(DAY, -45, @azi), 342,  'avans', 2),
    (2, DATEADD(DAY, -18, @azi), 3078, 'rest',  3),
    (3, DATEADD(DAY, -35, @azi), 280,  'avans', 3),
    (3, DATEADD(DAY, -15, @azi), 2520, 'rest',  1),
    (4, DATEADD(DAY, -10, @azi), 75,   'avans', 1),
    (5, DATEADD(DAY, -1, @azi),  140,  'avans', 2),
    (6, DATEADD(DAY, -3, @azi),  160,  'avans', 3),
    (7, DATEADD(DAY, -5, @azi),  60,   'avans', 1),
    (8, DATEADD(DAY, -7, @azi),  45,   'avans', 2),
    (9, @azi,                    150,  'avans', 3);


-- ---------------------------------------------------------- aprovizionări ---

INSERT INTO aprovizionare (data, id_consumabil, cantitate, pret_unitar, furnizor, inregistrata_de) VALUES
    (DATEADD(DAY, -55, @azi), 1, 200, 1.50, N'Metro',   1),
    (DATEADD(DAY, -40, @azi), 2, 300, 1.20, N'Metro',   2),
    (DATEADD(DAY, -25, @azi), 3, 150, 2.00, N'Selgros', 3),
    (DATEADD(DAY, -10, @azi), 4, 150, 2.20, N'Selgros', 1),
    (DATEADD(DAY, -2, @azi),  5, 500, 0.30, N'Metro',   2),
    (DATEADD(DAY, -2, @azi),  6, 400, 0.25, N'Metro',   3);
