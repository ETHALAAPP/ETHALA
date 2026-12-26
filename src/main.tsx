import "@fontsource-variable/readex-pro";
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import App from './App.tsx'
import './index.css'
import './wide.css'
import { ready } from './i18n'
import { watchTheme } from './lib/theme'

watchTheme();

const start = () =>
  createRoot(document.getElementById("root")!).render(
    <HelmetProvider>
      <App />
    </HelmetProvider>
  );

/* A language file that cannot be fetched must not leave a blank page. */
ready.then(start, start);
