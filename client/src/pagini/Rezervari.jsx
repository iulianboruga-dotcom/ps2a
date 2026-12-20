// Rezervările dintr-o lună, cu check-in, check-out și anulare. Un clic pe număr arată detaliile.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, azi, lei, zi } from '../api';

const STARI = { rezervata: 'Rezervată', cazat: 'Cazat', finalizata: 'Finalizată', anulata: 'Anulată' };

export default function Rezervari() {
  const [luna, setLuna] = useState(azi().slice(0, 7));   // ex. 2027-01
  const [rezervari, setRezervari] = useState([]);
  const [detalii, setDetalii] = useState(null);          // rezervarea deschisă
  const [mesaj, setMesaj] = useState(null);              // rezultatul ultimei operații
  const [eroare, setEroare] = useState('');

  function incarca() {
    api('/rezervari?luna=' + luna).then(setRezervari).catch((e) => setEroare(e.message));
  }
  useEffect(incarca, [luna]);

  async function deschide(id) {
    try {
      setDetalii(await api('/rezervari/' + id));
    } catch (err) {
      setEroare(err.message);
    }
  }

  // check-in, check-out sau anulare
  async function operatie(id, tip) {
    if (tip === 'anulare' && !window.confirm('Anulați rezervarea? Avansul nu se returnează.')) {
      return;
    }
    setEroare('');
    try {
      const raspuns = await api(`/rezervari/${id}/${tip}`, 'POST');
      setMesaj({ tip, ...raspuns });
      incarca();
      if (detalii && detalii.id === id) {
        deschide(id);
      }
    } catch (err) {
      setEroare(err.message);
    }
  }

  return (
    <>
      <h1>Situația rezervărilor</h1>
      <div className="bara">
        <label className="nu-tipari">Luna <input type="month" value={luna} onChange={(e) => setLuna(e.target.value)} /></label>
        <span>{rezervari.length} rezervări în {luna}</span>
        <button onClick={() => window.print()}>Tipărește</button>
      </div>
      {eroare && <p className="eroare">{eroare}</p>}

      {mesaj && (
        <div className="caseta nu-tipari">
          {mesaj.tip === 'checkin' && <p className="succes">Check-in făcut pentru rezervarea nr. {mesaj.id}.</p>}
          {mesaj.tip === 'anulare' && <p className="succes">Rezervarea nr. {mesaj.id} a fost anulată.</p>}
          {mesaj.tip === 'checkout' && (
            <>
              <p className="succes">Check-out făcut pentru rezervarea nr. {mesaj.id}.</p>
              <p>
                {mesaj.nopti} nopți: {lei(mesaj.brut)}
                {mesaj.reducere > 0 && ` − reducere ${lei(mesaj.reducere)}`} = {lei(mesaj.total)}.
                Plătit deja: {lei(mesaj.platit)}. Rest încasat acum: <strong>{lei(mesaj.rest)}</strong>.
              </p>
              {mesaj.id_chitanta && <Link to={`/chitante/${mesaj.id_chitanta}`}>Tipărește chitanța</Link>}
            </>
          )}
        </div>
      )}

      <table>
        <thead>
          <tr>
            <th>Nr.</th><th>Camera</th><th>Titular</th><th>Sosire</th><th>Plecare</th>
            <th>Ocupanți</th><th>Stare</th><th className="numeric">Avans</th><th>Operator</th>
            <th className="nu-tipari"></th>
          </tr>
        </thead>
        <tbody>
          {rezervari.map((r) => (
            <tr key={r.id} className={detalii && detalii.id === r.id ? 'selectat' : ''}>
              <td><a href="#" onClick={(e) => { e.preventDefault(); deschide(r.id); }}>{r.id}</a></td>
              <td>{r.camera}</td>
              <td>{r.nume} {r.prenume}</td>
              <td>{zi(r.data_sosire)}</td>
              <td>{zi(r.data_plecare)}</td>
              <td>{r.nr_ocupanti}</td>
              <td>{STARI[r.stare]}</td>
              <td className="numeric">{lei(r.avans)}</td>
              <td>{r.operator}</td>
              <td className="nu-tipari">
                {r.stare === 'rezervata' && (
                  <>
                    <button onClick={() => operatie(r.id, 'checkin')}>Check-in</button>{' '}
                    <button className="pericol" onClick={() => operatie(r.id, 'anulare')}>Anulează</button>
                  </>
                )}
                {r.stare === 'cazat' && <button onClick={() => operatie(r.id, 'checkout')}>Check-out</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {detalii && (
        <div className="caseta nu-tipari">
          <h2>Rezervarea nr. {detalii.id} – camera {detalii.camera}</h2>
          <p>
            {zi(detalii.data_sosire)} – {zi(detalii.data_plecare)}, {detalii.calcul.nopti} nopți × {lei(detalii.tarif_noapte)}
            {detalii.calcul.reducere > 0 && `, reducere ${lei(detalii.calcul.reducere)}`}, total {lei(detalii.calcul.total)}.
            Stare: {STARI[detalii.stare]}. Înregistrată de {detalii.operator}.
          </p>
          <p>
            Ocupanți:{' '}
            {detalii.ocupanti.map((o) => `${o.nume} ${o.prenume}${o.id === detalii.id_client ? ' (titular)' : ''}`).join(', ')}
          </p>
          <p>
            Chitanțe:{' '}
            {detalii.chitante.map((c) => (
              <span key={c.id}>
                <Link to={`/chitante/${c.id}`}>nr. {c.id}</Link> ({c.tip}, {lei(c.suma)}, {c.operator}){' '}
              </span>
            ))}
          </p>
        </div>
      )}
    </>
  );
}
