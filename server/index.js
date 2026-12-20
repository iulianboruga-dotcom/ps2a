// Punctul de pornire al serverului: `npm start` în folderul server.
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { router: autentificare, verificaToken } = require('./auth');

const app = express();
app.use(express.json());   // corpul cererilor vine ca JSON

// Interfața publicată pe Vercel are altă adresă decât serverul de pe Azure.
// Browserul acceptă răspunsurile doar dacă serverul permite explicit acea adresă (CORS).
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));

// Login-ul este singura rută care nu cere token.
app.use('/api', autentificare);

// Toate rutele de mai jos cer un token valid.
app.use('/api', verificaToken);
app.use('/api/camere', require('./rute/camere'));
app.use('/api/clienti', require('./rute/clienti'));
app.use('/api/rezervari', require('./rute/rezervari'));
app.use('/api/chitante', require('./rute/chitante'));
app.use('/api/aprovizionari', require('./rute/aprovizionari'));
app.use('/api/rapoarte', require('./rute/rapoarte'));

// Orice eroare ajunge aici. Erorile de validare (status 400) au un mesaj pentru utilizator;
// celelalte sunt neprevăzute: le afișăm în consolă și răspundem cu 500.
app.use((eroare, req, res, next) => {
  if (eroare.status === 400) {
    return res.status(400).json({ eroare: eroare.message });
  }
  console.error(eroare);
  res.status(500).json({ eroare: 'Eroare pe server: ' + eroare.message });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Serverul rulează pe http://localhost:${PORT}`));
