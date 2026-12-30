import { createRoot } from 'react-dom/client';
import { App } from './App';
import { setInstallPrompt } from './lib/store';

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  setInstallPrompt(e);
});
window.addEventListener('appinstalled', () => setInstallPrompt(null));

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

createRoot(document.getElementById('root')!).render(<App />);
