import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from './komponen/Sidebar';
import Dashboard from './halaman/Dashboard';
import DataBisnis from './halaman/DataBisnis';
import ScraperBisnis from './halaman/ScraperBisnis';
import './App.css';

/**
 * Komponen utama Aplikasi yang mendefinisikan tata letak (layout) global
 * dan rute-rute navigasi halaman.
 */
function App() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 font-sans">
      {/* Sidebar Navigasi Kiri */}
      <Sidebar />

      {/* Konten Halaman Kanan */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/data-bisnis" element={<DataBisnis />} />
          <Route path="/scraper" element={<ScraperBisnis />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
