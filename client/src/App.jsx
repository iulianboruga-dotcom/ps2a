// Componenta principală: login-ul sau meniul cu paginile aplicației.
import { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import Login from './pagini/Login';
import Camere from './pagini/Camere';
import DetaliiCamera from './pagini/DetaliiCamera';
import Clienti from './pagini/Clienti';
import RezervareNoua from './pagini/RezervareNoua';
import Rezervari from './pagini/Rezervari';
import Chitante from './pagini/Chitante';
import Chitanta from './pagini/Chitanta';
import Rapoarte from './pagini/Rapoarte';
import Aprovizionari from './pagini/Aprovizionari';

export default function App() {
  // Numele utilizatorului autentificat; dacă lipsește, afișăm pagina de login.
  const [nume, setNume] = useState(localStorage.getItem('nume'));

  if (!nume) {
    return <Login onLogin={setNume} />;
  }

  function iesire() {
    localStorage.clear();
    setNume(null);
  }

  return (
    <BrowserRouter>
      <header className="antet nu-tipari">
        <strong>Hotel · recepție</strong>
        <nav>
          <NavLink to="/camere">Camere</NavLink>
          <NavLink to="/clienti">Clienți</NavLink>
          <NavLink to="/rezervare-noua">Rezervare nouă</NavLink>
          <NavLink to="/rezervari">Rezervări</NavLink>
          <NavLink to="/chitante">Chitanțe</NavLink>
          <NavLink to="/aprovizionari">Aprovizionări</NavLink>
          <NavLink to="/rapoarte">Rapoarte</NavLink>
        </nav>
        <span className="utilizator">
          {nume} <button onClick={iesire}>Ieșire</button>
        </span>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/camere" />} />
          <Route path="/camere" element={<Camere />} />
          <Route path="/camere/:id" element={<DetaliiCamera />} />
          <Route path="/clienti" element={<Clienti />} />
          <Route path="/rezervare-noua" element={<RezervareNoua />} />
          <Route path="/rezervari" element={<Rezervari />} />
          <Route path="/chitante" element={<Chitante />} />
          <Route path="/chitante/:id" element={<Chitanta />} />
          <Route path="/aprovizionari" element={<Aprovizionari />} />
          <Route path="/rapoarte" element={<Rapoarte />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
