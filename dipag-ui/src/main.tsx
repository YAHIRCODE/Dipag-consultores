import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { SelectorDatos } from './app/SelectorDatos';
import './index.css';

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
      <App />
      {import.meta.env.DEV && <SelectorDatos />}
  </StrictMode>,
);
