// Aprovizionările cu consumabile: formular de înregistrare și lista lor.
import { useEffect, useState } from 'react';
import { api, azi, lei, zi } from '../api';

const APROVIZIONARE_GOALA = { data: azi(), id_consumabil: '', cantitate: '', pret_unitar: '', furnizor: '' };

export default function Aprovizionari() {
  const [aprovizionari, setAprovizionari] = useState([]);
  const [consumabile, setConsumabile] = useState([]);
  const [aprovizionare, setAprovizionare] = useState(APROVIZIONARE_GOALA);   // datele din formular
  const [mesaj, setMesaj] = useState('');
  const [eroare, setEroare] = useState('');

  function incarca() {
    api('/aprovizionari').then(setAprovizionari).catch((e) => setEroare(e.message));
  }

  useEffect(() => {
    incarca();
    api('/aprovizionari/consumabile').then(setConsumabile).catch((e) => setEroare(e.message));
  }, []);

  function schimba(camp, valoare) {
    setAprovizionare({ ...aprovizionare, [camp]: valoare });
  }

  async function adauga(e) {
    e.preventDefault();
    setEroare('');
    setMesaj('');
    try {
      await api('/aprovizionari', 'POST', aprovizionare);
      setMesaj('Aprovizionarea a fost înregistrată.');
      setAprovizionare(APROVIZIONARE_GOALA);
      incarca();
    } catch (err) {
      setEroare(err.message);
    }
  }

  return (
    <>
      <h1>Aprovizionări</h1>
      <form className="formular nu-tipari" onSubmit={adauga}>
        <label>Data <input type="date" value={aprovizionare.data} onChange={(e) => schimba('data', e.target.value)} /></label>
        <label>Consumabil
          <select value={aprovizionare.id_consumabil} onChange={(e) => schimba('id_consumabil', e.target.value)}>
            <option value="">– alegeți –</option>
            {consumabile.map((c) => <option key={c.id} value={c.id}>{c.denumire} ({c.unitate_masura})</option>)}
          </select>
        </label>
        <label>Cantitate <input type="number" min="0" step="any" value={aprovizionare.cantitate} onChange={(e) => schimba('cantitate', e.target.value)} /></label>
        <label>Preț unitar (lei) <input type="number" min="0" step="0.01" value={aprovizionare.pret_unitar} onChange={(e) => schimba('pret_unitar', e.target.value)} /></label>
        <label className="lat">Furnizor <input value={aprovizionare.furnizor} onChange={(e) => schimba('furnizor', e.target.value)} /></label>
        <button type="submit">Înregistrează</button>
      </form>
      {eroare && <p className="eroare">{eroare}</p>}
      {mesaj && <p className="succes">{mesaj}</p>}

      <h2>Toate aprovizionările</h2>
      <table>
        <thead>
          <tr>
            <th>Data</th><th>Consumabil</th><th className="numeric">Cantitate</th><th className="numeric">Preț unitar</th>
            <th className="numeric">Valoare</th><th>Furnizor</th><th>Operator</th>
          </tr>
        </thead>
        <tbody>
          {aprovizionari.map((a) => (
            <tr key={a.id}>
              <td>{zi(a.data)}</td>
              <td>{a.consumabil}</td>
              <td className="numeric">{a.cantitate} {a.unitate_masura}</td>
              <td className="numeric">{lei(a.pret_unitar)}</td>
              <td className="numeric">{lei(a.valoare)}</td>
              <td>{a.furnizor}</td>
              <td>{a.operator}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
