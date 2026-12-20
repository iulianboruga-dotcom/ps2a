// Rapoartele: clienții la o dată, încasările și cheltuielile lunare, necesarul de consumabile pe hotel.
// (Camerele ocupate sunt pe pagina Camere, rezervările pe lună pe pagina Rezervări,
//  inventarul și consumabilele unei camere pe pagina camerei.)
import { useEffect, useState } from 'react';
import { api, azi, lei, zi } from '../api';

export default function Rapoarte() {
  const [raport, setRaport] = useState('clienti');   // raportul afișat
  const [data, setData] = useState(azi());

  return (
    <>
      <div className="bara nu-tipari">
        <button className={raport === 'clienti' ? '' : 'secundar'} onClick={() => setRaport('clienti')}>Clienți la o dată</button>
        <button className={raport === 'bani' ? '' : 'secundar'} onClick={() => setRaport('bani')}>Încasări și cheltuieli lunare</button>
        <button className={raport === 'necesar' ? '' : 'secundar'} onClick={() => setRaport('necesar')}>Necesar zilnic de consumabile</button>
      </div>
      {raport !== 'bani' && (
        <div className="bara nu-tipari">
          <label>Data <input type="date" value={data} onChange={(e) => setData(e.target.value)} /></label>
          <button onClick={() => window.print()}>Tipărește</button>
        </div>
      )}
      {raport === 'clienti' && <ClientiLaData data={data} />}
      {raport === 'bani' && <IncasariCheltuieli />}
      {raport === 'necesar' && <NecesarConsumabile data={data} />}
    </>
  );
}

function ClientiLaData({ data }) {
  const [clienti, setClienti] = useState([]);
  const [eroare, setEroare] = useState('');

  useEffect(() => {
    api('/rapoarte/clienti?data=' + data).then(setClienti).catch((e) => setEroare(e.message));
  }, [data]);

  return (
    <>
      <h1>Clienții aflați în hotel la {zi(data)}</h1>
      {eroare && <p className="eroare">{eroare}</p>}
      <p>{clienti.length} persoane.</p>
      <table>
        <thead>
          <tr>
            <th>Camera</th><th>Nume</th><th>Prenume</th><th>CNP</th><th>Buletin</th><th>Data nașterii</th>
            <th>Adresa</th><th>Telefon</th><th>Sosire</th><th>Plecare</th><th>Titular</th>
          </tr>
        </thead>
        <tbody>
          {clienti.map((c) => (
            <tr key={c.camera + '-' + c.id}>
              <td>{c.camera}</td><td>{c.nume}</td><td>{c.prenume}</td><td>{c.cnp}</td>
              <td>{c.serie_ci} {c.numar_ci}</td><td>{zi(c.data_nasterii)}</td><td>{c.adresa}</td>
              <td>{c.telefon}</td><td>{zi(c.data_sosire)}</td><td>{zi(c.data_plecare)}</td>
              <td>{c.este_titular ? 'da' : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function IncasariCheltuieli() {
  const [luni, setLuni] = useState([]);
  const [eroare, setEroare] = useState('');

  useEffect(() => {
    api('/rapoarte/incasari-cheltuieli')
      .then(({ incasari, cheltuieli }) => {
        // punem încasările și cheltuielile din aceeași lună pe același rând
        const peLuni = {};
        for (const i of incasari) {
          peLuni[i.luna] = { luna: i.luna, nr_chitante: i.nr_chitante, incasari: i.total_incasat, cheltuieli: 0 };
        }
        for (const c of cheltuieli) {
          peLuni[c.luna] = peLuni[c.luna] || { luna: c.luna, nr_chitante: 0, incasari: 0 };
          peLuni[c.luna].cheltuieli = c.total_cheltuieli;
        }
        setLuni(Object.values(peLuni).sort((a, b) => a.luna.localeCompare(b.luna)));
      })
      .catch((e) => setEroare(e.message));
  }, []);

  return (
    <>
      <h1>Încasări și cheltuieli lunare</h1>
      <button className="nu-tipari" onClick={() => window.print()}>Tipărește</button>
      {eroare && <p className="eroare">{eroare}</p>}
      <p>Încasările sunt chitanțele emise; cheltuielile sunt aprovizionările cu consumabile.</p>
      <table>
        <thead>
          <tr>
            <th>Luna</th><th className="numeric">Chitanțe</th><th className="numeric">Încasări</th>
            <th className="numeric">Cheltuieli</th><th className="numeric">Diferență</th>
          </tr>
        </thead>
        <tbody>
          {luni.map((l) => (
            <tr key={l.luna}>
              <td>{l.luna}</td>
              <td className="numeric">{l.nr_chitante}</td>
              <td className="numeric">{lei(l.incasari)}</td>
              <td className="numeric">{lei(l.cheltuieli)}</td>
              <td className="numeric">{lei(l.incasari - l.cheltuieli)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function NecesarConsumabile({ data }) {
  const [necesar, setNecesar] = useState([]);
  const [eroare, setEroare] = useState('');

  useEffect(() => {
    api('/rapoarte/necesar?data=' + data).then(setNecesar).catch((e) => setEroare(e.message));
  }, [data]);

  return (
    <>
      <h1>Necesarul de consumabile pe {zi(data)}</h1>
      {eroare && <p className="eroare">{eroare}</p>}
      <p>Adunat pe camerele care au oaspeți în această zi.</p>
      <table>
        <thead><tr><th>Consumabil</th><th className="numeric">Necesar</th><th>U.M.</th></tr></thead>
        <tbody>
          {necesar.map((n) => (
            <tr key={n.denumire}>
              <td>{n.denumire}</td><td className="numeric">{n.necesar}</td><td>{n.unitate_masura}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
