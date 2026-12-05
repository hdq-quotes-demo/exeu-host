import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/cairo/arabic-400.css';
import '@fontsource/cairo/arabic-700.css';
import '@fontsource/cairo/latin-400.css';
import '@fontsource/cairo/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-700.css';
import './styles.css';
import App from './App';
import { syncCategories } from './site/data';

try {
  navigator.serviceWorker?.getRegistrations().then((rs) => rs.forEach((r) => void r.unregister())).catch(() => undefined);
  if ('caches' in window) void caches.keys().then((ks) => ks.forEach((k) => void caches.delete(k))).catch(() => undefined);
} catch { /* ignore */ }
void Promise.race([syncCategories(), new Promise((res) => setTimeout(res, 2500))]).then(() => ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
));
