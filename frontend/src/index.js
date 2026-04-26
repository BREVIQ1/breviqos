import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from './ErrorBoundary';
import App from './App';
import './index.css';

// Clear stale/corrupt auth storage on version mismatch
try {
  const stored = localStorage.getItem('auth-storage');
  if (stored) {
    const parsed = JSON.parse(stored);
    // If missing expected shape, clear it
    if (parsed && typeof parsed.state !== 'object') {
      localStorage.removeItem('auth-storage');
      localStorage.removeItem('accessToken');
    }
  }
} catch {
  localStorage.removeItem('auth-storage');
  localStorage.removeItem('accessToken');
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60, retry: 1 },
  },
});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
