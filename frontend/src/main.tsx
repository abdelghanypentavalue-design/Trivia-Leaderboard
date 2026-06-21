import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

function mountApp() {
  const container = document.getElementById('root');
  if (!container) {
    return false;
  }

  ReactDOM.createRoot(container).render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>
  );

  return true;
}

// Defer mount until DOM is ready (avoids Vite dev optimizer / early script errors)
if (!mountApp()) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountApp, { once: true });
  } else {
    // Fallback: retry on next frame in case body hasn't rendered yet
    requestAnimationFrame(() => {
      if (!mountApp()) {
        console.error('Failed to mount app: #root element not found in index.html');
      }
    });
  }
}
