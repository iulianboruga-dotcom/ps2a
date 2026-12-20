// Punctul de pornire al interfeței: afișează componenta App în <div id="root">.
import { createRoot } from 'react-dom/client';
import App from './App';
import './stil.css';

createRoot(document.getElementById('root')).render(<App />);
