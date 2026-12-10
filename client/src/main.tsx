import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/inter';
import './i18n';
import './index.css';
import App from './App.tsx';

// En desarrollo la API y el CORS esperan `localhost`; con 127.0.0.1 la cookie y el token
// de sesión quedan en otro origen y se pide login de nuevo.
if (import.meta.env.DEV && window.location.hostname === '127.0.0.1') {
  window.location.replace(window.location.href.replace('//127.0.0.1', '//localhost'));
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
}
