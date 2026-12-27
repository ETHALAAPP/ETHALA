import "@fontsource-variable/readex-pro";
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import App, { firstScreen } from './App.tsx'
import './index.css'
import './wide.css'
import { ready } from './i18n'
import { diagnosticIfAsked } from './lib/diagnostic'
import { watchTheme } from './lib/theme'

watchTheme();

const start = () =>
  createRoot(document.getElementById("root")!).render(
    <HelmetProvider>
      <App />
    </HelmetProvider>
  );

/* The words and the first screen, side by side. A file that cannot be fetched
   must not leave a blank page: the app starts and says so itself. */
Promise.allSettled([ready, firstScreen()]).then(start).then(diagnosticIfAsked);
