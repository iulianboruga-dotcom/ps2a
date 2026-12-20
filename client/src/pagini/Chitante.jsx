// Lista tuturor chitanțelor emise.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, lei, zi } from '../api';

export default function Chitante() {
  const [chitante, setChitante] = useState([]);
  const [eroare, setEroare] = useState('');

  useEffect(() => {
    api('/chitante').then(setChitante).catch((e) => setEroare(e.message));
  }, []);

  return (
    <>
      <h1>Chitanțe</h1>
      {eroare && <p className="eroare">{eroare}</p>}
      <table>
        <thead>
          <tr>
            <th>Nr.</th><th>Data</th><th>Client</th><th>Camera</th><th>Rezervarea</th>
            <th>Tip</th><th className="numeric">Suma</th><th>Emisă de</th><th></th>
          </tr>
        </thead>
        <tbody>
          {chitante.map((c) => (
            <tr key={c.id}>
              <td>{c.id}</td>
              <td>{zi(c.data_emiterii)}</td>
              <td>{c.nume} {c.prenume}</td>
              <td>{c.camera}</td>
              <td>nr. {c.id_rezervare}</td>
              <td>{c.tip === 'avans' ? 'Avans' : 'Rest de plată'}</td>
              <td className="numeric">{lei(c.suma)}</td>
              <td>{c.operator}</td>
              <td><Link to={`/chitante/${c.id}`}>Tipărește</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
