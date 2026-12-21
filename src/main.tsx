import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { installAuthenticatedFetchInterceptor } from './lib/apiClient.ts';

installAuthenticatedFetchInterceptor();

// Register Google Maps quota / auth failure listeners BEFORE React mounts (Case A: GHP Demo Key)
if (typeof window !== 'undefined') {
  const prevAuthFailure = (window as unknown as { gm_authFailure?: () => void }).gm_authFailure;
  (window as unknown as { gm_authFailure: () => void }).gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    if (typeof prevAuthFailure === 'function') {
      prevAuthFailure();
    }
  };

  const origConsoleError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const joined = args.map((a) => String(a)).join(' ');
    if (
      joined.includes('OverQuotaMapError') ||
      joined.includes('QuotaExceededError') ||
      joined.includes('OVER_QUERY_LIMIT') ||
      joined.includes('RESOURCE_EXHAUSTED')
    ) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    origConsoleError(...args);
  };
}

createRoot(document.getElementById('root')!).render(<App />);
