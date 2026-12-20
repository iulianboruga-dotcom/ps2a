// Pagina de autentificare.
import { useState } from 'react';
import { api } from '../api';

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [parola, setParola] = useState('');
  const [eroare, setEroare] = useState('');

  async function trimite(e) {
    e.preventDefault();   // fără asta, formularul ar reîncărca pagina
    try {
      const rezultat = await api('/login', 'POST', { username, parola });
      localStorage.setItem('token', rezultat.token);
      localStorage.setItem('nume', rezultat.nume);
      onLogin(rezultat.nume);
    } catch (err) {
      setEroare(err.message);
    }
  }

  return (
    <form className="login" onSubmit={trimite}>
      <h1>Hotel · recepție</h1>
      <label>Utilizator <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus /></label>
      <label>Parolă <input type="password" value={parola} onChange={(e) => setParola(e.target.value)} /></label>
      {eroare && <p className="eroare">{eroare}</p>}
      <button type="submit">Intră</button>
    </form>
  );
}
