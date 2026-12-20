-- =============================================================================
-- 01_schema.sql – creează tabelele bazei de date a hotelului
--
-- Se rulează primul, pe baza de date din Azure.
-- Poate fi rulat de mai multe ori: la început șterge tabelele existente,
-- deci ȘTERGE ȘI DATELE. După el se rulează 02_date_test.sql.
--
-- Coloanele de text care pot conține diacritice sunt NVARCHAR (Unicode).
-- =============================================================================

-- Ștergerea se face în ordinea inversă creării: întâi tabelele care
-- au chei străine, apoi tabelele la care acestea se referă.
DROP TABLE IF EXISTS aprovizionare;
DROP TABLE IF EXISTS chitanta;
DROP TABLE IF EXISTS ocupant;
DROP TABLE IF EXISTS rezervare;
DROP TABLE IF EXISTS utilizator;
DROP TABLE IF EXISTS tarif;
DROP TABLE IF EXISTS client;
DROP TABLE IF EXISTS necesar_consumabil;
DROP TABLE IF EXISTS consumabil;
DROP TABLE IF EXISTS inventar_camera;
DROP TABLE IF EXISTS mijloc_fix;
DROP TABLE IF EXISTS camera_dotare;
DROP TABLE IF EXISTS dotare;
DROP TABLE IF EXISTS camera;
DROP TABLE IF EXISTS tip_camera;


-- ---------------------------------------------------------------- camere ---

CREATE TABLE tip_camera (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    denumire    NVARCHAR(50) NOT NULL UNIQUE,
    nr_incaperi TINYINT      NOT NULL CHECK (nr_incaperi IN (1, 2)),
    nr_paturi   TINYINT      NOT NULL CHECK (nr_paturi >= 2)
);

CREATE TABLE camera (
    id            INT IDENTITY(1,1) PRIMARY KEY,
    numar         VARCHAR(10)  NOT NULL UNIQUE,
    etaj          TINYINT      NOT NULL,
    id_tip_camera INT          NOT NULL REFERENCES tip_camera(id)
);

CREATE TABLE dotare (
    id       INT IDENTITY(1,1) PRIMARY KEY,
    denumire NVARCHAR(50) NOT NULL UNIQUE
);

-- legătura M:N între camere și dotări
CREATE TABLE camera_dotare (
    id_camera INT NOT NULL REFERENCES camera(id),
    id_dotare INT NOT NULL REFERENCES dotare(id),
    PRIMARY KEY (id_camera, id_dotare)
);


-- ---------------------------------------------- inventar și consumabile ---

CREATE TABLE mijloc_fix (
    id       INT IDENTITY(1,1) PRIMARY KEY,
    denumire NVARCHAR(50) NOT NULL UNIQUE
);

-- lista de inventar a fiecărei camere
CREATE TABLE inventar_camera (
    id_camera     INT      NOT NULL REFERENCES camera(id),
    id_mijloc_fix INT      NOT NULL REFERENCES mijloc_fix(id),
    cantitate     SMALLINT NOT NULL CHECK (cantitate > 0),
    PRIMARY KEY (id_camera, id_mijloc_fix)
);

CREATE TABLE consumabil (
    id             INT IDENTITY(1,1) PRIMARY KEY,
    denumire       NVARCHAR(80) NOT NULL UNIQUE,
    unitate_masura NVARCHAR(10) NOT NULL
);

-- necesarul zilnic de consumabile al fiecărei camere
CREATE TABLE necesar_consumabil (
    id_camera         INT          NOT NULL REFERENCES camera(id),
    id_consumabil     INT          NOT NULL REFERENCES consumabil(id),
    cantitate_zilnica DECIMAL(6,2) NOT NULL CHECK (cantitate_zilnica > 0),
    PRIMARY KEY (id_camera, id_consumabil)
);


-- ------------------------------------------------------ clienți și tarife ---

CREATE TABLE client (
    id            INT IDENTITY(1,1) PRIMARY KEY,
    nume          NVARCHAR(50)  NOT NULL,
    prenume       NVARCHAR(50)  NOT NULL,
    cnp           CHAR(13)      NOT NULL UNIQUE,
    serie_ci      CHAR(2)       NOT NULL,
    numar_ci      CHAR(6)       NOT NULL,
    data_nasterii DATE          NOT NULL,
    adresa        NVARCHAR(200) NOT NULL,
    telefon       VARCHAR(20)   NULL,
    -- CNP-ul are exact 13 caractere, toate cifre ([^0-9] = orice caracter care nu e cifră)
    CHECK (LEN(cnp) = 13 AND cnp NOT LIKE '%[^0-9]%')
);

-- planul tarifar: prețul pe noapte după tipul camerei și numărul de ocupanți
CREATE TABLE tarif (
    id            INT IDENTITY(1,1) PRIMARY KEY,
    id_tip_camera INT           NOT NULL REFERENCES tip_camera(id),
    nr_ocupanti   TINYINT       NOT NULL CHECK (nr_ocupanti >= 1),
    pret_noapte   DECIMAL(10,2) NOT NULL CHECK (pret_noapte > 0),
    UNIQUE (id_tip_camera, nr_ocupanti)
);


-- ------------------------------------------------------------ utilizatori ---

CREATE TABLE utilizator (
    id           INT IDENTITY(1,1) PRIMARY KEY,
    username     VARCHAR(30)  NOT NULL UNIQUE,
    parola_hash  VARCHAR(255) NOT NULL,     -- hash bcrypt, niciodată parola în clar
    nume_complet NVARCHAR(80) NOT NULL
);


-- ------------------------------------------------- rezervări și încasări ---

CREATE TABLE rezervare (
    id           INT IDENTITY(1,1) PRIMARY KEY,
    id_client    INT           NOT NULL REFERENCES client(id),     -- titularul
    id_camera    INT           NOT NULL REFERENCES camera(id),
    data_sosire  DATE          NOT NULL,
    data_plecare DATE          NOT NULL,
    nr_ocupanti  TINYINT       NOT NULL CHECK (nr_ocupanti >= 1),
    tarif_noapte DECIMAL(10,2) NOT NULL,                           -- prețul de la momentul rezervării
    avans        DECIMAL(10,2) NOT NULL CHECK (avans >= 0),
    stare        VARCHAR(10)   NOT NULL
                 CHECK (stare IN ('rezervata', 'cazat', 'finalizata', 'anulata')),
    creat_de     INT           NOT NULL REFERENCES utilizator(id),
    CHECK (data_plecare > data_sosire)
);

-- folosit la căutarea camerelor libere într-o perioadă
CREATE INDEX ix_rezervare_camera_perioada ON rezervare (id_camera, data_sosire, data_plecare);

-- toate persoanele cazate într-o rezervare, inclusiv titularul
CREATE TABLE ocupant (
    id_rezervare INT NOT NULL REFERENCES rezervare(id),
    id_client    INT NOT NULL REFERENCES client(id),
    PRIMARY KEY (id_rezervare, id_client)
);

CREATE TABLE chitanta (
    id            INT IDENTITY(1,1) PRIMARY KEY,                   -- numărul chitanței
    id_rezervare  INT           NOT NULL REFERENCES rezervare(id),
    data_emiterii DATE          NOT NULL,
    suma          DECIMAL(10,2) NOT NULL CHECK (suma > 0),
    tip           VARCHAR(10)   NOT NULL CHECK (tip IN ('avans', 'rest')),
    emisa_de      INT           NOT NULL REFERENCES utilizator(id)
);


-- ---------------------------------------------------------- aprovizionări ---

CREATE TABLE aprovizionare (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    data            DATE          NOT NULL,
    id_consumabil   INT           NOT NULL REFERENCES consumabil(id),
    cantitate       DECIMAL(10,2) NOT NULL CHECK (cantitate > 0),
    pret_unitar     DECIMAL(10,2) NOT NULL CHECK (pret_unitar > 0),
    furnizor        NVARCHAR(80)  NULL,
    inregistrata_de INT           NOT NULL REFERENCES utilizator(id)
);
