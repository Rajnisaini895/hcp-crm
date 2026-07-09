import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Layout from './components/layout/Layout';
import DashboardPage from './pages/DashboardPage';
import LogInteractionPage from './pages/LogInteractionPage';
import HCPsPage from './pages/HCPsPage';
import InteractionHistoryPage from './pages/InteractionHistoryPage';

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            fontFamily: 'var(--font-sans)',
            fontSize: '14px',
            borderRadius: 'var(--radius)',
            boxShadow: 'var(--shadow-lg)',
          },
          success: { iconTheme: { primary: 'var(--color-success)', secondary: '#fff' } },
          error: { iconTheme: { primary: 'var(--color-error)', secondary: '#fff' } },
        }}
      />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="log-interaction" element={<LogInteractionPage />} />
          <Route path="hcps" element={<HCPsPage />} />
          <Route path="history" element={<InteractionHistoryPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
