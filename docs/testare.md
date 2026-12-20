# Testare

## Cum am testat

Testele au rulat **fără SQL Server**. Scripturile T-SQL și interogările serverului au fost traduse automat în SQLite, cu biblioteca `sqlglot`, și rulate pe o bază SQLite. Serverul Express a rulat neschimbat; doar driverul `mssql` a fost înlocuit în timpul testelor cu unul care face această traducere. Interfața a fost testată într-un browser Chromium real, comandat automat cu Playwright.

Ce **nu** a putut fi testat așa și trebuie verificat o dată pe Azure:
- rularea efectivă a celor trei scripturi SQL pe Azure SQL;
- verificarea „CNP-ul conține doar cifre” (`LIKE '%[^0-9]%'` există doar în SQL Server);
- ordinea alfabetică a numelor cu diacritice (depinde de colaționarea bazei).

Fiecare grup de teste a pornit de la o bază nouă, creată cu `01_schema.sql`, `02_date_test.sql` și `03_rapoarte.sql`.

## Rezultate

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

## Scenariile din specificație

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

## Probleme găsite prin testare și rezolvate

| Problemă | Rezolvare |
|---|---|
| O dată imposibilă (30 februarie) trecea de validare, pentru că JavaScript o transformă în 2 martie | `esteData` transformă data înapoi în text și o compară cu originalul |
| Un ocupant inexistent producea „eroare pe server” | serverul verifică fiecare ocupant și răspunde cu un mesaj clar; tranzacția se anulează |
| Necesarul de consumabile pentru o zi din trecut ieșea gol | raportul numără orice sejur neanulat, nu doar pe cele în curs |
| Pe pagina Clienți, un mesaj vechi de succes rămânea lângă o eroare nouă | mesajele se șterg la fiecare trimitere |
| Fără fișierul `.env`, serverul pornea și cădea abia la prima cerere | serverul se oprește imediat, cu un mesaj care spune ce lipsește |
| Fără conexiune la Azure, eroarea era greu de înțeles | serverul afișează ce să verificați: datele din `.env` și regula de firewall |
