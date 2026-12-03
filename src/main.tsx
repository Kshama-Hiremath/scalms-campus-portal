import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Guard against third-party browser extension injected exceptions (e.g. MetaMask, web3 injectors)
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    const msg = event?.message || '';
    if (
      msg.includes('MetaMask') ||
      msg.includes('ethereum') ||
      msg.includes('Failed to connect to MetaMask') ||
      event?.filename?.includes('extension')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      console.warn('Suppressed third-party browser extension error:', msg);
    }
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event?.reason?.message || String(event?.reason || '');
    if (
      reason.includes('MetaMask') ||
      reason.includes('ethereum') ||
      reason.includes('Failed to connect to MetaMask')
    ) {
      event.preventDefault();
      console.warn('Suppressed third-party browser extension unhandled promise rejection:', reason);
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

