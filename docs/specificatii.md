# Tema 7 – Bază de date pentru o unitate hotelieră

**Proiect Sincretic 2A · Automatică și Calculatoare ID, UPT · anul 3**
Rezervări, încasări, aprovizionări

**Cadru:** echipă de 3 · prezentare în persoană cu demo · folosirea IA se menționează la prezentare.

**Tehnologii:** bază de date **Azure SQL Database** (T-SQL) · server **Node.js + Express** · interfață **React**.

**Principiu:** minimalist. Fiecare linie de cod trebuie să poată fi explicată de oricare membru al echipei. Fără proceduri stocate, fără triggere, fără ORM, fără TypeScript, fără biblioteci de stare sau de componente.

---

## 1. Planul de atac

Pașii se fac în ordine, unul după altul, fără pauze între ei. Procentul arată cât din proiect este gata la încheierea pasului.

| Gata | Pas | Ce produceți | Încheiat când… |
|---:|---|---|---|
| **10 %** | 1. Analiză și diagrama E-R | Entități, atribute, relații, cardinalități; diagrama în notația Chen (§4) | Fiecare frază din enunț are un corespondent în diagramă |
| **25 %** | 2. Model relațional și normalizare | Tabelele din §5, dependențele funcționale, pașii 1NF → BCNF, tabelele de proiectare fizică (§5.7) | Puteți explica fiecare cheie străină |
| **35 %** | 3. Baza de date pe Azure | `01_schema.sql` și `02_date_test.sql` rulate pe Azure SQL | Scripturile rulează curat pe o bază goală |
| **50 %** | 4. Rapoartele în SQL | `03_rapoarte.sql` cu cele 6 liste cerute (§6) | Rezultatele coincid cu calculul de mână |
| **60 %** | 5. Server: conexiune, login, liste simple | Express conectat la Azure; login; camere, clienți, tarife | Datele apar într-o pagină React după autentificare |
| **75 %** | 6. Fluxul principal | Rezervare → check-in → check-out, cu chitanțe și calculele din §3 | Exemplul numeric din §3.3 iese identic în aplicație |
| **85 %** | 7. Paginile de rapoarte și tipărirea | Cele 6 liste în interfață, cu buton de tipărire | Toate cerințele minime sunt accesibile din meniu |
| **90 %** | 8. Aprovizionări | Formular de înregistrare și lista lor | Raportul de cheltuieli are date introduse din interfață |
| **95 %** | 9. Testare | Scenariile din §10 | Toate trec |
| **100 %** | 10. Documentație și repetiția prezentării | Documentul din §8, demo repetat cap-coadă | Fiecare membru poate explica orice parte |

Pașii 1–4 înseamnă jumătate din proiect și nu conțin deloc cod de aplicație. Dacă rapoartele ies corect din SQL, interfața doar le afișează.

### 1.1 Împărțirea pe echipă

| Membru | Răspunde de |
|---|---|
| **A – baza de date** | Schema, date de test, interogările de raport, configurarea Azure |
| **B – fluxul principal** | Login, clienți, rezervare → check-in → check-out, chitanțe, calculele |
| **C – liste și documentație** | Camere, inventar, consumabile, aprovizionări, paginile de raport și tipărire, testare, documentul |

Pașii 1 și 2 se fac împreună, pentru că la prezentare fiecare trebuie să poată explica diagrama și normalizarea.

---

## 2. Analiza enunțului

### 2.1 Ce cere enunțul și unde se regăsește

| Fraza din enunț | Rezolvare |
|---|---|
| Camere și apartamente; camere cu 2 sau 3 paturi; apartamente cu 1 sau 2 camere | Tabela `tip_camera` cu 4 tipuri |
| Camera poate fi ocupată de o singură persoană (single) | `rezervare.nr_ocupanti` între 1 și `nr_paturi`; tarif separat pentru 1 ocupant |
| Listă de inventar mijloace fixe pe cameră | `mijloc_fix` + `inventar_camera` |
| Listă de consumabile necesare pe cameră | `consumabil` + `necesar_consumabil` |
| Dotare (TV, frigider etc.) | `dotare` + `camera_dotare` |
| Ocupată sau nu, data ocupării/eliberării, data următoarei rezervări | Nu se stochează; se calculează din `rezervare` prin vederea `v_stare_camera` (§6.1) |
| Datele din buletin ale clientului | Tabela `client` |
| Se pot emite chitanțe | Tabela `chitanta` |
| Avans 10 % la rezervare | Regula R4 (§3) |
| Plan tarifar pe camere / număr de ocupanți | Tabela `tarif` |
| Reducere 5 % dacă depășește 10 zile | Regula R2 (§3) |
| Aprovizionări (din titlu); cheltuieli lunare | Tabela `aprovizionare`; cheltuielile lunare sunt valoarea aprovizionărilor |
| Cine a înregistrat fiecare operație (decizia echipei) | Tabela `utilizator` + o coloană de operator pe rezervări, chitanțe și aprovizionări |

### 2.2 Decizii de proiectare (de argumentat la prezentare)

- **Starea camerei este calculată, nu stocată.** Dacă „ocupată” și „următoarea rezervare” ar fi coloane în `camera`, ar trebui actualizate la fiecare operație și ar putea contrazice rezervările.
- **Rezervarea și sejurul sunt aceeași înregistrare**, cu un câmp `stare`. Un client venit fără rezervare este o rezervare creată direct în starea „cazat”.
- **Tariful se copiază în rezervare** la creare, ca rezervările vechi să-și păstreze prețul dacă se schimbă planul tarifar.
- **Apartamentul este o singură unitate de închiriat** (o linie în `camera`); numărul de încăperi este atribut al tipului.
- **Nu se ține stoc de consumabile.** Enunțul cere doar necesarul zilnic; aprovizionările se înregistrează ca valoare, pentru raportul de cheltuieli.

### 2.3 Ce am lăsat intenționat pe dinafară

Stoc de consumabile, evidența furnizorilor, roluri de utilizator, tarife de sezon, mod de plată, facturi, alte tipuri de cheltuieli. Toate se pot enumera la „dezvoltări ulterioare”.

---

## 3. Reguli de business

### 3.1 Reguli de calcul

| Cod | Regulă | Formulă |
|---|---|---|
| R1 | Număr de nopți | `nopti = data_plecare − data_sosire` (în zile) |
| R2 | Reducere | dacă `nopti > 10` → `reducere = 5 % × tarif_noapte × nopti`, altfel 0 |
| R3 | Total de plată | `total = tarif_noapte × nopti − reducere` |
| R4 | Avans la rezervare | `avans = 10 % × total` (din suma cu reducerea aplicată) |
| R5 | Rest la plecare | `rest = total − suma chitanțelor deja emise` |

Interpretări stabilite: 10 nopți nu primesc reducere, 11 nopți primesc; avansul se calculează după reducere.

Toate cele cinci reguli stau într-o singură funcție, în `server/calcule.js`:

```js
function calculeazaRezervare(tarifNoapte, dataSosire, dataPlecare) {
  const MS_PE_ZI = 24 * 60 * 60 * 1000;
  const nopti = Math.round((new Date(dataPlecare) - new Date(dataSosire)) / MS_PE_ZI);
  const brut = tarifNoapte * nopti;
  const reducere = nopti > 10 ? brut * 0.05 : 0;
  const total = brut - reducere;
  const avans = total * 0.10;
  return { nopti, brut, reducere, total, avans };
}
```

### 3.2 Reguli de validare

Se verifică în server, înainte de scrierea în baza de date.

| Cod | Regulă |
|---|---|
| V1 | `data_plecare > data_sosire` |
| V2 | O cameră nu poate avea două rezervări active suprapuse. Două intervale se suprapun dacă `a.sosire < b.plecare` și `a.plecare > b.sosire` (ziua plecării unui client poate fi ziua sosirii altuia) |
| V3 | `1 ≤ nr_ocupanti ≤ nr_paturi` |
| V4 | Există un tarif pentru combinația (tip cameră, nr. ocupanți) |
| V5 | CNP unic (constrângere UNIQUE în baza de date) |
| V6 | Check-in doar din starea „rezervata”; check-out doar din „cazat” |
| V7 | Rezervările anulate nu blochează camera |

### 3.3 Exemplu numeric de verificare

Cameră dublă, 2 ocupanți, 200 lei/noapte, **12 nopți**:

- Brut: 12 × 200 = **2 400 lei**
- Reducere (12 > 10): 5 % × 2 400 = **120 lei**
- Total: **2 280 lei**
- Avans: 10 % × 2 280 = **228 lei**
- Rest la plecare: 2 280 − 228 = **2 052 lei**

Aceeași cameră, **10 nopți**: brut 2 000, reducere 0, total 2 000, avans 200, rest 1 800.

### 3.4 Stările unei rezervări

```
       creare + chitanță de avans
                  │
                  ▼
            [rezervata] ──── anulare ───▶ [anulata]
                  │
              check-in
                  ▼
              [cazat]
                  │
   check-out + chitanță pentru rest
                  ▼
            [finalizata]
```

---

## 4. Modelul conceptual (E-R)

```mermaid
erDiagram
    TIP_CAMERA ||--o{ CAMERA : "are"
    TIP_CAMERA ||--o{ TARIF : "tarifat prin"
    CAMERA ||--o{ CAMERA_DOTARE : ""
    DOTARE ||--o{ CAMERA_DOTARE : ""
    CAMERA ||--o{ INVENTAR_CAMERA : ""
    MIJLOC_FIX ||--o{ INVENTAR_CAMERA : ""
    CAMERA ||--o{ NECESAR_CONSUMABIL : ""
    CONSUMABIL ||--o{ NECESAR_CONSUMABIL : ""
    CAMERA ||--o{ REZERVARE : "rezervată în"
    CLIENT ||--o{ REZERVARE : "titular"
    REZERVARE ||--o{ OCUPANT : ""
    CLIENT ||--o{ OCUPANT : ""
    REZERVARE ||--o{ CHITANTA : "plătită prin"
    CONSUMABIL ||--o{ APROVIZIONARE : "cumpărat prin"
    UTILIZATOR ||--o{ REZERVARE : "înregistrează"
    UTILIZATOR ||--o{ CHITANTA : "emite"
    UTILIZATOR ||--o{ APROVIZIONARE : "înregistrează"
```

Aceasta este o schiță de lucru. Pentru documentație, redesenați-o în **notația Chen** de la curs (dreptunghiuri pentru entități, romburi pentru relații, elipse pentru atribute, cardinalitățile marcate), de exemplu în draw.io.

Relații M:N rezolvate prin tabele de legătură:

- cameră ↔ dotare → `camera_dotare`
- cameră ↔ mijloc fix → `inventar_camera` (cu `cantitate`)
- cameră ↔ consumabil → `necesar_consumabil` (cu `cantitate_zilnica`)
- rezervare ↔ client → `ocupant` (toate persoanele cazate)

---

## 5. Modelul logic – 15 tabele

Convenții: nume fără diacritice, `snake_case`, cheie primară `id INT IDENTITY(1,1)`, sume în `DECIMAL(10,2)`.

### 5.1 Camere

**`tip_camera`**

| Coloană | Tip | Constrângeri | Observații |
|---|---|---|---|
| id | INT | PK | |
| denumire | VARCHAR(50) | NOT NULL, UNIQUE | „Dublă”, „Triplă”, „Apartament 1 cameră”, „Apartament 2 camere” |
| nr_incaperi | TINYINT | NOT NULL | 1 sau 2 |
| nr_paturi | TINYINT | NOT NULL, CHECK ≥ 2 | capacitatea maximă |

**`camera`**

| Coloană | Tip | Constrângeri | Observații |
|---|---|---|---|
| id | INT | PK | |
| numar | VARCHAR(10) | NOT NULL, UNIQUE | numărul de pe ușă |
| etaj | TINYINT | NOT NULL | |
| id_tip_camera | INT | FK → tip_camera | |

**`dotare`** (id, denumire UNIQUE) – TV, frigider, aer condiționat…

**`camera_dotare`** (id_camera FK, id_dotare FK; PK compus)

### 5.2 Inventar și consumabile

**`mijloc_fix`** (id, denumire UNIQUE) – pat, dulap, scaun, masă, noptieră…

**`inventar_camera`** (id_camera FK, id_mijloc_fix FK, cantitate SMALLINT CHECK > 0; PK compus din primele două)

**`consumabil`** (id, denumire UNIQUE, unitate_masura VARCHAR(10)) – săpun/buc, hârtie igienică/rolă…

**`necesar_consumabil`** (id_camera FK, id_consumabil FK, cantitate_zilnica DECIMAL(6,2) CHECK > 0; PK compus din primele două)

### 5.3 Clienți și tarife

**`client`** (datele din buletin)

| Coloană | Tip | Constrângeri |
|---|---|---|
| id | INT | PK |
| nume | VARCHAR(50) | NOT NULL |
| prenume | VARCHAR(50) | NOT NULL |
| cnp | CHAR(13) | NOT NULL, UNIQUE |
| serie_ci | CHAR(2) | NOT NULL |
| numar_ci | CHAR(6) | NOT NULL |
| data_nasterii | DATE | NOT NULL |
| adresa | VARCHAR(200) | NOT NULL |
| telefon | VARCHAR(20) | NULL |

**`tarif`**

| Coloană | Tip | Constrângeri | Observații |
|---|---|---|---|
| id | INT | PK | |
| id_tip_camera | INT | FK → tip_camera | |
| nr_ocupanti | TINYINT | NOT NULL, CHECK ≥ 1 | 1 = regim single |
| pret_noapte | DECIMAL(10,2) | NOT NULL, CHECK > 0 | |
| | | UNIQUE(id_tip_camera, nr_ocupanti) | |

### 5.4 Rezervări și încasări

**`rezervare`**

| Coloană | Tip | Constrângeri | Observații |
|---|---|---|---|
| id | INT | PK | |
| id_client | INT | FK → client | titularul |
| id_camera | INT | FK → camera | |
| data_sosire | DATE | NOT NULL | data ocupării |
| data_plecare | DATE | NOT NULL, CHECK > data_sosire | data eliberării |
| nr_ocupanti | TINYINT | NOT NULL, CHECK ≥ 1 | |
| tarif_noapte | DECIMAL(10,2) | NOT NULL | copiat din `tarif` la creare |
| avans | DECIMAL(10,2) | NOT NULL | calculat cu R4 |
| stare | VARCHAR(10) | NOT NULL, CHECK IN ('rezervata','cazat','finalizata','anulata') | |
| creat_de | INT | FK → utilizator | operatorul |

**`ocupant`** (id_rezervare FK, id_client FK; PK compus) – toate persoanele cazate, inclusiv titularul. Titularul este cel din `rezervare.id_client`.

**`chitanta`**

| Coloană | Tip | Constrângeri | Observații |
|---|---|---|---|
| id | INT | PK | folosit și ca număr al chitanței |
| id_rezervare | INT | FK → rezervare | |
| data_emiterii | DATE | NOT NULL | |
| suma | DECIMAL(10,2) | NOT NULL, CHECK > 0 | |
| tip | VARCHAR(10) | NOT NULL, CHECK IN ('avans','rest') | |
| emisa_de | INT | FK → utilizator | operatorul |

### 5.5 Aprovizionări

**`aprovizionare`** – o linie pentru fiecare consumabil cumpărat.

| Coloană | Tip | Constrângeri | Observații |
|---|---|---|---|
| id | INT | PK | |
| data | DATE | NOT NULL | |
| id_consumabil | INT | FK → consumabil | |
| cantitate | DECIMAL(10,2) | NOT NULL, CHECK > 0 | |
| pret_unitar | DECIMAL(10,2) | NOT NULL, CHECK > 0 | |
| furnizor | VARCHAR(80) | NULL | text liber |
| inregistrata_de | INT | FK → utilizator | operatorul |

### 5.6 Utilizatori

**`utilizator`** (id, username VARCHAR(30) UNIQUE, parola_hash VARCHAR(255), nume_complet VARCHAR(80))

Toți utilizatorii au aceleași drepturi. Parola se stochează ca hash, niciodată în clar. Utilizatorii nu se șterg, pentru că înregistrările lor trebuie să rămână atribuite.

### 5.7 Normalizare și proiectare fizică

- **1NF:** atribute atomice (seria și numărul CI separate; dotările nu sunt o listă într-un câmp).
- **2NF:** în tabelele cu cheie compusă, `cantitate` depinde de întreaga cheie.
- **3NF:** numărul de paturi depinde de tip, nu de cameră → `tip_camera`; prețul depinde de (tip, ocupanți) → `tarif`.
- **BCNF:** singurii determinanți sunt cheile candidate.
- **Excepții asumate:** `rezervare.tarif_noapte` și `rezervare.avans` sunt copii istorice.

În documentație, arătați normalizarea ca la curs: porniți de la o relație nenormalizată (de exemplu o rezervare care repetă datele clientului și ale camerei) și descompuneți-o pas cu pas, cu dependențele scrise explicit: `id_tip_camera → nr_paturi`, `{id_tip_camera, nr_ocupanti} → pret_noapte`, `cnp → nume, prenume, adresa`.

Fiecare tabelă se transcrie apoi în formatul de proiectare fizică de la curs (`*` obligatoriu, `o` opțional). Exemplu pentru `tarif`:

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK | * | id | identificatorul tarifului | unic, număr întreg generat automat |
| FK | * | id_tip_camera | tipul de cameră tarifat | valoare care se regăsește în câmpul `id` din tabela TIP_CAMERA |
| | * | nr_ocupanti | numărul de persoane cazate | număr întreg ≥ 1; unic împreună cu `id_tip_camera` |
| | * | pret_noapte | prețul pe noapte, în lei | număr real pozitiv, 2 zecimale |

---

## 6. Rapoartele cerute – schițe T-SQL

Parametrii sunt notați `@nume`, cum îi primește biblioteca `mssql`.

### 6.1 Starea fiecărei camere

```sql
CREATE VIEW v_stare_camera AS
SELECT c.id, c.numar, t.denumire AS tip, t.nr_paturi,
       CASE WHEN r.id IS NULL THEN 0 ELSE 1 END AS ocupata,
       r.data_sosire  AS data_ocuparii,
       r.data_plecare AS data_eliberarii,
       (SELECT MIN(r2.data_sosire) FROM rezervare r2
         WHERE r2.id_camera = c.id AND r2.stare = 'rezervata') AS urmatoarea_rezervare
FROM camera c
JOIN tip_camera t ON t.id = c.id_tip_camera
LEFT JOIN rezervare r ON r.id_camera = c.id AND r.stare = 'cazat';
```

### 6.2 Camerele ocupate în acest moment

```sql
SELECT numar, tip, data_ocuparii, data_eliberarii
FROM v_stare_camera WHERE ocupata = 1 ORDER BY numar;
```

### 6.3 Situația rezervărilor pe o lună

Prinde orice rezervare care atinge luna, inclusiv cele care trec dintr-o lună în alta.

```sql
SELECT r.id, c.numar, cl.nume, cl.prenume, r.data_sosire, r.data_plecare,
       r.nr_ocupanti, r.stare, r.avans, u.nume_complet AS operator
FROM rezervare r
JOIN camera c     ON c.id  = r.id_camera
JOIN client cl    ON cl.id = r.id_client
JOIN utilizator u ON u.id  = r.creat_de
WHERE r.data_sosire < @prima_zi_luna_urmatoare
  AND r.data_plecare > @prima_zi
  AND r.stare <> 'anulata'
ORDER BY r.data_sosire, c.numar;
```

### 6.4 Toți clienții la o anumită dată

```sql
SELECT cl.*, c.numar AS camera, r.data_sosire, r.data_plecare,
       CASE WHEN cl.id = r.id_client THEN 1 ELSE 0 END AS este_titular
FROM rezervare r
JOIN ocupant o ON o.id_rezervare = r.id
JOIN client cl ON cl.id = o.id_client
JOIN camera c  ON c.id  = r.id_camera
WHERE r.data_sosire <= @data AND r.data_plecare > @data
  AND r.stare IN ('cazat','finalizata')
ORDER BY c.numar, cl.nume;
```

### 6.5 Încasări lunare

```sql
SELECT FORMAT(data_emiterii, 'yyyy-MM') AS luna,
       COUNT(*) AS nr_chitante, SUM(suma) AS total_incasat
FROM chitanta
GROUP BY FORMAT(data_emiterii, 'yyyy-MM')
ORDER BY luna;
```

### 6.6 Cheltuieli lunare

```sql
SELECT FORMAT(data, 'yyyy-MM') AS luna,
       SUM(cantitate * pret_unitar) AS total_cheltuieli
FROM aprovizionare
GROUP BY FORMAT(data, 'yyyy-MM')
ORDER BY luna;
```

### 6.7 Lista de inventar pentru o cameră

```sql
SELECT m.denumire, i.cantitate
FROM inventar_camera i JOIN mijloc_fix m ON m.id = i.id_mijloc_fix
WHERE i.id_camera = @id_camera ORDER BY m.denumire;
```

### 6.8 Necesarul zilnic de consumabile

Pentru o cameră:

```sql
SELECT co.denumire, co.unitate_masura, n.cantitate_zilnica
FROM necesar_consumabil n JOIN consumabil co ON co.id = n.id_consumabil
WHERE n.id_camera = @id_camera ORDER BY co.denumire;
```

Pe tot hotelul, pentru camerele ocupate într-o zi:

```sql
SELECT co.denumire, co.unitate_masura, SUM(n.cantitate_zilnica) AS necesar
FROM rezervare r
JOIN necesar_consumabil n ON n.id_camera = r.id_camera
JOIN consumabil co        ON co.id = n.id_consumabil
WHERE r.data_sosire <= @data AND r.data_plecare > @data
  AND r.stare IN ('rezervata','cazat')
GROUP BY co.denumire, co.unitate_masura;
```

### 6.9 Camere libere într-o perioadă (folosită la rezervare)

```sql
SELECT c.id, c.numar, t.denumire, t.nr_paturi
FROM camera c JOIN tip_camera t ON t.id = c.id_tip_camera
WHERE t.nr_paturi >= @nr_ocupanti
  AND NOT EXISTS (
    SELECT 1 FROM rezervare r
    WHERE r.id_camera = c.id AND r.stare IN ('rezervata','cazat')
      AND r.data_sosire < @plecare AND r.data_plecare > @sosire);
```

---

## 7. Aplicația

### 7.1 Arhitectura

```
React (browser)  ──HTTP/JSON──▶  Express (Node.js)  ──SQL──▶  Azure SQL Database
```

React nu se poate conecta direct la baza de date, pentru că parola bazei ar ajunge în browser. De aceea există serverul Express, care este singurul care vorbește cu Azure.

| Componentă | Biblioteci (toate) |
|---|---|
| Server | `express`, `mssql`, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv` |
| Interfață | `react`, `react-router-dom` (proiect creat cu Vite); `fetch` pentru cereri; un singur fișier CSS |

Pentru demo, serverul și interfața pot rula local pe laptop, cu baza de date pe Azure. Publicarea aplicației pe Azure este opțională.

### 7.2 Autentificarea, pe scurt

1. Utilizatorul trimite numele și parola la `POST /api/login`.
2. Serverul compară parola cu hash-ul din baza de date (`bcryptjs`) și întoarce un token semnat (`jsonwebtoken`) care conține `id`-ul utilizatorului.
3. React păstrează tokenul și îl trimite cu fiecare cerere.
4. O singură funcție din server (`auth.js`) verifică tokenul înaintea fiecărei rute și pune `id`-ul utilizatorului la dispoziția rutei.
5. Rutele completează `creat_de` / `emisa_de` / `inregistrata_de` cu acest `id`, nu cu o valoare venită din formular.

### 7.3 Rutele serverului

| Metodă și cale | Ce face |
|---|---|
| `POST /api/login` | Autentificare |
| `GET /api/camere` | Lista camerelor cu starea din `v_stare_camera` |
| `GET /api/camere/:id` | Dotări, inventar și necesar de consumabile pentru o cameră |
| `GET /api/camere/libere?sosire&plecare&ocupanti` | Camere disponibile, cu tarif și calculul din §3 |
| `GET /api/clienti`, `POST /api/clienti` | Listare, căutare și adăugare de clienți |
| `GET /api/rezervari?luna` | Rezervările unei luni |
| `POST /api/rezervari` | Creează rezervarea, ocupanții și chitanța de avans |
| `POST /api/rezervari/:id/checkin` | Trece în starea „cazat” |
| `POST /api/rezervari/:id/checkout` | Emite chitanța pentru rest și trece în „finalizata” |
| `POST /api/rezervari/:id/anulare` | Trece în „anulata” |
| `GET /api/chitante` | Lista chitanțelor |
| `GET /api/aprovizionari`, `POST /api/aprovizionari` | Listare și adăugare |
| `GET /api/rapoarte/clienti?data` | Clienții la o dată |
| `GET /api/rapoarte/incasari-cheltuieli` | Totaluri lunare |
| `GET /api/rapoarte/necesar?data` | Necesarul zilnic pe hotel |

Crearea rezervării scrie în trei tabele (`rezervare`, `ocupant`, `chitanta`), deci se face într-o tranzacție: ori se salvează toate, ori niciuna.

### 7.4 Paginile interfeței

| Pagină | Conținut |
|---|---|
| Login | Nume și parolă |
| Camere | Tabel cu tip, paturi, ocupată/liberă, date, următoarea rezervare |
| Detalii cameră | Dotări, inventar, necesar de consumabile; buton de tipărire |
| Clienți | Listă cu căutare; formular de adăugare cu datele din buletin |
| Rezervare nouă | Perioadă și număr de ocupanți → camere libere cu preț → titular și ceilalți ocupanți → avans afișat → salvare |
| Rezervări | Selector de lună; butoane Check-in, Check-out, Anulare; coloana „Operator” |
| Chitanțe | Listă cu operator; tipărirea unei chitanțe |
| Aprovizionări | Formular și listă |
| Rapoarte | Clienți la o dată · încasări și cheltuieli lunare · necesar zilnic de consumabile; fiecare cu buton de tipărire |

Camerele, tipurile, tarifele, dotările, inventarul, consumabilele și utilizatorii se introduc prin scriptul `02_date_test.sql`. Nu au pagini de editare, pentru că enunțul nu le cere.

**Tipărirea:** butonul apelează `window.print()`, iar o regulă `@media print` din CSS ascunde meniul și butoanele.

### 7.5 Structura proiectului

```
hotel/
├── sql/
│   ├── 01_schema.sql
│   ├── 02_date_test.sql
│   └── 03_rapoarte.sql
├── server/
│   ├── .env                 # datele de conectare la Azure; nu se urcă în git
│   ├── index.js             # pornește Express și leagă rutele
│   ├── db.js                # conexiunea la Azure SQL
│   ├── auth.js              # login și verificarea tokenului
│   ├── calcule.js           # funcția din §3.1
│   └── rute/
│       ├── camere.js
│       ├── clienti.js
│       ├── rezervari.js
│       ├── chitante.js
│       ├── aprovizionari.js
│       └── rapoarte.js
├── client/
│   └── src/
│       ├── main.jsx
│       ├── App.jsx          # meniul și rutele
│       ├── api.js           # o funcție care face fetch și adaugă tokenul
│       ├── stil.css
│       └── pagini/          # câte un fișier pentru fiecare pagină din §7.4
└── docs/
```

### 7.6 Reguli de cod

- Interogări parametrizate (`request.input(...)`), niciodată text lipit în SQL.
- Fiecare rută: citește parametrii → validează → rulează SQL → întoarce JSON.
- În React: `useState` și `useEffect`, componente funcție, fără alte abstracții.
- Dacă o bucată de cod nu poate fi explicată de toți trei, se rescrie mai simplu.

### 7.7 De pregătit pentru demo

- Azure SQL acceptă conexiuni doar de la adresele IP permise în firewall-ul serverului. Rețeaua din sala de prezentare va avea altă adresă decât cea de acasă: adăugați regula la fața locului sau folosiți hotspotul telefonului, testat dinainte.
- Deschideți aplicația cu câteva minute înainte, ca prima interogare să nu întârzie dacă baza a fost inactivă.
- Aveți la îndemână o copie locală a datelor de test (scripturile din `sql/`) pentru cazul în care nu merge conexiunea.

---

## 8. Structura documentației

1. **Introducere** – tema, tehnologiile alese și motivul
2. **Analiza cerințelor** – enunțul, regulile de business, interpretările (§2–§3)
3. **Proiectarea conceptuală** – entități, relații, cardinalități; diagrama E-R în notația Chen (§4)
4. **Proiectarea logică** – modelul relațional, dependențe funcționale, normalizare 1NF → BCNF (§5.7)
5. **Proiectarea fizică** – tabelele în formatul de la curs, scriptul de creare
6. **Interogări și rapoarte** – fiecare cerință minimă cu SQL-ul și o captură a rezultatului
7. **Aplicația** – arhitectura, autentificarea, capturi pentru fiecare flux
8. **Testare** – scenariile din §10 cu rezultatele obținute
9. **Concluzii și dezvoltări ulterioare** – lista din §2.3
10. **Bibliografie**
11. **Anexe** – codul SQL complet, instrucțiuni de pornire, contribuția fiecărui membru

---

## 9. Date de test

- 4 tipuri de cameră; 8–10 camere, cel puțin una din fiecare tip
- Tarife pentru fiecare combinație (tip × nr. ocupanți), inclusiv single
- 5–6 dotări, 6–8 mijloace fixe, 5–6 consumabile; inventar și necesar pentru fiecare cameră
- 10–12 clienți
- 3 utilizatori (recepționerii), cu operațiile împărțite între ei
- Rezervări care acoperă toate cazurile:
  - una finalizată, sub 10 nopți
  - una finalizată cu **12 nopți** (cu reducere)
  - una de exact **10 nopți** (fără reducere)
  - două în starea „cazat” acum, una single și una cu 3 ocupanți
  - două viitoare în starea „rezervata”
  - una anulată
  - una care trece dintr-o lună în alta
- Chitanțele de avans și de rest corespunzătoare
- 4–5 aprovizionări în luni diferite

---

## 10. Scenarii de test

| # | Scenariu | Rezultat așteptat |
|---|---|---|
| T1 | Rezervare de 5 nopți la 200 lei | Avans 100 lei, chitanță de avans, stare „rezervata” |
| T2 | Rezervare pe o cameră deja rezervată în perioadă | Camera nu apare ca liberă; salvarea este refuzată |
| T3 | Rezervare care începe în ziua plecării altui client | Acceptată |
| T4 | 4 ocupanți într-o cameră triplă | Refuzat |
| T5 | 1 ocupant într-o cameră dublă | Acceptat, cu tariful de single |
| T6 | Rezervare și check-out pentru 12 nopți la 200 lei | Avans 228, total 2 280, rest 2 052 |
| T7 | Check-out după exact 10 nopți | Fără reducere |
| T8 | Anularea unei rezervări | Camera redevine liberă în perioada respectivă |
| T9 | Lista camerelor ocupate | Exact camerele cu rezervare în starea „cazat” |
| T10 | Rezervări pe lună, cu una la cumpăna lunilor | Apare în ambele luni |
| T11 | Clienți la o dată, cameră cu 3 ocupanți | Apar toți trei, cu titularul marcat |
| T12 | Încasări lunare | Coincid cu suma chitanțelor adunate de mână |
| T13 | Cheltuieli lunare | Coincid cu valoarea aprovizionărilor din lună |
| T14 | Client cu CNP duplicat | Refuzat |
| T15 | Tipărire inventar și necesar de consumabile | Pagina tipărită conține doar lista |
| T16 | Cerere către server fără autentificare | Refuzată |
| T17 | Doi recepționeri creează câte o rezervare | Fiecare rezervare și chitanță arată operatorul corect |
