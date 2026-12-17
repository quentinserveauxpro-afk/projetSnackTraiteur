import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Polices de la maquette, hébergées avec le site (aucun appel à Google Fonts).
import '@fontsource/pacifico/latin-400.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import App from './App.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
