// Funcții folosite de toate paginile.

// Adresa serverului. Local rămâne goală: Vite trimite /api la localhost:3001 (vezi vite.config.js).
// Pe Vercel se setează VITE_API_URL = adresa API-ului de pe Azure.
const SERVER = import.meta.env.VITE_API_URL || '';

// Trimite o cerere la server și întoarce răspunsul (JSON). Adaugă automat tokenul de login.
// Dacă serverul răspunde cu o eroare, aruncă o excepție cu mesajul primit.
export async function api(cale, metoda = 'GET', date) {
  const raspuns = await fetch(SERVER + '/api' + cale, {
    method: metoda,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + localStorage.getItem('token'),
    },
    body: date ? JSON.stringify(date) : undefined,
  });
  const rezultat = await raspuns.json();

  // tokenul lipsește sau a expirat: ștergem sesiunea și revenim la login
  if (raspuns.status === 401 && cale !== '/login') {
    localStorage.clear();
    window.location.reload();
  }
  if (!raspuns.ok) {
    throw new Error(rezultat.eroare);
  }
  return rezultat;
}

// 2027-01-15 → 15.01.2027 (merge și cu date primite ca 2027-01-15T00:00:00.000Z)
export function zi(data) {
  return data ? String(data).slice(0, 10).split('-').reverse().join('.') : '';
}

// 342.5 → "342.50 lei"
export function lei(suma) {
  return Number(suma).toFixed(2) + ' lei';
}

// Data de azi ca text 2027-01-15, după ora calculatorului (nu după ora UTC).
export function azi() {
  const acum = new Date();
  const local = new Date(acum.getTime() - acum.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}
