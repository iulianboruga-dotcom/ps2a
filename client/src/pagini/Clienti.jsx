// Clienții: căutare și adăugare, cu datele din buletin.
import { useEffect, useState } from 'react';
import { api, zi } from '../api';

const CLIENT_GOL = { nume: '', prenume: '', cnp: '', serie_ci: '', numar_ci: '', data_nasterii: '', adresa: '', telefon: '' };

export default function Clienti() {
  const [clienti, setClienti] = useState([]);
  const [cautare, setCautare] = useState('');
  const [client, setClient] = useState(CLIENT_GOL);   // datele din formular
  const [mesaj, setMesaj] = useState('');
  const [eroare, setEroare] = useState('');

  function incarca() {
    api('/clienti?cautare=' + encodeURIComponent(cautare)).then(setClienti).catch((e) => setEroare(e.message));
  }

  // se reîncarcă lista de fiecare dată când se schimbă textul căutat
  useEffect(incarca, [cautare]);

  // schimbă un singur câmp din formular
  function schimba(camp, valoare) {
    setClient({ ...client, [camp]: valoare });
  }

  async function adauga(e) {
    e.preventDefault();
    setEroare('');
    setMesaj('');
    try {
      await api('/clienti', 'POST', client);
      setMesaj(`Clientul ${client.nume} ${client.prenume} a fost adăugat.`);
      setClient(CLIENT_GOL);
      incarca();
    } catch (err) {
      setEroare(err.message);
    }
  }

  return (
    <>
      <h1>Clienți</h1>
      <input className="cautare" placeholder="Caută după nume sau CNP" value={cautare}
             onChange={(e) => setCautare(e.target.value)} />
      <table>
        <thead>
          <tr><th>Nume</th><th>Prenume</th><th>CNP</th><th>Buletin</th><th>Data nașterii</th><th>Adresa</th><th>Telefon</th></tr>
        </thead>
        <tbody>
          {clienti.map((c) => (
            <tr key={c.id}>
              <td>{c.nume}</td><td>{c.prenume}</td><td>{c.cnp}</td><td>{c.serie_ci} {c.numar_ci}</td>
              <td>{zi(c.data_nasterii)}</td><td>{c.adresa}</td><td>{c.telefon}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Client nou</h2>
      <form className="formular" onSubmit={adauga}>
        <label>Nume <input value={client.nume} onChange={(e) => schimba('nume', e.target.value)} /></label>
        <label>Prenume <input value={client.prenume} onChange={(e) => schimba('prenume', e.target.value)} /></label>
        <label>CNP <input value={client.cnp} maxLength={13} onChange={(e) => schimba('cnp', e.target.value)} /></label>
        <label>Seria buletinului <input value={client.serie_ci} maxLength={2} onChange={(e) => schimba('serie_ci', e.target.value)} /></label>
        <label>Numărul buletinului <input value={client.numar_ci} maxLength={6} onChange={(e) => schimba('numar_ci', e.target.value)} /></label>
        <label>Data nașterii <input type="date" value={client.data_nasterii} onChange={(e) => schimba('data_nasterii', e.target.value)} /></label>
        <label className="lat">Adresa <input value={client.adresa} onChange={(e) => schimba('adresa', e.target.value)} /></label>
        <label>Telefon <input value={client.telefon} onChange={(e) => schimba('telefon', e.target.value)} /></label>
        <button type="submit">Adaugă clientul</button>
      </form>
      {eroare && <p className="eroare">{eroare}</p>}
      {mesaj && <p className="succes">{mesaj}</p>}
    </>
  );
}
