# Starea proiectului – Hotel (Tema 7, Proiect Sincretic 2A)

*Actualizat: 20 decembrie 2026*

## Pe scurt

Proiectul este **complet funcțional și publicat**. Baza de date, serverul (API-ul) și interfața rulează în cloud. Toate cerințele minime din enunț au o pagină în aplicație, cu tipărire. Mai rămân testarea manuală pe varianta publicată (`teste_manuale.md`), completarea documentației cu datele echipei și pregătirea prezentării.

| | |
|---|---|
| **Aplicația** | https://client-phi-ten-97.vercel.app |
| **API-ul** | https://hotel-ps2a-api-g0bthrh0c7fmaehs.spaincentral-01.azurewebsites.net |
| **Utilizatori** | `ana`, `mihai`, `ioana`, toți cu parola `parola123` |
| **Repository** | `ps2a` (GitHub), branch `main` |

---

## 1. Arhitectura publicată

```
Browser
   │
   ▼
Vercel: interfața React                       client-phi-ten-97.vercel.app
   │  cereri /api, cu token de login
   ▼
Azure App Service: API-ul Express              hotel-ps2a-api (Spain Central, Free F1)
   │  SQL, conexiune criptată
   ▼
Azure SQL Database: baza „hotel”              hotel-ps2a-sql (Germany West Central, ofertă gratuită)
```

### Resursele Azure (abonament Azure for Students, resource group `rg-ps2a`)

| Resursă | Tip | Regiune | Cost |
|---|---|---|---|
| `hotel-ps2a-sql` | SQL server (logical server) | Germany West Central | 0 |
| `hotel` | SQL database, General Purpose Serverless, ofertă gratuită | Germany West Central | 0; se oprește singură la atingerea limitei gratuite lunare |
| `hotel-ps2a-api` | App Service, Node 22 LTS, Linux | Spain Central | 0 (plan Free F1) |
| plan-ul aplicației | App Service plan F1 | Spain Central | 0 |

De ce sunt regiuni diferite: abonamentul permite o singură instanță F1 pe regiune, iar cea din Germany West Central este folosită de `smartlink-api`.

### Unde stă configurarea

Numele variabilelor sunt mai jos; valorile secrete nu se scriu în niciun fișier din repository.

| Loc | Variabile |
|---|---|
| `server/.env` (local, ignorat de git) | `DB_SERVER`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `CLIENT_URL=http://localhost:5173`, `PORT` |
| App Service → Environment variables | aceleași, fără `PORT`, cu `CLIENT_URL=https://client-phi-ten-97.vercel.app` și `SCM_DO_BUILD_DURING_DEPLOYMENT=true` |
| Vercel → Environment Variables | `VITE_API_URL` = adresa API-ului |

### Firewall-ul serverului SQL

- **Allow Azure services and resources to access this server:** bifat. Prin el intră API-ul de pe App Service.
- **Regula `ClientIPAddress_…`:** pentru calculatorul de pe care vă conectați din VS Code. Trebuie adăugată din nou când se schimbă rețeaua.
- **Regula `all`:** echipa a ales să păstreze configurația actuală. Ce e expus prin ea este conținutul bazei de date, care se poate reface oricând rulând din nou cele trei scripturi.

### Cum se publică o modificare

| Parte | Cum |
|---|---|
| Interfața | automat, la fiecare `git push` pe `main` (Vercel) |
| API-ul | manual, din VS Code: click dreapta pe `server` → **Deploy to Web App** → `hotel-ps2a-api` |
| Baza de date | rularea scripturilor din `sql/` în VS Code, pe conexiunea `ps2a` |

---

## 2. Ce este gata

| Pas din plan | Stare | Unde |
|---|---|---|
| Analiza cerințelor și diagrama E-R (notația Chen) | ✅ | `docs/proiectare.md`, `docs/diagrame/` |
| Modelul relațional, normalizarea (1NF → BCNF), proiectarea fizică | ✅ | `docs/proiectare.md` |
| Scripturile SQL: 15 tabele, date de test, vedere, rapoarte | ✅ rulate pe Azure | `sql/01`, `02`, `03` |
| Serverul: login, rezervări, chitanțe, rapoarte, aprovizionări | ✅ publicat pe App Service | `server/` |
| Interfața: 9 pagini, tipărire | ✅ publicată pe Vercel | `client/` |
| Testare automată (peste 200 de verificări) | ✅ | `docs/testare.md` |
| Documentația | ✅ ciornă completă | `docs/documentatie.md` |
| README cu instrucțiuni | ✅ | `README.md` |

### Verificat direct pe Azure

- cele trei scripturi rulează fără erori;
- numărul de linii din fiecare tabelă este cel așteptat;
- diacriticele se păstrează (Șerban, Târgu Mureș);
- un CNP cu litere este refuzat de baza de date (`CHECK constraint`, Msg 547);
- toate rapoartele din `03_rapoarte.sql` dau rezultatele calculate dinainte;
- aplicația merge local (localhost → Azure SQL) și publicată (Vercel → App Service → Azure SQL).

### Cerințele minime din enunț

| Cerință | Unde în aplicație |
|---|---|
| camerele ocupate, în orice moment | **Camere** → „Doar camerele ocupate” → Tipărește |
| situația rezervărilor pe o lună | **Rezervări** → alegeți luna → Tipărește |
| clienții la o dată, cu toate informațiile | **Rapoarte** → Clienți la o dată |
| încasările și cheltuielile lunare | **Rapoarte** → Încasări și cheltuieli lunare |
| tipărirea inventarului unei camere | **Camere** → clic pe cameră → Tipărește |
| necesarul zilnic de consumabile | pagina camerei; **Rapoarte** → Necesar zilnic (pe hotel) |
| avans 10 %, reducere 5 % peste 10 zile, chitanțe | **Rezervare nouă**, **Rezervări** (check-out), **Chitanțe** |
| interfața | 9 pagini, login obligatoriu |

---

## 3. Ce mai rămâne de făcut

| # | Ce | Cine | Stare |
|---|---|---|---|
| 1 | Testele esențiale din `teste_manuale.md`, pe varianta publicată | | ☐ |
| 2 | Numele echipei și tabelul de contribuții în `docs/documentatie.md` (prima pagină și anexa 11.2) | | ☐ |
| 3 | O secțiune despre publicare (Vercel, App Service, regiuni) în `docs/documentatie.md`, cap. 7. Informațiile sunt în acest fișier | | ☐ |
| 4 | Documentația exportată în formatul cerut (Word sau PDF) | | ☐ |
| 5 | Prezentarea: slide-uri, dacă se cer, și scenariul de demo din `README.md` | | ☐ |
| 6 | Împărțirea explicațiilor: fiecare membru poate explica baza de date, serverul și interfața, nu doar partea lui | | ☐ |
| 7 | Repetiția demo-ului cap-coadă, pe varianta publicată | | ☐ |

### Opțional

- **Ordinea alfabetică:** colaționarea bazei pune „Ș” înaintea tuturor literelor (Șerban apare primul în lista de clienți, Șampon primul printre consumabile). Se poate corecta, dar e doar o chestiune de aspect.
- **Publicarea automată a API-ului din GitHub** (Deployment Center), ca la SmartLink.
- **O adresă Vercel mai ușor de citit** (Settings → Domains). Dacă se schimbă, trebuie actualizat și `CLIENT_URL` pe App Service.
- **Capturile de ecran din documentație**, refăcute pe varianta publicată.
- **Fișierele `.gitkeep`** din foldere, care nu mai sunt necesare, pot fi șterse.

---

## 4. Înainte de prezentare

1. **Rulați din nou `01`, `02`, `03` pe Azure**, din VS Code, în ziua demo-ului. Datele de test sunt calculate față de ziua rulării, așa că după rulare există camere ocupate „azi”. Atenție: `01` șterge toate datele.
2. **Treziți sistemul cu 5–10 minute înainte:** deschideți aplicația și intrați cu un utilizator. Baza de date și App Service-ul gratuit „adorm” după o perioadă de nefolosire, iar prima încărcare poate dura până la un minut.
3. **Rețeaua din sală:** aplicația publicată merge de oriunde. Doar pentru VS Code (rularea scripturilor) trebuie adăugat IP-ul nou la firewall, dacă nu vă bazați pe regula `all`.
4. **Pregătiți un plan de rezervă:** proiectul pornit local pe laptop (`npm start` în `server`, `npm run dev` în `client`), pentru cazul în care Vercel sau App Service nu răspund.

---

## 5. Limite cunoscute

Sunt păstrate intenționat, ca proiectul să rămână simplu. Merită pomenite la prezentare dacă vă întreabă.

| Limită | Explicație |
|---|---|
| Plecarea mai devreme | check-out-ul încasează toate nopțile rezervate |
| Check-in înaintea datei de sosire | butonul apare pe orice rezervare în starea „rezervată” |
| Rezervări simultane | doi recepționeri care rezervă aceeași cameră în aceeași clipă ar putea trece amândoi de verificare |
| Avansul la anulare | nu se returnează |
| Pornirea „la rece” | prima cerere după o pauză durează până la un minut |
| Roluri | toți utilizatorii au aceleași drepturi; camerele, tarifele și utilizatorii se introduc prin scripturi |

---

## 6. Versiuni și biblioteci

| Parte | Biblioteci |
|---|---|
| Server (Node 22) | `express` 5, `mssql` 12, `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors` |
| Interfață | `react` 19, `react-dom`, `react-router-dom` 7; `vite` 6 pentru dezvoltare și build |
| Bază de date | Azure SQL Database (T-SQL); scripturile folosesc `GO`, deci se rulează din VS Code sau SSMS, nu din editorul din portalul Azure |
