import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './i18n.ts';
import App from './App.tsx';
import './index.css';

// Google Maps Platform quota & auth failure tap (registered before React mount)
declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

const prevAuthFailure = window.gm_authFailure;
let lastInvalidKeyErrorAt = 0;

window.gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-map-auth-error'));
  if (Date.now() - lastInvalidKeyErrorAt > 2500) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
  prevAuthFailure?.();
};

const originalConsoleError = console.error;
console.error = (...args: unknown[]) => {
  try {
    const joined = args
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item instanceof Error) return item.message;
        try {
          return String(item);
        } catch {
          return '';
        }
      })
      .join(' ');
    if (/InvalidKeyMapError|RefererNotAllowedMapError|ApiNotActivatedMapError|ApiProjectMapError/i.test(joined)) {
      lastInvalidKeyErrorAt = Date.now();
      window.dispatchEvent(new CustomEvent('gmp-map-auth-error'));
    } else if (/OverQuotaMapError|QuotaExceededError|OVER_QUERY_LIMIT/i.test(joined)) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  } catch {
    // Never let logging inspection throw
  }
  originalConsoleError.apply(console, args);
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
