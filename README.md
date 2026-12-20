# Hotel – bază de date pentru o unitate hotelieră

Proiect Sincretic 2A, Tema 7 · Automatică și Calculatoare ID, UPT.
Rezervări, încasări și aprovizionări pentru un hotel cu camere și apartamente.

**Tehnologii:** Azure SQL Database · Node.js + Express · React (Vite)

```
React (browser)  ──/api──▶  Express (Node.js)  ──SQL──▶  Azure SQL Database
```

## Structura

```
ps2a/
├── sql/
│   ├── 01_schema.sql          creează cele 15 tabele (șterge tot ce exista!)
│   ├── 02_date_test.sql       datele de test, raportate la ziua de azi
│   └── 03_rapoarte.sql        vederea v_stare_camera și interogările de raport
├── server/
│   ├── index.js               pornește serverul și leagă rutele
│   ├── db.js                  conexiunea la Azure SQL, interogări, tranzacții
│   ├── auth.js                login și verificarea tokenului
│   ├── calcule.js             nopți, reducere 5 %, total, avans 10 %
│   ├── validare.js            verificări comune (date, mesaje de eroare)
│   ├── exemplu-env.txt        modelul pentru fișierul .env
│   └── rute/                  camere, clienti, rezervari, chitante, aprovizionari, rapoarte
├── client/
│   ├── vite.config.js         trimite cererile /api către server
│   └── src/
│       ├── App.jsx            meniul și paginile
│       ├── api.js             cererile către server; formatarea datelor și a sumelor
│       ├── stil.css           stilul, inclusiv regulile pentru tipărire
│       └── pagini/            câte un fișier pentru fiecare pagină
└── docs/
    ├── specificatii.md        planul și specificația inițială
    ├── proiectare.md          modelul E-R, normalizarea, proiectarea fizică
    ├── testare.md             testele și rezultatele lor
    ├── documentatie.md        documentația proiectului
    ├── diagrame/              diagramele E-R (notația Chen) și relațională
    └── capturi/               capturi de ecran ale aplicației
```

## Pornirea

### 1. Baza de date pe Azure

1. În portalul Azure, creați un **Azure SQL Database** (cu un server SQL nou, autentificare SQL: utilizator și parolă).
2. La serverul SQL → **Networking**, adăugați o regulă de firewall pentru adresa IP a calculatorului vostru („Add your client IPv4 address”).
3. Conectați-vă la bază cu **SQL Server Management Studio** sau cu **VS Code** și extensia **SQL Server (mssql)**.
4. Rulați, în ordine, întregul conținut al fiecărui fișier:
   1. `sql/01_schema.sql`
   2. `sql/02_date_test.sql`
   3. `sql/03_rapoarte.sql` (fiecare raport apare într-un tabel separat de rezultate)

Scripturile folosesc `GO`, pe care îl înțeleg SSMS și VS Code. Editorul de interogări din portalul Azure afișează doar rezultatul ultimei interogări, așa că nu este potrivit pentru `03_rapoarte.sql`.

> **Înainte de demo, rulați din nou toate cele trei scripturi** (01, apoi 02, apoi 03). Datele de test sunt calculate față de ziua în care rulați scriptul, așa că după rulare vor exista camere ocupate „azi” și rezervări viitoare. Atenție: `01_schema.sql` șterge toate datele.

### 2. Serverul

Este nevoie de Node.js 20 sau mai nou.

```
cd server
npm install
```

Copiați `exemplu-env.txt` în același folder, cu numele `.env`, și completați datele de conectare la Azure și un `JWT_SECRET` (orice text lung). Apoi:

```
npm start
```

Trebuie să apară `Serverul rulează pe http://localhost:3001`. Dacă apare „Nu mă pot conecta la Azure SQL”, verificați datele din `.env` și regula de firewall. Adresa IP se schimbă când schimbați rețeaua, de exemplu în sala de prezentare.

### 3. Interfața

Într-un al doilea terminal:

```
cd client
npm install
npm run dev
```

Deschideți **http://localhost:5173**.

### Utilizatori de test

| Utilizator | Parolă | Nume |
|---|---|---|
| ana | parola123 | Ana Mureșan |
| mihai | parola123 | Mihai Vlad |
| ioana | parola123 | Ioana Tănase |

## Publicarea (opțional)

La fel ca la SmartLink, cele două părți se publică separat:

| Parte | Unde | Setări |
|---|---|---|
| API-ul (`server/`) | **Azure App Service**, Node 20, Linux, plan Free F1 | variabilele din `.env` (`DB_SERVER`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`) plus `CLIENT_URL` = adresa de pe Vercel |
| Interfața (`client/`) | **Vercel**, cu Root Directory `client` | `VITE_API_URL` = adresa API-ului, ex. `https://hotel-ps2a-api.azurewebsites.net` |

Pentru că API-ul rulează în Azure, bifa „Allow Azure services and resources to access this server” de pe serverul SQL îi permite accesul. Nu este nevoie de o regulă de firewall deschisă pentru tot internetul.

`client/vercel.json` trimite orice adresă (ex. `/camere`) către `index.html`, ca reîncărcarea unei pagini să nu dea eroarea 404.

## Un scenariu pentru demo

1. **Camere:** se văd camerele ocupate azi și următoarea rezervare a fiecărei camere. Bifați „Doar camerele ocupate”, apoi „Tipărește”.
2. **Clic pe o cameră:** lista de inventar și necesarul zilnic de consumabile, de tipărit.
3. **Rezervare nouă:** de azi pentru 12 nopți, 2 ocupanți → reducerea de 5 % apare în tabel. Alegeți camera, titularul și al doilea ocupant, apoi salvați. Tipăriți chitanța de avans.
4. **Rezervări:** check-in, apoi check-out. Apar totalul, avansul deja plătit și restul, cu chitanța pentru rest. Ieșiți și intrați cu alt utilizator: coloana „Operator” arată cine a făcut fiecare operație.
5. **Rapoarte:** clienții la o dată, încasările și cheltuielile pe luni, necesarul de consumabile pe hotel.
6. **Aprovizionări:** o cumpărare nouă, apoi Rapoarte → cheltuielile lunii au crescut.
