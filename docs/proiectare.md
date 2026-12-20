# Proiectarea bazei de date

Tema 7 – Bază de date pentru o unitate hotelieră. Documentul urmează pașii de la curs: proiectarea conceptuală (modelul E-R), maparea pe modelul relațional, normalizarea și proiectarea fizică.

---

## 1. Proiectarea conceptuală

### 1.1 Entități

| Entitate | Ce reprezintă | Identificator |
|---|---|---|
| TIP_CAMERA | un tip de unitate de cazare: dublă, triplă, apartament cu 1 sau 2 camere | id |
| CAMERA | o cameră sau un apartament, adică o unitate care se închiriază întreagă | id (numărul de pe ușă este și el unic) |
| DOTARE | o dotare posibilă: TV, frigider, aer condiționat… | id |
| MIJLOC_FIX | un tip de obiect de inventar: pat, dulap, scaun… | id |
| CONSUMABIL | un consumabil: săpun, hârtie igienică… | id |
| CLIENT | o persoană, cu datele din buletin | id (CNP-ul este și el unic) |
| TARIF | prețul pe noapte pentru un tip de cameră și un număr de ocupanți | id |
| REZERVARE | ocuparea unei camere pe o perioadă; devine sejur la check-in | id |
| CHITANTA | o plată: avansul sau restul de plată | id |
| APROVIZIONARE | o cumpărare de consumabile | id |
| UTILIZATOR | un recepționer care folosește aplicația | id |

### 1.2 Relații și cardinalități

| Relație | Între | Cardinalitate | Justificare |
|---|---|---|---|
| APARTINE | CAMERA – TIP_CAMERA | N:1 | fiecare cameră are un singur tip; un tip are mai multe camere |
| TARIFEAZA | TIP_CAMERA – TARIF | 1:N | un tip are câte un tarif pentru fiecare număr de ocupanți |
| DOTATA_CU | CAMERA – DOTARE | M:N | o cameră are mai multe dotări; o dotare apare în mai multe camere |
| CONTINE | CAMERA – MIJLOC_FIX | M:N, atribut `cantitate` | lista de inventar: câte bucăți din fiecare obiect are camera |
| NECESITA | CAMERA – CONSUMABIL | M:N, atribut `cantitate_zilnica` | lista de consumabile necesare pe zi pentru fiecare cameră |
| REZERVATA | CAMERA – REZERVARE | 1:N | o rezervare privește o cameră; o cameră are multe rezervări în timp |
| TITULAR | CLIENT – REZERVARE | 1:N | o rezervare are un singur titular, care plătește |
| OCUPA | CLIENT – REZERVARE | M:N | într-o rezervare stau una sau mai multe persoane; o persoană poate reveni |
| ACHITATA_PRIN | REZERVARE – CHITANTA | 1:N | o rezervare are chitanța de avans și chitanța pentru rest |
| CUMPARAT_PRIN | CONSUMABIL – APROVIZIONARE | 1:N | fiecare aprovizionare privește un consumabil |
| INREGISTREAZA | UTILIZATOR – REZERVARE | 1:N | se reține recepționerul care a creat rezervarea |
| EMITE | UTILIZATOR – CHITANTA | 1:N | se reține recepționerul care a emis chitanța |
| RECEPTIONEAZA | UTILIZATOR – APROVIZIONARE | 1:N | se reține recepționerul care a înregistrat aprovizionarea |

### 1.3 Diagrame

- `diagrame/er_chen_complet.png` – diagrama E-R în notația Chen, cu toate atributele;
- `diagrame/er_chen_simplificat.png` – aceeași diagramă, doar cu identificatorii;
- `diagrame/relational.png` – diagrama tabelelor rezultate, cu cheile primare și străine.

![Diagrama E-R](diagrame/er_chen_complet.png)

### 1.4 Ce nu am modelat ca entitate, și de ce

- **Starea camerei** (ocupată, data ocupării/eliberării, următoarea rezervare) nu este un atribut al camerei. Se deduce din rezervări, deci a o stoca ar însemna o informație care se poate contrazice cu rezervările.
- **Sejurul** nu este o entitate separată de rezervare: este aceeași rezervare, în starea „cazat”.
- **Furnizorul** este un atribut text al aprovizionării. Enunțul nu cere evidența furnizorilor.

---

## 2. Maparea pe modelul relațional

Regulile aplicate:

1. **Fiecare entitate devine o tabelă**, cu identificatorul ca cheie primară (`id`, generat automat).
2. **Relațiile 1:N** devin o cheie străină în tabela de pe partea „N”: `camera.id_tip_camera`, `tarif.id_tip_camera`, `rezervare.id_camera`, `rezervare.id_client`, `rezervare.creat_de`, `chitanta.id_rezervare`, `chitanta.emisa_de`, `aprovizionare.id_consumabil`, `aprovizionare.inregistrata_de`.
3. **Relațiile M:N** devin o tabelă de legătură, cu cheia primară compusă din cele două chei străine și cu atributele relației: `camera_dotare`, `inventar_camera` (+ `cantitate`), `necesar_consumabil` (+ `cantitate_zilnica`), `ocupant`.

Rezultă **15 tabele**: 11 din entități și 4 din relațiile M:N.

```
TIP_CAMERA(id, denumire, nr_incaperi, nr_paturi)
CAMERA(id, numar, etaj, id_tip_camera→TIP_CAMERA)
DOTARE(id, denumire)
CAMERA_DOTARE(id_camera→CAMERA, id_dotare→DOTARE)
MIJLOC_FIX(id, denumire)
INVENTAR_CAMERA(id_camera→CAMERA, id_mijloc_fix→MIJLOC_FIX, cantitate)
CONSUMABIL(id, denumire, unitate_masura)
NECESAR_CONSUMABIL(id_camera→CAMERA, id_consumabil→CONSUMABIL, cantitate_zilnica)
CLIENT(id, nume, prenume, cnp, serie_ci, numar_ci, data_nasterii, adresa, telefon)
TARIF(id, id_tip_camera→TIP_CAMERA, nr_ocupanti, pret_noapte)
UTILIZATOR(id, username, parola_hash, nume_complet)
REZERVARE(id, id_client→CLIENT, id_camera→CAMERA, data_sosire, data_plecare, nr_ocupanti,
          tarif_noapte, avans, stare, creat_de→UTILIZATOR)
OCUPANT(id_rezervare→REZERVARE, id_client→CLIENT)
CHITANTA(id, id_rezervare→REZERVARE, data_emiterii, suma, tip, emisa_de→UTILIZATOR)
APROVIZIONARE(id, data, id_consumabil→CONSUMABIL, cantitate, pret_unitar, furnizor,
              inregistrata_de→UTILIZATOR)
```

---

## 3. Normalizarea

### 3.1 Punctul de plecare: o relație nenormalizată

Dacă toate informațiile despre o rezervare ar sta într-o singură „fișă”, ar arăta așa:

```
FISA_REZERVARE(nr_rezervare, data_sosire, data_plecare, nr_ocupanti, stare,
               cnp_titular, nume_titular, prenume_titular, adresa_titular, ...,
               numar_camera, etaj, tip_camera, nr_paturi, nr_incaperi, pret_noapte,
               { dotare },
               { cnp_ocupant, nume_ocupant, prenume_ocupant, ... },
               { nr_chitanta, data_chitanta, suma, tip_plata })
```

Acoladele marchează **grupuri repetitive**: o rezervare are mai multe dotări (prin cameră), mai mulți ocupanți și mai multe chitanțe.

### 3.2 Dependențele funcționale

| Dependență | Semnificație |
|---|---|
| `nr_rezervare → data_sosire, data_plecare, nr_ocupanti, stare, cnp_titular, numar_camera` | rezervarea își determină perioada, titularul și camera |
| `cnp → nume, prenume, serie_ci, numar_ci, data_nasterii, adresa, telefon` | CNP-ul identifică persoana |
| `numar_camera → etaj, tip_camera` | camera își determină etajul și tipul |
| `tip_camera → nr_paturi, nr_incaperi` | capacitatea ține de tip, nu de cameră |
| `{tip_camera, nr_ocupanti} → pret_noapte` | planul tarifar |
| `{numar_camera, mijloc_fix} → cantitate` | lista de inventar |
| `{numar_camera, consumabil} → cantitate_zilnica` | necesarul de consumabile |
| `nr_chitanta → data_chitanta, suma, tip_plata, nr_rezervare` | chitanța aparține unei rezervări |

### 3.3 Prima formă normală (1NF)

O relație este în 1NF dacă toate atributele sunt atomice și nu există grupuri repetitive.

Grupurile repetitive se scot în relații separate, care preiau cheia rezervării:

```
REZERVARE(nr_rezervare, data_sosire, data_plecare, nr_ocupanti, stare, cnp_titular,
          nume_titular, ..., numar_camera, etaj, tip_camera, nr_paturi, nr_incaperi, pret_noapte)
OCUPANT(nr_rezervare, cnp, nume, prenume, adresa, ...)
CHITANTA(nr_chitanta, nr_rezervare, data_chitanta, suma, tip_plata)
CAMERA_DOTARE(numar_camera, dotare)
```

Tot pentru atomicitate, seria și numărul actului de identitate sunt câmpuri separate, iar dotările nu sunt o listă scrisă într-un singur câmp.

### 3.4 A doua formă normală (2NF)

O relație este în 2NF dacă este în 1NF și niciun atribut non-cheie nu depinde de o parte a unei chei compuse.

`OCUPANT` are cheia `{nr_rezervare, cnp}`, dar `nume, prenume, adresa…` depind doar de `cnp`. Este o **dependență parțială**. Datele persoanei se mută într-o relație separată:

```
CLIENT(cnp, nume, prenume, serie_ci, numar_ci, data_nasterii, adresa, telefon)
OCUPANT(nr_rezervare, cnp)
```

În tabelele de legătură rămase (`INVENTAR_CAMERA`, `NECESAR_CONSUMABIL`), atributul `cantitate` depinde de **întreaga** cheie (o cameră anume și un obiect anume), deci sunt în 2NF.

### 3.5 A treia formă normală (3NF)

O relație este în 3NF dacă este în 2NF și niciun atribut non-cheie nu depinde de un alt atribut non-cheie (fără dependențe tranzitive).

În `REZERVARE` rămân trei dependențe tranzitive:

| Lanț tranzitiv | Rezolvare |
|---|---|
| `nr_rezervare → cnp_titular → nume_titular, adresa_titular…` | datele titularului sunt deja în `CLIENT`; în rezervare rămâne doar cheia lui |
| `nr_rezervare → numar_camera → etaj, tip_camera → nr_paturi, nr_incaperi` | se separă `CAMERA(numar_camera, etaj, tip_camera)` și `TIP_CAMERA(tip_camera, nr_paturi, nr_incaperi)` |
| `nr_rezervare → {tip_camera, nr_ocupanti} → pret_noapte` | se separă `TARIF(tip_camera, nr_ocupanti, pret_noapte)` |

### 3.6 Forma normală Boyce-Codd (BCNF)

O relație este în BCNF dacă orice determinant este o cheie candidat.

| Tabelă | Determinanți | Sunt chei candidat? |
|---|---|---|
| CLIENT | `id`, `cnp` | da, amândouă sunt unice |
| CAMERA | `id`, `numar` | da, amândouă sunt unice |
| TARIF | `id`, `{id_tip_camera, nr_ocupanti}` | da, perechea are constrângere UNIQUE |
| celelalte | doar cheia primară | da |

Toate cele 15 tabele sunt în BCNF.

### 3.7 Abateri asumate de la normalizare

| Câmp | De ce este păstrat |
|---|---|
| `rezervare.tarif_noapte` | pare să depindă de tarif, dar este **prețul de la momentul rezervării**. Dacă planul tarifar se schimbă, rezervările vechi trebuie să-și păstreze prețul. |
| `rezervare.avans` | este suma stabilită la rezervare, la fel ca mai sus. |

Totalul de plată, reducerea și restul **nu** sunt stocate: se calculează din `tarif_noapte` și din datele de sosire și plecare.

### 3.8 Cheile surogat

După normalizare, cheile naturale (`cnp`, `numar_camera`, `tip_camera`) sunt înlocuite cu chei surogat `id`, numere generate automat. Cheile naturale rămân unice prin constrângeri UNIQUE. Avantajul: dacă se corectează un CNP introdus greșit sau se renumerotează o cameră, nu trebuie modificate cheile străine din alte tabele.

---

## 4. Proiectarea fizică

Sistemul de gestiune: **Azure SQL Database** (Microsoft SQL Server, dialectul T-SQL).

Notații: `*` = câmp obligatoriu (NOT NULL), `o` = câmp opțional.

### 4.1 Tabelele

#### Tabela TIP_CAMERA

Tipurile de unități de cazare.

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK | * | id | identificatorul tipului | INT; unic, număr întreg generat automat |
|  | * | denumire | numele tipului | NVARCHAR(50); unic; ex. „Dublă”, „Apartament 2 camere” |
|  | * | nr_incaperi | numărul de încăperi | TINYINT; 1 sau 2 |
|  | * | nr_paturi | capacitatea maximă | TINYINT; număr întreg ≥ 2 |

#### Tabela CAMERA

Camerele și apartamentele hotelului.

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK | * | id | identificatorul camerei | INT; unic, număr întreg generat automat |
|  | * | numar | numărul de pe ușă | VARCHAR(10); unic; ex. „204” |
|  | * | etaj | etajul | TINYINT; număr întreg ≥ 0 |
| FK | * | id_tip_camera | tipul camerei | INT; valoare din câmpul id al tabelei TIP_CAMERA |

#### Tabela DOTARE

Dotările posibile ale unei camere.

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK | * | id | identificatorul dotării | INT; unic, număr întreg generat automat |
|  | * | denumire | numele dotării | NVARCHAR(50); unic; ex. „TV”, „Frigider” |

#### Tabela CAMERA_DOTARE

Dotările fiecărei camere (legătură M:N).

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK, FK | * | id_camera | camera | INT; valoare din câmpul id al tabelei CAMERA |
| PK, FK | * | id_dotare | dotarea | INT; valoare din câmpul id al tabelei DOTARE |

#### Tabela MIJLOC_FIX

Tipurile de mijloace fixe.

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK | * | id | identificatorul mijlocului fix | INT; unic, număr întreg generat automat |
|  | * | denumire | numele obiectului | NVARCHAR(50); unic; ex. „Pat”, „Dulap” |

#### Tabela INVENTAR_CAMERA

Lista de inventar a fiecărei camere (legătură M:N).

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK, FK | * | id_camera | camera | INT; valoare din câmpul id al tabelei CAMERA |
| PK, FK | * | id_mijloc_fix | obiectul de inventar | INT; valoare din câmpul id al tabelei MIJLOC_FIX |
|  | * | cantitate | numărul de bucăți | SMALLINT; număr întreg > 0 |

#### Tabela CONSUMABIL

Consumabilele folosite în camere.

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK | * | id | identificatorul consumabilului | INT; unic, număr întreg generat automat |
|  | * | denumire | numele consumabilului | NVARCHAR(80); unic; ex. „Săpun” |
|  | * | unitate_masura | unitatea de măsură | NVARCHAR(10); ex. „buc”, „rolă” |

#### Tabela NECESAR_CONSUMABIL

Necesarul zilnic de consumabile al fiecărei camere (legătură M:N).

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK, FK | * | id_camera | camera | INT; valoare din câmpul id al tabelei CAMERA |
| PK, FK | * | id_consumabil | consumabilul | INT; valoare din câmpul id al tabelei CONSUMABIL |
|  | * | cantitate_zilnica | cantitatea necesară pe zi | DECIMAL(6,2); număr real > 0 |

#### Tabela CLIENT

Clienții, cu datele din buletin.

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK | * | id | identificatorul clientului | INT; unic, număr întreg generat automat |
|  | * | nume | numele de familie | NVARCHAR(50); text |
|  | * | prenume | prenumele | NVARCHAR(50); text |
|  | * | cnp | codul numeric personal | CHAR(13); unic; exact 13 cifre |
|  | * | serie_ci | seria actului de identitate | CHAR(2); 2 litere |
|  | * | numar_ci | numărul actului de identitate | CHAR(6); 6 cifre |
|  | * | data_nasterii | data nașterii | DATE; dată calendaristică |
|  | * | adresa | domiciliul din buletin | NVARCHAR(200); text |
|  | o | telefon | telefonul de contact | VARCHAR(20); text |

#### Tabela TARIF

Planul tarifar: prețul pe noapte după tipul camerei și numărul de ocupanți.

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK | * | id | identificatorul tarifului | INT; unic, număr întreg generat automat |
| FK | * | id_tip_camera | tipul de cameră tarifat | INT; valoare din câmpul id al tabelei TIP_CAMERA |
|  | * | nr_ocupanti | numărul de persoane cazate | TINYINT; număr întreg ≥ 1; unic împreună cu id_tip_camera |
|  | * | pret_noapte | prețul pe noapte, în lei | DECIMAL(10,2); număr real > 0 |

#### Tabela UTILIZATOR

Recepționerii care folosesc aplicația.

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK | * | id | identificatorul utilizatorului | INT; unic, număr întreg generat automat |
|  | * | username | numele de autentificare | VARCHAR(30); unic |
|  | * | parola_hash | parola, sub formă de hash bcrypt | VARCHAR(255); niciodată parola în clar |
|  | * | nume_complet | numele afișat în aplicație | NVARCHAR(80); text |

#### Tabela REZERVARE

Rezervările; o rezervare devine sejur la check-in.

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK | * | id | identificatorul rezervării | INT; unic, număr întreg generat automat |
| FK | * | id_client | titularul rezervării | INT; valoare din câmpul id al tabelei CLIENT |
| FK | * | id_camera | camera rezervată | INT; valoare din câmpul id al tabelei CAMERA |
|  | * | data_sosire | data ocupării | DATE; dată calendaristică |
|  | * | data_plecare | data eliberării | DATE; dată ulterioară datei de sosire |
|  | * | nr_ocupanti | numărul de persoane | TINYINT; număr întreg ≥ 1 |
|  | * | tarif_noapte | prețul pe noapte la momentul rezervării | DECIMAL(10,2); copiat din TARIF |
|  | * | avans | avansul de 10 % | DECIMAL(10,2); număr real ≥ 0 |
|  | * | stare | starea rezervării | VARCHAR(10); una din: rezervata, cazat, finalizata, anulata |
| FK | * | creat_de | recepționerul care a înregistrat-o | INT; valoare din câmpul id al tabelei UTILIZATOR |

#### Tabela OCUPANT

Persoanele cazate în fiecare rezervare (legătură M:N).

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK, FK | * | id_rezervare | rezervarea | INT; valoare din câmpul id al tabelei REZERVARE |
| PK, FK | * | id_client | persoana cazată | INT; valoare din câmpul id al tabelei CLIENT |

#### Tabela CHITANTA

Chitanțele emise.

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK | * | id | numărul chitanței | INT; unic, număr întreg generat automat |
| FK | * | id_rezervare | rezervarea achitată | INT; valoare din câmpul id al tabelei REZERVARE |
|  | * | data_emiterii | data emiterii | DATE; dată calendaristică |
|  | * | suma | suma încasată, în lei | DECIMAL(10,2); număr real > 0 |
|  | * | tip | tipul plății | VARCHAR(10); una din: avans, rest |
| FK | * | emisa_de | recepționerul care a emis-o | INT; valoare din câmpul id al tabelei UTILIZATOR |

#### Tabela APROVIZIONARE

Cumpărările de consumabile; din ele rezultă cheltuielile lunare.

| Tip de cheie | Opționalitate | Denumire câmp | Descriere | Detalii |
|---|---|---|---|---|
| PK | * | id | identificatorul aprovizionării | INT; unic, număr întreg generat automat |
|  | * | data | data cumpărării | DATE; dată calendaristică |
| FK | * | id_consumabil | consumabilul cumpărat | INT; valoare din câmpul id al tabelei CONSUMABIL |
|  | * | cantitate | cantitatea cumpărată | DECIMAL(10,2); număr real > 0 |
|  | * | pret_unitar | prețul pe unitate, în lei | DECIMAL(10,2); număr real > 0 |
|  | o | furnizor | numele furnizorului | NVARCHAR(80); text liber |
| FK | * | inregistrata_de | recepționerul care a înregistrat-o | INT; valoare din câmpul id al tabelei UTILIZATOR |
### 4.2 Constrângeri de integritate

| Tip | Unde | Ce asigură |
|---|---|---|
| PRIMARY KEY | toate tabelele | unicitatea fiecărei linii |
| FOREIGN KEY | 17 chei străine (vezi diagrama relațională) | nu există rezervări pentru camere sau clienți inexistenți etc. |
| UNIQUE | `tip_camera.denumire`, `camera.numar`, `dotare.denumire`, `mijloc_fix.denumire`, `consumabil.denumire`, `client.cnp`, `utilizator.username`, `tarif(id_tip_camera, nr_ocupanti)` | fără duplicate |
| CHECK | `tip_camera`: `nr_paturi >= 2`, `nr_incaperi IN (1,2)` | tipuri de cameră valide |
| CHECK | `client.cnp` are 13 cifre | CNP valid ca formă |
| CHECK | `rezervare`: `data_plecare > data_sosire`, `nr_ocupanti >= 1`, `stare IN (...)` | rezervări coerente |
| CHECK | `chitanta`: `suma > 0`, `tip IN ('avans','rest')` | chitanțe valide |
| CHECK | cantități și prețuri `> 0` | valori pozitive |

### 4.3 Reguli verificate în aplicație, nu în baza de date

Unele reguli implică mai multe tabele sau mai multe linii, așa că le verifică serverul înainte de a scrie în baza de date. Am ales asta în locul triggerelor, pentru simplitate.

| Regulă | Motiv |
|---|---|
| numărul de ocupanți nu depășește numărul de paturi | compară `rezervare` cu `tip_camera` |
| o cameră nu are două rezervări active suprapuse | compară o rezervare cu celelalte rezervări ale camerei |
| există un tarif pentru tipul camerei și numărul de ocupanți | caută în `tarif` |
| trecerile de stare: rezervata → cazat → finalizata, rezervata → anulata | depind de starea curentă |

### 4.4 Indecși

SQL Server creează automat un index pentru fiecare PRIMARY KEY și UNIQUE. În plus, `01_schema.sql` creează un index pe `rezervare(id_camera, data_sosire, data_plecare)`, folosit la căutarea camerelor libere.
