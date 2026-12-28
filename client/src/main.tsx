// Shared styles come first so feature styles can override them.
import './styles/base.css';
import './styles/components.css';
import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { queryClient } from './api/queryClient';
import { App } from './App';
import { Toaster } from './components/Toaster';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <Toaster>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </Toaster>
    </QueryClientProvider>
  </StrictMode>,
);
