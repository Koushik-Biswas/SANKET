import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import './styles.css';
import Landing from './pages/Landing.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Citizen from './pages/Citizen.jsx';

function Nav() {
  const loc = useLocation();
  return (
    <header className={`nav ${loc.pathname === '/' ? 'nav-home' : ''}`}>
      <NavLink to="/" className="brand"><span className="drop" />SANKET</NavLink>
      <nav>
        <NavLink to="/" end>Overview</NavLink>
        <NavLink to="/dashboard">Command Centre</NavLink>
        <NavLink to="/citizen">Citizen PWA</NavLink>
      </nav>
      <span className="pill-demo">Prototype · synthetic data</span>
    </header>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Nav />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/citizen" element={<Citizen />} />
        <Route path="*" element={<Landing />} />
      </Routes>
    </BrowserRouter>
  );
}

if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
createRoot(document.getElementById('root')).render(<App />);
