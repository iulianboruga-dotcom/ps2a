// Lista camerelor cu starea lor. Bifa „doar ocupate” dă raportul camerelor ocupate.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, zi } from '../api';

export default function Camere() {
  const [camere, setCamere] = useState([]);
  const [doarOcupate, setDoarOcupate] = useState(false);
  const [eroare, setEroare] = useState('');

  // se rulează o singură dată, la deschiderea paginii
  useEffect(() => {
    api('/camere').then(setCamere).catch((e) => setEroare(e.message));
  }, []);

  const afisate = doarOcupate ? camere.filter((c) => c.ocupata) : camere;

  return (
    <>
      <h1>{doarOcupate ? 'Camere ocupate' : 'Camere'}</h1>
      <div className="bara nu-tipari">
        <label>
          <input type="checkbox" checked={doarOcupate} onChange={(e) => setDoarOcupate(e.target.checked)} />
          Doar camerele ocupate
        </label>
        <button onClick={() => window.print()}>Tipărește</button>
      </div>
      {eroare && <p className="eroare">{eroare}</p>}
      <table>
        <thead>
          <tr>
            <th>Camera</th><th>Etaj</th><th>Tip</th><th>Paturi</th><th>Stare</th>
            <th>Ocupată din</th><th>Se eliberează</th><th>Următoarea rezervare</th>
          </tr>
        </thead>
        <tbody>
          {afisate.map((c) => (
            <tr key={c.id}>
              <td><Link to={`/camere/${c.id}`}>{c.numar}</Link></td>
              <td>{c.etaj}</td>
              <td>{c.tip}</td>
              <td>{c.nr_paturi}</td>
              <td className={c.ocupata ? 'ocupata' : 'libera'}>{c.ocupata ? 'Ocupată' : 'Liberă'}</td>
              <td>{zi(c.data_ocuparii)}</td>
              <td>{zi(c.data_eliberarii)}</td>
              <td>{zi(c.urmatoarea_rezervare)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
