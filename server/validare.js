// Funcții mici folosite de toate rutele pentru verificarea datelor primite.

// O eroare cu status 400 („cerere greșită”). Când o rută face `throw eroareValidare('...')`,
// handler-ul de erori din index.js trimite mesajul înapoi la interfață.
function eroareValidare(mesaj) {
  const eroare = new Error(mesaj);
  eroare.status = 400;
  return eroare;
}

// Verifică dacă un text este o dată reală de forma 2027-01-15 (formatul dat de <input type="date">).
// Data se transformă înapoi în text: 2027-02-30 ar deveni 2027-03-02, deci nu e o dată reală.
function esteData(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text || '')) {
    return false;
  }
  const data = new Date(text);
  return !isNaN(data) && data.toISOString().slice(0, 10) === text;
}

module.exports = { eroareValidare, esteData };
