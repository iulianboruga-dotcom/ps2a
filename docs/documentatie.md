# Bază de date pentru o unitate hotelieră

**Proiect Sincretic 2A – Tema 7**
Universitatea Politehnica Timișoara · Automatică și Calculatoare, învățământ la distanță · anul 3

Echipa: Iulian-Constantin Borugă · Paul Pteancu Vasile · Paula Florina Ciurcea Lupinca

---

## Cuprins

1. Introducere
2. Analiza cerințelor
3. Proiectarea conceptuală
4. Proiectarea logică
5. Proiectarea fizică
6. Interogări și rapoarte
7. Aplicația
8. Testare
9. Concluzii și dezvoltări ulterioare
10. Bibliografie
11. Anexe

---

## 1. Introducere

Proiectul informatizează activitatea unui hotel cu camere duble, camere triple și apartamente cu una sau două camere: evidența camerelor cu dotările, inventarul și consumabilele lor, a clienților, a rezervărilor și a plăților, precum și a aprovizionărilor cu consumabile.

Rezultatul are două părți:
- o **bază de date relațională** cu 15 tabele, normalizată până la forma Boyce-Codd;
- o **aplicație web** pentru recepție, prin care se fac rezervări, check-in și check-out, se emit chitanțe și se obțin rapoartele cerute.

### 1.1 Tehnologiile alese

| Componentă | Tehnologie | De ce |
|---|---|---|
| Baza de date | **Azure SQL Database** (Microsoft SQL Server, dialectul T-SQL) | sistem relațional complet (chei, constrângeri, vederi, tranzacții), găzduit în cloud, accesibil întregii echipe |
| Server | **Node.js + Express** | puțin cod pentru o interfață de programare (API) simplă; același limbaj ca interfața |
| Interfață | **React**, cu **Vite** | pagini construite din componente, ușor de împărțit între membrii echipei |

Între interfață și baza de date există un server, pentru că parola bazei de date nu poate fi trimisă în browser. Interfața cere datele de la server, iar serverul este singurul care se conectează la Azure.

---

## 2. Analiza cerințelor

### 2.1 Enunțul

> Se dorește informatizarea unei unități hoteliere care are un anumit număr de camere și apartamente. O cameră poate avea minim 2 paturi, dar poate fi ocupată de o singură persoană în regim single. Există și camere cu 3 paturi, precum și apartamente cu 1 sau 2 camere.
>
> Fiecare cameră are o listă de inventar mijloace fixe (nr. de paturi, dulapuri, scaune etc.) și pentru fiecare cameră se întocmește o listă de consumabile necesare (săpun, hârtie igienică etc.).
>
> Se specifică pentru fiecare cameră nr. de paturi, dotarea (TV, frigider etc.), dacă este sau nu ocupată, data ocupării/eliberării, data următoarei rezervări. Pentru fiecare client se rețin datele din buletin, se pot emite chitanțe, iar în caz de rezervare se plătește de către client un avans în valoare de 10% din tariful de cazare pe perioada solicitată. Hotelul are un plan tarifar stabilit pe camere/număr de ocupanți. Dacă clientul depășește 10 zile beneficiază de o reducere de 5% din suma totală pe care trebuie să o achite.
>
> Cerințe minime: se vor putea lista în orice moment camerele ocupate, situația rezervărilor pe o anumită lună, lista tuturor clienților la o anumită dată cu toate informațiile corespunzătoare; se vor putea obține liste cu încasările/cheltuielile lunare; se vor tipări lista de inventar mijloace fixe pentru o anumită cameră și necesarul zilnic de consumabile; interfața.

### 2.2 Cerințe funcționale

| # | Cerință | Rezolvare |
|---|---|---|
| F1 | evidența camerelor, cu tipul, paturile și dotările | tabelele TIP_CAMERA, CAMERA, DOTARE, CAMERA_DOTARE |
| F2 | lista de inventar și lista de consumabile pentru fiecare cameră | INVENTAR_CAMERA, NECESAR_CONSUMABIL |
| F3 | starea camerei: ocupată, data ocupării/eliberării, următoarea rezervare | vederea `v_stare_camera`, calculată din rezervări |
| F4 | clienții, cu datele din buletin | tabela CLIENT |
| F5 | planul tarifar pe tip de cameră și număr de ocupanți | tabela TARIF |
| F6 | rezervări cu avans de 10 % și reducere de 5 % peste 10 zile | REZERVARE, regulile R1–R5 |
| F7 | chitanțe | tabela CHITANTA: chitanța de avans la rezervare, cea pentru rest la check-out |
| F8 | aprovizionări și cheltuieli lunare | tabela APROVIZIONARE |
| F9 | evidența persoanelor cazate și a titularului | tabela OCUPANT; titularul este `rezervare.id_client` |
| F10 | autentificarea recepționerilor și evidența operatorului | tabela UTILIZATOR; fiecare rezervare, chitanță și aprovizionare reține cine a înregistrat-o |
| F11 | cele șase rapoarte minime, cu tipărire | secțiunea 6 |

### 2.3 Reguli de calcul

| Cod | Regulă | Formulă |
|---|---|---|
| R1 | numărul de nopți | `nopti = data_plecare − data_sosire` |
| R2 | reducerea | dacă `nopti > 10`: `reducere = 5 % × tarif_noapte × nopti`, altfel 0 |
| R3 | totalul de plată | `total = tarif_noapte × nopti − reducere` |
| R4 | avansul | `avans = 10 % × total` |
| R5 | restul la plecare | `rest = total − suma chitanțelor deja emise` |

**Interpretări stabilite în echipă:**
- „depășește 10 zile” înseamnă 11 nopți sau mai multe; exact 10 nopți nu primesc reducere;
- avansul se calculează din suma reală, cu reducerea aplicată;
- avansul nu se returnează la anulare.

**Exemplu:** cameră dublă, 2 persoane, 200 lei/noapte, 12 nopți → valoare 2 400 lei, reducere 120 lei, total 2 280 lei, avans 228 lei, rest la plecare 2 052 lei.

### 2.4 Reguli de validare

| Cod | Regulă |
|---|---|
| V1 | data plecării este după data sosirii |
| V2 | o cameră nu are două rezervări active (rezervată sau cazat) care se suprapun; o rezervare poate începe în ziua în care se termină alta |
| V3 | numărul de ocupanți este între 1 și numărul de paturi |
| V4 | există un tarif pentru tipul camerei și numărul de ocupanți |
| V5 | CNP-ul este unic și are 13 cifre |
| V6 | check-in doar pentru o rezervare „rezervată”, check-out doar pentru una „cazat”, anulare doar pentru una „rezervată” |
| V7 | rezervările anulate nu ocupă camera |

### 2.5 Stările unei rezervări

```
       creare + chitanța de avans
                  │
                  ▼
            [rezervata] ──── anulare ───▶ [anulata]
                  │
              check-in
                  ▼
              [cazat]
                  │
   check-out + chitanța pentru rest
                  ▼
            [finalizata]
```

Un client venit fără rezervare se înregistrează ca o rezervare nouă, urmată imediat de check-in.

---

## 3. Proiectarea conceptuală

### 3.1 Entități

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

### 3.2 Relații și cardinalități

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

### 3.3 Diagrame

- `diagrame/er_chen_complet.png` – diagrama E-R în notația Chen, cu toate atributele;
- `diagrame/er_chen_simplificat.png` – aceeași diagramă, doar cu identificatorii;
- `diagrame/relational.png` – diagrama tabelelor rezultate, cu cheile primare și străine.

![Diagrama E-R](diagrame/er_chen_complet.png)

### 3.4 Ce nu am modelat ca entitate, și de ce

- **Starea camerei** (ocupată, data ocupării/eliberării, următoarea rezervare) nu este un atribut al camerei. Se deduce din rezervări, deci a o stoca ar însemna o informație care se poate contrazice cu rezervările.
- **Sejurul** nu este o entitate separată de rezervare: este aceeași rezervare, în starea „cazat”.
- **Furnizorul** este un atribut text al aprovizionării. Enunțul nu cere evidența furnizorilor.

---

## 4. Proiectarea logică

### 4.1 Maparea pe modelul relațional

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

![Diagrama relațională](diagrame/relational.png)

### 4.2 Normalizarea

#### 4.2.1 Punctul de plecare: o relație nenormalizată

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

#### 4.2.2 Dependențele funcționale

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

#### 4.2.3 Prima formă normală (1NF)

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

#### 4.2.4 A doua formă normală (2NF)

O relație este în 2NF dacă este în 1NF și niciun atribut non-cheie nu depinde de o parte a unei chei compuse.

`OCUPANT` are cheia `{nr_rezervare, cnp}`, dar `nume, prenume, adresa…` depind doar de `cnp`. Este o **dependență parțială**. Datele persoanei se mută într-o relație separată:

```
CLIENT(cnp, nume, prenume, serie_ci, numar_ci, data_nasterii, adresa, telefon)
OCUPANT(nr_rezervare, cnp)
```

În tabelele de legătură rămase (`INVENTAR_CAMERA`, `NECESAR_CONSUMABIL`), atributul `cantitate` depinde de **întreaga** cheie (o cameră anume și un obiect anume), deci sunt în 2NF.

#### 4.2.5 A treia formă normală (3NF)

O relație este în 3NF dacă este în 2NF și niciun atribut non-cheie nu depinde de un alt atribut non-cheie (fără dependențe tranzitive).

În `REZERVARE` rămân trei dependențe tranzitive:

| Lanț tranzitiv | Rezolvare |
|---|---|
| `nr_rezervare → cnp_titular → nume_titular, adresa_titular…` | datele titularului sunt deja în `CLIENT`; în rezervare rămâne doar cheia lui |
| `nr_rezervare → numar_camera → etaj, tip_camera → nr_paturi, nr_incaperi` | se separă `CAMERA(numar_camera, etaj, tip_camera)` și `TIP_CAMERA(tip_camera, nr_paturi, nr_incaperi)` |
| `nr_rezervare → {tip_camera, nr_ocupanti} → pret_noapte` | se separă `TARIF(tip_camera, nr_ocupanti, pret_noapte)` |

#### 4.2.6 Forma normală Boyce-Codd (BCNF)

O relație este în BCNF dacă orice determinant este o cheie candidat.

| Tabelă | Determinanți | Sunt chei candidat? |
|---|---|---|
| CLIENT | `id`, `cnp` | da, amândouă sunt unice |
| CAMERA | `id`, `numar` | da, amândouă sunt unice |
| TARIF | `id`, `{id_tip_camera, nr_ocupanti}` | da, perechea are constrângere UNIQUE |
| celelalte | doar cheia primară | da |

Toate cele 15 tabele sunt în BCNF.

#### 4.2.7 Abateri asumate de la normalizare

| Câmp | De ce este păstrat |
|---|---|
| `rezervare.tarif_noapte` | pare să depindă de tarif, dar este **prețul de la momentul rezervării**. Dacă planul tarifar se schimbă, rezervările vechi trebuie să-și păstreze prețul. |
| `rezervare.avans` | este suma stabilită la rezervare, la fel ca mai sus. |

Totalul de plată, reducerea și restul **nu** sunt stocate: se calculează din `tarif_noapte` și din datele de sosire și plecare.

#### 4.2.8 Cheile surogat

După normalizare, cheile naturale (`cnp`, `numar_camera`, `tip_camera`) sunt înlocuite cu chei surogat `id`, numere generate automat. Cheile naturale rămân unice prin constrângeri UNIQUE. Avantajul: dacă se corectează un CNP introdus greșit sau se renumerotează o cameră, nu trebuie modificate cheile străine din alte tabele.

---

## 5. Proiectarea fizică

Sistemul de gestiune: **Azure SQL Database** (Microsoft SQL Server, dialectul T-SQL).

Notații: `*` = câmp obligatoriu (NOT NULL), `o` = câmp opțional.

### 5.1 Tabelele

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
### 5.2 Constrângeri de integritate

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

### 5.3 Reguli verificate în aplicație, nu în baza de date

Unele reguli implică mai multe tabele sau mai multe linii, așa că le verifică serverul înainte de a scrie în baza de date. Am ales asta în locul triggerelor, pentru simplitate.

| Regulă | Motiv |
|---|---|
| numărul de ocupanți nu depășește numărul de paturi | compară `rezervare` cu `tip_camera` |
| o cameră nu are două rezervări active suprapuse | compară o rezervare cu celelalte rezervări ale camerei |
| există un tarif pentru tipul camerei și numărul de ocupanți | caută în `tarif` |
| trecerile de stare: rezervata → cazat → finalizata, rezervata → anulata | depind de starea curentă |

### 5.4 Indecși

SQL Server creează automat un index pentru fiecare PRIMARY KEY și UNIQUE. În plus, `01_schema.sql` creează un index pe `rezervare(id_camera, data_sosire, data_plecare)`, folosit la căutarea camerelor libere.

### 5.5 Vederea pentru starea camerelor

Enunțul cere, pentru fiecare cameră, dacă este ocupată, data ocupării și a eliberării și data următoarei rezervări. Aceste informații nu sunt stocate, ci calculate de vederea `v_stare_camera` din rezervări:

```sql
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
```

Scriptul complet de creare este `sql/01_schema.sql`; datele de test sunt în `sql/02_date_test.sql`.

---

## 6. Interogări și rapoarte

Toate interogările sunt în `sql/03_rapoarte.sql`. Serverul folosește aceleași interogări, cu parametri (`@data`, `@id_camera` etc.) primiți de la interfață.

### 6.1 Camerele ocupate în acest moment

```sql
-- 2.1 Camerele ocupate în acest moment
SELECT numar, tip, data_ocuparii, data_eliberarii
FROM v_stare_camera
WHERE ocupata = 1
ORDER BY numar;
```

În aplicație: pagina **Camere**, bifa „Doar camerele ocupate”, butonul „Tipărește”.

![Camerele ocupate](capturi/03_camere_ocupate.png)

### 6.2 Situația rezervărilor pe o lună

```sql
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
```

O rezervare intră în raportul unei luni dacă are cel puțin o noapte în acea lună, deci o rezervare care trece dintr-o lună în alta apare în amândouă. În aplicație: pagina **Rezervări**, cu alegerea lunii.

![Rezervările lunii](capturi/10_checkout.png)

### 6.3 Clienții aflați în hotel la o anumită dată

```sql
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
```

Raportul include toate persoanele cazate, nu doar titularii, cu toate datele din buletin. În aplicație: **Rapoarte → Clienți la o dată**.

![Clienții la o dată](capturi/12_raport_clienti.png)

### 6.4 Încasările și cheltuielile lunare

```sql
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
```

Încasările sunt sumele de pe chitanțe; cheltuielile sunt valoarea aprovizionărilor cu consumabile. În aplicație, **Rapoarte → Încasări și cheltuieli lunare** pune cele două liste pe același rând, pentru fiecare lună, împreună cu diferența.

![Încasări și cheltuieli](capturi/14_raport_incasari_cheltuieli.png)

### 6.5 Lista de inventar a unei camere

```sql
-- 2.6 Lista de inventar (mijloace fixe) pentru o cameră
SELECT m.denumire, i.cantitate
FROM inventar_camera i
JOIN mijloc_fix m ON m.id = i.id_mijloc_fix
WHERE i.id_camera = @id_camera
ORDER BY m.denumire;
```

### 6.6 Necesarul zilnic de consumabile

Pentru o cameră:

```sql
-- 2.7a Necesarul zilnic de consumabile pentru o cameră
SELECT co.denumire, co.unitate_masura, n.cantitate_zilnica
FROM necesar_consumabil n
JOIN consumabil co ON co.id = n.id_consumabil
WHERE n.id_camera = @id_camera
ORDER BY co.denumire;
```

Pentru tot hotelul, într-o zi:

```sql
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
```

Inventarul și necesarul unei camere se tipăresc de pe pagina camerei; necesarul pe hotel, din **Rapoarte → Necesar zilnic de consumabile**.

![Pagina unei camere, la tipărire](capturi/05_detalii_camera_tiparire.png)

### 6.7 Camerele libere într-o perioadă

Interogarea folosită la crearea unei rezervări:

```sql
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
```

---

## 7. Aplicația

### 7.1 Arhitectura

```
React (browser)  ──HTTP/JSON──▶  Express (Node.js)  ──SQL──▶  Azure SQL Database
```

| Parte | Fișiere | Rol |
|---|---|---|
| Server | `index.js` | pornește serverul, leagă rutele, tratează erorile |
| | `db.js` | conexiunea la Azure SQL; funcțiile `query` (interogare cu parametri) și `tranzactie` |
| | `auth.js` | login și verificarea tokenului |
| | `calcule.js` | regulile R1–R4 |
| | `validare.js` | verificarea datelor și mesajele de eroare |
| | `rute/*.js` | câte un fișier pentru fiecare grup de operații |
| Interfață | `App.jsx` | meniul și paginile; afișează login-ul dacă utilizatorul nu e autentificat |
| | `api.js` | trimite cererile la server cu tokenul; formatează datele și sumele |
| | `pagini/*.jsx` | Login, Camere, DetaliiCamera, Clienti, RezervareNoua, Rezervari, Chitante, Chitanta, Aprovizionari, Rapoarte |

Biblioteci folosite: `express`, `mssql`, `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors` pe server; `react`, `react-dom`, `react-router-dom` în interfață.

### 7.2 Operațiile serverului

| Metodă și cale | Ce face |
|---|---|
| `POST /api/login` | autentificare; întoarce un token |
| `GET /api/camere` | camerele, cu starea din `v_stare_camera` |
| `GET /api/camere/libere` | camerele libere într-o perioadă, cu prețul, reducerea, totalul și avansul |
| `GET /api/camere/:id` | dotările, inventarul și necesarul de consumabile ale unei camere |
| `GET /api/clienti`, `POST /api/clienti` | căutare și adăugare de clienți |
| `GET /api/rezervari?luna=` | rezervările unei luni |
| `GET /api/rezervari/:id` | o rezervare, cu ocupanții, chitanțele și calculul sumelor |
| `POST /api/rezervari` | rezervare nouă: rezervarea, ocupanții și chitanța de avans, într-o tranzacție |
| `POST /api/rezervari/:id/checkin` | rezervata → cazat |
| `POST /api/rezervari/:id/checkout` | chitanța pentru rest; cazat → finalizata, într-o tranzacție |
| `POST /api/rezervari/:id/anulare` | rezervata → anulata |
| `GET /api/chitante`, `GET /api/chitante/:id` | lista chitanțelor și o chitanță de tipărit |
| `GET /api/aprovizionari`, `POST /api/aprovizionari` | lista și adăugarea aprovizionărilor |
| `GET /api/rapoarte/clienti`, `/incasari-cheltuieli`, `/necesar` | rapoartele din secțiunea 6 |

Toate interogările folosesc parametri (`@nume`), niciodată valori lipite în textul SQL, ca să nu fie posibil un atac de tip SQL injection.

### 7.3 Autentificarea și evidența operatorului

1. Recepționerul trimite numele și parola. Serverul compară parola cu hash-ul bcrypt din tabela UTILIZATOR; parolele nu sunt stocate în clar.
2. Dacă parola e corectă, serverul întoarce un token semnat (JWT), care conține id-ul utilizatorului.
3. Interfața trimite tokenul la fiecare cerere. Fără token valid, serverul refuză orice operație.
4. La salvarea unei rezervări, chitanțe sau aprovizionări, serverul completează operatorul cu id-ul din token, nu cu o valoare venită din formular.

![Login](capturi/01_login.png)

### 7.4 Fluxul principal

**Rezervare nouă.** Recepționerul alege perioada și numărul de ocupanți. Aplicația arată camerele libere, cu prețul, reducerea, totalul și avansul. După alegerea camerei, a titularului și a celorlalți ocupanți, rezervarea se salvează împreună cu chitanța de avans.

![Rezervare nouă](capturi/07_rezervare_noua.png)

![Chitanța de avans](capturi/09_chitanta_tiparire.png)

**Check-in și check-out.** Pe pagina Rezervări, butoanele apar în funcție de starea rezervării. La check-out se calculează totalul, se scade ce s-a plătit deja și se emite chitanța pentru rest.

![Check-out](capturi/10_checkout.png)

**Clienți, chitanțe, aprovizionări.**

![Clienți](capturi/06_clienti.png)

![Chitanțe](capturi/11_chitante.png)

![Aprovizionări](capturi/16_aprovizionari.png)

### 7.5 Publicarea

Aplicația rulează în cloud, fără costuri:

| Parte | Serviciu | Detalii |
|---|---|---|
| Interfața | **Vercel** | https://client-phi-ten-97.vercel.app; se republică automat la fiecare `git push` |
| API-ul | **Azure App Service**, plan gratuit F1, Linux, Node 22 | regiunea Spain Central; publicat din VS Code |
| Baza de date | **Azure SQL Database**, oferta gratuită (serverless) | serverul `hotel-ps2a-sql`, regiunea Germany West Central; se oprește singură la atingerea limitei gratuite lunare |

Interfața și API-ul sunt pe adrese diferite, așa că API-ul permite explicit adresa interfeței (CORS, variabila `CLIENT_URL`). Interfața află adresa API-ului din variabila `VITE_API_URL`. Datele de conectare la baza de date stau doar în variabilele de mediu ale App Service-ului, nu în cod. Baza serverless „adoarme” când nu e folosită, de aceea serverul așteaptă până la 60 de secunde la conectare.

### 7.6 Tipărirea

Fiecare raport are un buton „Tipărește”, care deschide fereastra de tipărire a browserului. O regulă CSS (`@media print`) ascunde la tipărire meniul și butoanele, așa că pe hârtie apare doar raportul.

---

## 8. Testare

### 8.1 Cum am testat

Testele au rulat **fără SQL Server**. Scripturile T-SQL și interogările serverului au fost traduse automat în SQLite, cu biblioteca `sqlglot`, și rulate pe o bază SQLite. Serverul Express a rulat neschimbat; doar driverul `mssql` a fost înlocuit în timpul testelor cu unul care face această traducere. Interfața a fost testată într-un browser Chromium real, comandat automat cu Playwright.

Ce **nu** a putut fi testat așa și trebuie verificat o dată pe Azure:
- rularea efectivă a celor trei scripturi SQL pe Azure SQL;
- verificarea „CNP-ul conține doar cifre” (`LIKE '%[^0-9]%'` există doar în SQL Server);
- ordinea alfabetică a numelor cu diacritice (depinde de colaționarea bazei).

Fiecare grup de teste a pornit de la o bază nouă, creată cu `01_schema.sql`, `02_date_test.sql` și `03_rapoarte.sql`.

### 8.2 Rezultate

| Grup | Ce verifică | Teste | Rezultat |
|---|---|---:|---|
| Schema | 15 tabele, aceleași coloane și tipuri ca în proiectare; scriptul rulează de două ori la rând | 2 | trecut |
| Date de test | încărcate cu 3 „zile de azi” diferite; pentru fiecare rezervare: ocupanți, titular, capacitate, tarif, avans, sume plătite, stare potrivită cu datele; fără suprapuneri | 3 × 9 rezervări | trecut |
| Constrângeri | 17 operații greșite, refuzate de baza de date | 17 | trecut |
| Rapoarte SQL | 22 de comparații cu valori calculate de mână | 22 | trecut |
| Server: login, camere, clienți | autentificare, rute protejate, calcule, validări | 35 | trecut |
| Server: rezervări | fluxul complet, scenariile T1–T8 și T17, ordinea greșită a operațiilor, tranzacția | 39 | trecut |
| Server + browser: rapoarte | valori recalculate independent din tabele, pentru 5 date și pentru toate lunile | 17 | trecut |
| Server + browser: aprovizionări | adăugare, actualizarea cheltuielilor, 6 cereri greșite | 14 | trecut |
| Browser: login, camere, clienți | interfața, tipărirea fără meniu | 12 | trecut |
| Browser: rezervare → check-out | fluxul complet din interfață, chitanța, anularea | 15 | trecut |
| Scenarii rămase | T9, T10 prin server | 5 | trecut |

Ca să ne asigurăm că testele chiar prind greșeli, am introdus intenționat două erori în cod, apoi le-am scos:
- reducerea aplicată de la 10 nopți în loc de 11 → testul „10 nopți fără reducere” a eșuat;
- suprapunerea calculată cu `<=` în loc de `<` → testul „o rezervare se poate termina în ziua în care începe alta” a eșuat.

### 8.3 Scenariile din specificație

| # | Scenariu | Rezultat obținut |
|---|---|---|
| T1 | Rezervare de 5 nopți la 200 lei | avans 100 lei, chitanță de avans, stare „rezervata” |
| T2 | Rezervare pe o cameră deja rezervată | refuzată: „Camera este deja rezervată în această perioadă”; camera nu apare ca liberă |
| T3 | Sosire în ziua plecării altui client | acceptată (și invers: plecare în ziua sosirii altuia) |
| T4 | 4 ocupanți într-o cameră triplă | refuzat: „Camera are doar 3 paturi” |
| T5 | 1 ocupant într-o cameră dublă | acceptat, cu tariful de single (150 lei) |
| T6 | 12 nopți la 200 lei | avans 228, check-in, check-out: total 2 280, rest 2 052, două chitanțe |
| T7 | Exact 10 nopți | fără reducere |
| T8 | Anularea unei rezervări | camera redevine liberă; o a doua anulare sau un check-in după anulare sunt refuzate |
| T9 | Camerele ocupate | exact camerele cu rezervare „cazat” |
| T10 | Rezervare la cumpăna lunilor | apare în ambele luni |
| T11 | Clienții la o dată, cameră cu 3 ocupanți | apar toți trei, titularul marcat |
| T12 | Încasări lunare | egale cu suma chitanțelor, pe fiecare lună |
| T13 | Cheltuieli lunare | o aprovizionare de 125 lei crește luna cu exact 125 lei |
| T14 | CNP duplicat | refuzat: „Există deja un client cu acest CNP” |
| T15 | Tipărirea | meniul și butoanele nu apar pe pagina tipărită |
| T16 | Cerere fără autentificare | refuzată (401) pentru toate rutele |
| T17 | Doi recepționeri | fiecare rezervare și chitanță arată operatorul corect |

### 8.4 Probleme găsite prin testare și rezolvate

| Problemă | Rezolvare |
|---|---|
| O dată imposibilă (30 februarie) trecea de validare, pentru că JavaScript o transformă în 2 martie | `esteData` transformă data înapoi în text și o compară cu originalul |
| Un ocupant inexistent producea „eroare pe server” | serverul verifică fiecare ocupant și răspunde cu un mesaj clar; tranzacția se anulează |
| Necesarul de consumabile pentru o zi din trecut ieșea gol | raportul numără orice sejur neanulat, nu doar pe cele în curs |
| Pe pagina Clienți, un mesaj vechi de succes rămânea lângă o eroare nouă | mesajele se șterg la fiecare trimitere |
| Fără fișierul `.env`, serverul pornea și cădea abia la prima cerere | serverul se oprește imediat, cu un mesaj care spune ce lipsește |
| Fără conexiune la Azure, eroarea era greu de înțeles | serverul afișează ce să verificați: datele din `.env` și regula de firewall |

---

## 9. Concluzii și dezvoltări ulterioare

Baza de date acoperă toate cerințele enunțului cu 15 tabele în forma normală Boyce-Codd. Excepțiile sunt asumate: prețul și avansul copiate în rezervare, ca să rămână neschimbate dacă se modifică planul tarifar. Starea camerelor nu este stocată, ci calculată de o vedere, deci nu poate contrazice rezervările. Aplicația oferă toate rapoartele cerute, cu tipărire, și reține pentru fiecare operație recepționerul care a făcut-o.

### 9.1 Limite cunoscute

- **Plecarea mai devreme nu e tratată:** check-out-ul încasează toate nopțile rezervate.
- **Check-in-ul se poate face și înaintea datei de sosire.**
- **Rezervările simultane:** doi recepționeri care rezervă aceeași cameră în aceeași clipă ar putea trece amândoi de verificarea de suprapunere. Ar fi nevoie de o blocare la nivelul tranzacției.

### 9.2 Dezvoltări posibile

- tarife diferite pe sezoane (perioadă de valabilitate în tabela TARIF);
- evidența stocului de consumabile, scăzut zilnic după necesar;
- furnizori ca tabelă separată și alte tipuri de cheltuieli (utilități, salarii);
- facturi, pe lângă chitanțe, și plata cu cardul;
- roluri de utilizator (recepție și administrator) și pagini de administrare pentru camere și tarife;
- rezervări online făcute de clienți.

---

## 10. Bibliografie

1. *Proiectarea bazelor de date* – material de curs, întâlnirea 2, UPT, Automatică și Calculatoare ID, 2025–2026.
2. Microsoft, *Transact-SQL reference*, https://learn.microsoft.com/sql/t-sql/
3. Microsoft, *Azure SQL Database documentation*, https://learn.microsoft.com/azure/azure-sql/database/
4. *Express – documentație*, https://expressjs.com/
5. *node-mssql – Microsoft SQL Server client for Node.js*, https://tediousjs.github.io/node-mssql/
6. *React – documentație*, https://react.dev/
7. *Vite – documentație*, https://vite.dev/

---

## 11. Anexe

### 11.1 Fișierele proiectului

| Fișier | Conținut |
|---|---|
| `sql/01_schema.sql` | crearea tabelelor și a constrângerilor |
| `sql/02_date_test.sql` | datele de test |
| `sql/03_rapoarte.sql` | vederea și interogările de raport |
| `server/`, `client/` | codul aplicației |
| `README.md` | instrucțiunile de instalare și pornire |
| `docs/diagrame/` | diagramele E-R și relațională, ca imagini și ca sursă Graphviz |

### 11.2 Contribuția membrilor echipei

| Membru | Responsabilități |
|---|---|
| Iulian-Constantin Borugă (coordonator) | analiza cerințelor și arhitectura aplicației; serverul API (autentificare, reguli de calcul, tranzacții, rute); infrastructura Azure (server SQL, App Service) și publicarea; integrarea componentelor; documentația |
| Paul Pteancu Vasile | baza de date: modelul E-R, normalizarea, proiectarea fizică, scripturile SQL (tabele, constrângeri, date de test, vederea, interogările de raport), rularea și verificarea lor pe Azure SQL, testele pe baza de date |
| Paula Florina Ciurcea Lupinca | interfața React (paginile, formularele, rapoartele, tipărirea, stilul), publicarea pe Vercel, testarea manuală a aplicației, capturile de ecran |
