// Rezervare nouă, în trei pași: perioada → camera liberă → titularul și ceilalți ocupanți.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, azi, lei } from '../api';

// adaugă un număr de zile la o dată de forma 2027-01-15
function plusZile(data, zile) {
  const d = new Date(data);
  d.setUTCDate(d.getUTCDate() + zile);
  return d.toISOString().slice(0, 10);
}

export default function RezervareNoua() {
  const [sosire, setSosire] = useState(azi());
  const [plecare, setPlecare] = useState(plusZile(azi(), 1));
  const [nrOcupanti, setNrOcupanti] = useState(2);
  const [camereLibere, setCamereLibere] = useState(null);   // null = încă nu s-a căutat
  const [camera, setCamera] = useState(null);               // camera aleasă
  const [clienti, setClienti] = useState([]);
  const [ocupanti, setOcupanti] = useState([]);             // id-urile alese; primul este titularul
  const [rezultat, setRezultat] = useState(null);           // rezervarea salvată
  const [eroare, setEroare] = useState('');

  // lista tuturor clienților, pentru câmpurile de selecție
  useEffect(() => {
    api('/clienti').then(setClienti).catch((e) => setEroare(e.message));
  }, []);

  async function cautaCamere(e) {
    e.preventDefault();
    setEroare('');
    setCamera(null);
    setRezultat(null);
    try {
      setCamereLibere(await api(`/camere/libere?sosire=${sosire}&plecare=${plecare}&ocupanti=${nrOcupanti}`));
      setOcupanti(Array(Number(nrOcupanti)).fill(''));   // câte un câmp gol pentru fiecare ocupant
    } catch (err) {
      setEroare(err.message);
      setCamereLibere(null);
    }
  }

  function alegeOcupant(pozitie, idClient) {
    const copie = [...ocupanti];
    copie[pozitie] = idClient;
    setOcupanti(copie);
  }

  async function salveaza() {
    setEroare('');
    if (ocupanti.some((id) => id === '')) {
      setEroare('Alegeți toți ocupanții');
      return;
    }
    try {
      const raspuns = await api('/rezervari', 'POST', {
        id_camera: camera.id,
        data_sosire: sosire,
        data_plecare: plecare,
        id_client: Number(ocupanti[0]),
        alti_ocupanti: ocupanti.slice(1).map(Number),
      });
      setRezultat(raspuns);
      setCamereLibere(null);
      setCamera(null);
    } catch (err) {
      setEroare(err.message);
    }
  }

  return (
    <>
      <h1>Rezervare nouă</h1>

      <form className="bara" onSubmit={cautaCamere}>
        <label>Sosire <input type="date" value={sosire} onChange={(e) => setSosire(e.target.value)} /></label>
        <label>Plecare <input type="date" value={plecare} onChange={(e) => setPlecare(e.target.value)} /></label>
        <label>Ocupanți
          <select value={nrOcupanti} onChange={(e) => setNrOcupanti(e.target.value)}>
            {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <button type="submit">Caută camere libere</button>
      </form>
      {eroare && <p className="eroare">{eroare}</p>}

      {rezultat && (
        <div className="caseta">
          <p className="succes">Rezervarea nr. {rezultat.id} a fost salvată.</p>
          <p>
            {rezultat.nopti} nopți · total {lei(rezultat.total)}
            {rezultat.reducere > 0 && ` (reducere ${lei(rezultat.reducere)})`} · avans încasat {lei(rezultat.avans)}
          </p>
          <Link to={`/chitante/${rezultat.id_chitanta}`}>Tipărește chitanța de avans</Link>
        </div>
      )}

      {camereLibere && camereLibere.length === 0 && <p>Nu există camere libere pentru această perioadă.</p>}
      {camereLibere && camereLibere.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Camera</th><th>Tip</th><th>Paturi</th><th className="numeric">Preț / noapte</th>
              <th className="numeric">Nopți</th><th className="numeric">Reducere</th>
              <th className="numeric">Total</th><th className="numeric">Avans 10%</th><th></th>
            </tr>
          </thead>
          <tbody>
            {camereLibere.map((c) => (
              <tr key={c.id} className={camera && camera.id === c.id ? 'selectat' : ''}>
                <td>{c.numar}</td><td>{c.tip}</td><td>{c.nr_paturi}</td>
                <td className="numeric">{lei(c.pret_noapte)}</td>
                <td className="numeric">{c.nopti}</td>
                <td className="numeric">{c.reducere > 0 ? lei(c.reducere) : '–'}</td>
                <td className="numeric">{lei(c.total)}</td>
                <td className="numeric">{lei(c.avans)}</td>
                <td><button className="secundar" onClick={() => setCamera(c)}>Alege</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {camera && (
        <div className="caseta">
          <h2>Camera {camera.numar}: {lei(camera.total)}, avans {lei(camera.avans)}</h2>
          {ocupanti.map((id, pozitie) => (
            <p key={pozitie}>
              <label>
                {pozitie === 0 ? 'Titular (plătește): ' : `Ocupant ${pozitie + 1}: `}
                <select value={id} onChange={(e) => alegeOcupant(pozitie, e.target.value)}>
                  <option value="">– alegeți –</option>
                  {clienti.map((c) => (
                    <option key={c.id} value={c.id}>{c.nume} {c.prenume} ({c.cnp})</option>
                  ))}
                </select>
              </label>
            </p>
          ))}
          <p>Clientul nu e în listă? Adăugați-l întâi pe pagina <Link to="/clienti">Clienți</Link>.</p>
          <button onClick={salveaza}>Salvează rezervarea și încasează avansul</button>
        </div>
      )}
    </>
  );
}
