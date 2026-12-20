# Teste manuale – Hotel (Tema 7)

Teste de făcut de mână, pe aplicația publicată (**https://client-phi-ten-97.vercel.app**) sau local. Rezultatele testelor automate sunt în `testare.md`.

## Înainte de a începe

1. Rulați pe Azure, în VS Code, `sql/01_schema.sql`, apoi `02_date_test.sql`, apoi `03_rapoarte.sql`. Datele de test sunt calculate față de ziua de azi, iar valorile așteptate de mai jos pornesc de la această stare.
2. Deschideți aplicația și așteptați să se încarce. Prima încărcare poate dura până la un minut.
3. Testele esențiale se fac **în ordine**: unele folosesc rezervarea creată de un test anterior.

„Azi” înseamnă data la care faceți testele. Bifați fiecare test reușit și notați la „Observații” orice abatere.

---

# Partea I – Teste esențiale

Acoperă cerințele minime din enunț și fluxul principal. Toate trebuie să treacă înainte de prezentare.

### E1. Login

| Pas | Rezultat așteptat |
|---|---|
| Utilizator `ana`, parola `gresit` → Intră | mesajul „Utilizator sau parolă greșită” |
| Utilizator `ana`, parola `parola123` → Intră | se deschide pagina Camere; sus, în dreapta, scrie „Ana Mureșan” |

- [ ] trecut · Observații:

### E2. Camerele ocupate (cerință minimă)

| Pas | Rezultat așteptat |
|---|---|
| Pagina **Camere** | 10 camere; **102** și **202** apar „Ocupată”, cu datele de ocupare și eliberare |
| Camera 102, coloana „Următoarea rezervare” | data la care pleacă oaspetele actual: camera e rezervată din nou chiar din ziua aceea |
| Bifați „Doar camerele ocupate” | titlul devine „Camere ocupate”; rămân doar 102 și 202 |
| Tipărește | în previzualizarea de tipărire nu apar meniul și butoanele, doar tabelul |

- [ ] trecut · Observații:

### E3. Inventarul și consumabilele unei camere (cerință minimă)

| Pas | Rezultat așteptat |
|---|---|
| Camere → clic pe **101** | Dublă, 2 paturi, dotări „Aer condiționat, TV” |
| Lista de inventar | Dulap 1, Noptieră 2, Oglindă 1, Pat 2, Scaun 2 |
| Necesarul zilnic de consumabile | 6 rânduri (săpun, hârtie igienică, șampon, gel de duș, pahare, saci) |
| Tipărește | doar titlul, cele două tabele și textul; fără meniu și butoane |

- [ ] trecut · Observații:

### E4. Client nou

| Pas | Rezultat așteptat |
|---|---|
| **Clienți** → completați: Nume `Test`, Prenume `Ștefan`, CNP `1990101123456`, serie `tm`, număr `111222`, data nașterii 01.01.1999, adresa `Timișoara, Str. Test 1` → Adaugă | mesajul „Clientul Test Ștefan a fost adăugat”; clientul apare în listă, cu seria **TM** (majuscule) și diacriticele corecte |
| Adăugați același client încă o dată | mesajul „Există deja un client cu acest CNP” |
| Căutați `1990101` | apare doar clientul nou |

- [ ] trecut · Observații:

### E5. Rezervare nouă de 12 nopți, cu reducere

| Pas | Rezultat așteptat |
|---|---|
| **Rezervare nouă** → Sosire azi, Plecare azi + 12 zile, 2 ocupanți → Caută camere libere | lista **nu** conține 102 și 202 (ocupate); conține 101 |
| Rândul camerei **101** | preț 200.00 lei · 12 nopți · reducere **120.00** · total **2280.00** · avans **228.00** |
| Alege → Titular: `Test Ștefan` (clientul de la E4), Ocupant 2: oricine altcineva → Salvează | „Rezervarea nr. … a fost salvată”, avans încasat **228.00 lei** |
| Tipărește chitanța de avans | chitanța arată numele titularului, **228.00 lei**, camera 101, perioada și casierul „Ana Mureșan” |

Notați numărul rezervării: ________

- [ ] trecut · Observații:

### E6. Check-in și check-out

| Pas | Rezultat așteptat |
|---|---|
| **Rezervări** (luna curentă) → rândul rezervării de la E5 | stare „Rezervată”, butoanele Check-in și Anulează |
| Clic pe numărul rezervării | detalii: ocupanții, cu titularul marcat; o chitanță de avans |
| Check-in | „Check-in făcut…”; starea devine „Cazat”; pe pagina Camere, 101 apare ocupată |
| Check-out | „Check-out făcut…”: 12 nopți, 2400.00 − 120.00 = 2280.00; plătit deja 228.00; **rest 2052.00 lei** |
| Tipărește chitanța | chitanța pentru restul de plată, **2052.00 lei** |
| Rândul rezervării | stare „Finalizată”, fără butoane |

- [ ] trecut · Observații:

### E7. O cameră deja rezervată nu poate fi rezervată din nou

| Pas | Rezultat așteptat |
|---|---|
| Rezervare nouă → Sosire azi, Plecare azi + 2, 1 ocupant → Caută | **102** și **202** nu apar în listă (sunt ocupate în această perioadă) |

- [ ] trecut · Observații:

### E8. Exact 10 nopți: fără reducere

| Pas | Rezultat așteptat |
|---|---|
| Rezervare nouă → Sosire azi + 20, Plecare azi + 30, 2 ocupanți → Caută | rândul camerei **104**: 10 nopți · reducere „–” · total **2000.00** · avans **200.00** |

Nu e nevoie să salvați rezervarea.

- [ ] trecut · Observații:

### E9. Anularea unei rezervări

| Pas | Rezultat așteptat |
|---|---|
| Rezervări → o rezervare „Rezervată” din datele de test (ex. camera 204) → Anulează → OK | mesajul „Rezervarea nr. … a fost anulată”; rezervarea dispare din lista lunii |
| Rezervare nouă pe perioada aceea, pentru același număr de persoane | camera anulată apare din nou ca liberă |

- [ ] trecut · Observații:

### E10. Situația rezervărilor pe o lună (cerință minimă)

| Pas | Rezultat așteptat |
|---|---|
| Rezervări → luna curentă | rezervările care au cel puțin o noapte în lună, fără cele anulate; coloanele Operator și Avans completate |
| Schimbați luna cu una în urmă | se afișează rezervările lunii trecute |
| Tipărește | doar titlul și tabelul, fără butoanele Check-in/Check-out |

- [ ] trecut · Observații:

### E11. Clienții din hotel la o dată (cerință minimă)

| Pas | Rezultat așteptat |
|---|---|
| **Rapoarte** → Clienți la o dată (data de azi) | toți oaspeții cazați azi, cu CNP, buletin, data nașterii, adresă și telefon. Din datele de test: Neagu Ana (102) și cei trei Șerban (202), titularii marcați cu „da” |
| Schimbați data cu una de acum 3 săptămâni | apar oaspeții sejururilor deja încheiate din acea perioadă |
| Tipărește | doar raportul |

- [ ] trecut · Observații:

### E12. Încasările și cheltuielile lunare (cerință minimă)

| Pas | Rezultat așteptat |
|---|---|
| Rapoarte → Încasări și cheltuieli lunare | un rând pe lună: număr de chitanțe, încasări, cheltuieli, diferență |
| Comparați luna curentă cu pagina **Chitanțe** | totalul încasărilor din lună = suma chitanțelor din acea lună |
| După E5 și E6 | încasările lunii curente au crescut cu 228 + 2052 = **2280 lei** față de starea inițială |

- [ ] trecut · Observații:

### E13. Necesarul zilnic de consumabile pe hotel (cerință minimă)

| Pas | Rezultat așteptat |
|---|---|
| Rapoarte → Necesar zilnic de consumabile (data de azi) | consumabilele adunate pe toate camerele ocupate azi. Doar din datele de test (102 dublă + 202 triplă): Săpun 5, Hârtie igienică 3, Șampon 5, Gel de duș 5, Pahar 5, Sac menajer 2. Se adaugă și rezervările făcute la testele anterioare care cuprind ziua de azi (ex. camera 101 de la E5; raportul numără orice sejur neanulat, chiar dacă s-a făcut check-out) |

- [ ] trecut · Observații:

### E14. Aprovizionări și cheltuieli

| Pas | Rezultat așteptat |
|---|---|
| **Aprovizionări** → Înregistrează cu formularul gol | mesajul „Alegeți consumabilul” |
| Data azi, Consumabil `Șampon`, Cantitate `80`, Preț `2.10`, Furnizor `Test` → Înregistrează | apare primul în listă: valoare **168.00 lei**, operatorul conectat |
| Rapoarte → Încasări și cheltuieli | cheltuielile lunii curente au crescut cu **168 lei** |

- [ ] trecut · Observații:

### E15. Operatorul fiecărei operații

| Pas | Rezultat așteptat |
|---|---|
| Ieșire → intrați cu `mihai` / `parola123` → faceți o rezervare nouă | în lista Rezervări, operatorul ei este „Mihai Vlad”; chitanța de avans are casierul „Mihai Vlad” |
| Rezervarea de la E5 | are în continuare operatorul „Ana Mureșan” |

- [ ] trecut · Observații:

### E16. Protecția prin login

| Pas | Rezultat așteptat |
|---|---|
| Deschideți direct adresa API-ului + `/api/camere` | `{"eroare":"Trebuie să vă autentificați"}`, fără date |
| În aplicație → Ieșire | se revine la login; paginile nu mai sunt accesibile |

- [ ] trecut · Observații:

---

# Partea II – Teste facultative

Verifică reguli de validare și cazuri limită. Sunt utile dacă vă întreabă cineva „ce se întâmplă dacă…” la prezentare.

### F1. Regim single

Rezervare nouă, 1 ocupant, o cameră dublă → prețul este **150 lei/noapte** (tariful de single), nu 200.

- [ ] trecut · Observații:

### F2. Capacitatea camerei

Rezervare nouă cu 4 ocupanți → apar doar apartamentele cu 2 camere (204, 302), dacă sunt libere în perioada aleasă. Camerele duble, triple și apartamentele cu o cameră nu apar.

- [ ] trecut · Observații:

### F3. Sosirea în ziua plecării altui oaspete

Uitați-vă pe pagina Camere la data eliberării camerei 202. Căutați camere libere cu sosirea exact în acea zi → **202 apare** ca liberă.

- [ ] trecut · Observații:

### F4. Rezervarea care trece dintr-o lună în alta

Datele de test conțin o rezervare la camera 301, la sfârșitul lunii viitoare. În **Rezervări**, ea apare și în luna viitoare, și în luna de după.

- [ ] trecut · Observații:

### F5. Validările clientului

| Încercare | Rezultat așteptat |
|---|---|
| CNP cu 12 cifre | „CNP-ul trebuie să aibă exact 13 cifre” |
| CNP cu litere | același mesaj |
| Seria buletinului `T1` | „Seria buletinului are 2 litere, iar numărul are 6 cifre” |
| Fără adresă | „Numele, prenumele și adresa sunt obligatorii” |

- [ ] trecut · Observații:

### F6. Validările rezervării

| Încercare | Rezultat așteptat |
|---|---|
| Plecare în aceeași zi cu sosirea → Caută | „Data plecării trebuie să fie după data sosirii” |
| Aceeași persoană aleasă la doi ocupanți → Salvează | „O persoană apare de două ori printre ocupanți” |
| Un ocupant lăsat necompletat → Salvează | „Alegeți toți ocupanții” |

- [ ] trecut · Observații:

### F7. Validările aprovizionării

Cantitate `0` sau preț negativ → mesajul „Cantitatea și prețul trebuie să fie mai mari decât 0”.

- [ ] trecut · Observații:

### F8. Butoanele urmează starea rezervării

Pe o rezervare „Cazat” apare doar Check-out; pe una „Finalizată”, niciun buton; pe una „Rezervată”, Check-in și Anulează.

- [ ] trecut · Observații:

### F9. Reîncărcarea paginii

Pe pagina Rezervări (sau Rapoarte, sau o chitanță), apăsați F5 → pagina se reîncarcă normal, fără eroarea 404.

- [ ] trecut · Observații:

### F10. Lista de chitanțe

Pagina **Chitanțe**: cea mai nouă primele; fiecare cu tipul (Avans / Rest de plată), suma și casierul; „Tipărește” deschide chitanța.

- [ ] trecut · Observații:

### F11. Căutarea cu diacritice

Clienți → căutați `Șerban` → apar 3 clienți.

- [ ] trecut · Observații:

### F12. Pornirea „la rece”

Nu folosiți aplicația cel puțin o oră, apoi deschideți-o și intrați → prima încărcare durează mai mult (până la un minut), dar reușește. Dacă apare o eroare, reîncărcați o dată.

- [ ] trecut · Observații:

### F13. Rapoartele direct în SQL

Rulați `sql/03_rapoarte.sql` în VS Code → fiecare raport apare într-un tabel separat de rezultate, cu aceleași date ca în aplicație.

- [ ] trecut · Observații:

### F14. Constrângerile din baza de date

În VS Code, rulați un INSERT în `client` cu CNP-ul `12345678901AB` → eroarea „CHECK constraint” (Msg 547). Regula funcționează și fără aplicație.

- [ ] trecut · Observații:

---

## Rezumat

| Teste | Trecute | Observații |
|---|---|---|
| Esențiale (E1–E16) | __ / 16 | |
| Facultative (F1–F14) | __ / 14 | |

Testat de: ____________ · Data: ____________ · Varianta: ☐ publicată ☐ locală
