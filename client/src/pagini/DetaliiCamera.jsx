// Detaliile unei camere: dotări, lista de inventar și necesarul zilnic de consumabile (de tipărit).
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, zi } from '../api';

export default function DetaliiCamera() {
  const { id } = useParams();   // id-ul din adresă: /camere/5
  const [camera, setCamera] = useState(null);
  const [eroare, setEroare] = useState('');

  useEffect(() => {
    api('/camere/' + id).then(setCamera).catch((e) => setEroare(e.message));
  }, [id]);

  if (eroare) return <p className="eroare">{eroare}</p>;
  if (!camera) return <p>Se încarcă…</p>;

  return (
    <>
      <p className="nu-tipari"><Link to="/camere">← Camere</Link></p>
      <h1>Camera {camera.numar}</h1>
      <p>
        {camera.tip}, etajul {camera.etaj}, {camera.nr_paturi} paturi.{' '}
        {camera.ocupata ? `Ocupată până la ${zi(camera.data_eliberarii)}.` : 'Liberă.'}
      </p>
      <p>Dotări: {camera.dotari.join(', ')}</p>
      <button className="nu-tipari" onClick={() => window.print()}>Tipărește</button>

      <h2>Lista de inventar (mijloace fixe)</h2>
      <table>
        <thead><tr><th>Obiect</th><th>Cantitate</th></tr></thead>
        <tbody>
          {camera.inventar.map((m) => (
            <tr key={m.denumire}><td>{m.denumire}</td><td>{m.cantitate}</td></tr>
          ))}
        </tbody>
      </table>

      <h2>Necesarul zilnic de consumabile</h2>
      <table>
        <thead><tr><th>Consumabil</th><th>Cantitate pe zi</th><th>U.M.</th></tr></thead>
        <tbody>
          {camera.consumabile.map((c) => (
            <tr key={c.denumire}><td>{c.denumire}</td><td>{c.cantitate_zilnica}</td><td>{c.unitate_masura}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
