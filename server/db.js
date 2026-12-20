// Conexiunea la baza de date Azure SQL.
// Datele de conectare vin din fișierul .env (vezi exemplu-env.txt).
const sql = require('mssql');

if (!process.env.DB_SERVER) {
  console.error('Lipsesc datele de conectare. Copiați exemplu-env.txt ca .env și completați-l.');
  process.exit(1);
}

const config = {
  server: process.env.DB_SERVER,      // ex. hotel-ps2a.database.windows.net
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: { encrypt: true },         // Azure acceptă doar conexiuni criptate
  // Baza serverless gratuită „adoarme” când nu e folosită și pornește în până la un minut.
  // Așteptăm 60 de secunde la conectare (implicit ar fi doar 15).
  connectionTimeout: 60000,
};

// Conexiunea se deschide o singură dată, la pornirea serverului.
const conexiune = sql.connect(config);
conexiune.catch((eroare) => {
  console.error('Nu mă pot conecta la Azure SQL:', eroare.message);
  console.error('Verificați datele din .env și regula de firewall pentru adresa IP a acestui calculator.');
  process.exit(1);
});

// Rulează o interogare și întoarce liniile rezultate.
// Parametrii se dau ca obiect: { id: 5 } devine @id în textul SQL.
// Nu lipim niciodată valori direct în SQL (ar permite SQL injection).
async function query(text, parametri = {}, tranzactie = null) {
  const request = tranzactie ? new sql.Request(tranzactie) : (await conexiune).request();
  for (const nume in parametri) {
    request.input(nume, parametri[nume]);
  }
  const rezultat = await request.query(text);
  return rezultat.recordset;
}

// Rulează mai multe interogări într-o tranzacție: ori reușesc toate, ori niciuna.
// Exemplu: tranzactie(async (q) => { await q('INSERT ...'); await q('INSERT ...'); })
async function tranzactie(functie) {
  const tx = new sql.Transaction(await conexiune);
  await tx.begin();
  try {
    const rezultat = await functie((text, parametri) => query(text, parametri, tx));
    await tx.commit();
    return rezultat;
  } catch (eroare) {
    await tx.rollback();
    throw eroare;
  }
}

module.exports = { query, tranzactie };
