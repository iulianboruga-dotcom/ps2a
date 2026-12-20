// O chitanță, în forma de tipărit.
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, lei, zi } from '../api';

export default function Chitanta() {
  const { id } = useParams();
  const [chitanta, setChitanta] = useState(null);
  const [eroare, setEroare] = useState('');

  useEffect(() => {
    api('/chitante/' + id).then(setChitanta).catch((e) => setEroare(e.message));
  }, [id]);

  if (eroare) return <p className="eroare">{eroare}</p>;
  if (!chitanta) return <p>Se încarcă…</p>;

  return (
    <>
      <button className="nu-tipari" onClick={() => window.print()}>Tipărește</button>
      <div className="chitanta">
        <h1>CHITANȚĂ nr. {chitanta.id}</h1>
        <p>Data: {zi(chitanta.data_emiterii)}</p>
        <p>Am primit de la <strong>{chitanta.nume} {chitanta.prenume}</strong>, CNP {chitanta.cnp},</p>
        <p>suma de <strong>{lei(chitanta.suma)}</strong>,</p>
        <p>
          reprezentând {chitanta.tip === 'avans' ? 'avansul de 10%' : 'restul de plată'} pentru cazarea în camera{' '}
          {chitanta.camera}, în perioada {zi(chitanta.data_sosire)} – {zi(chitanta.data_plecare)}
          {' '}(rezervarea nr. {chitanta.id_rezervare}).
        </p>
        <p>Casier: {chitanta.operator}</p>
        <p>Semnătura: ______________________</p>
      </div>
    </>
  );
}
