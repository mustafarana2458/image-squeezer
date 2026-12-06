import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

// Tiny router: /slides loads the presentation (code-split), everything else is the app.
const Deck = lazy(() => import('./slides/Deck.jsx'));
const isSlides = window.location.pathname.replace(/\/+$/, '') === '/slides';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isSlides ? (
      <Suspense fallback={<div className="fixed inset-0 bg-ink-900" />}>
        <Deck />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
);
