import React from 'react';
import { NavLink } from 'react-router-dom';
import { MdDashboard, MdStorefront, MdTerminal } from 'react-icons/md';

/**
 * Komponen Sidebar untuk navigasi utama aplikasi.
 */
function Sidebar() {
  // Kelas gaya untuk tautan navigasi
  const dapatkanGayaTautan = ({ isActive }) => {
    const basisGaya = "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 font-medium text-sm";
    if (isActive) {
      return `${basisGaya} bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-indigo-500/20 transform scale-[1.02]`;
    }
    return `${basisGaya} text-slate-400 hover:text-white hover:bg-slate-800/50`;
  };

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 h-screen sticky top-0">
      {/* Bagian Logo */}
      <div className="p-6 border-b border-slate-800 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-bold text-white text-lg shadow-md shadow-blue-500/20">
          BZ
        </div>
        <span className="font-bold text-lg text-white tracking-wide">
          BizGoDigital
        </span>
      </div>

      {/* Menu Navigasi */}
      <nav className="flex-1 p-4 flex flex-col gap-2 mt-4">
        <NavLink to="/" className={dapatkanGayaTautan}>
          <MdDashboard className="text-xl" />
          <span>Dashboard</span>
        </NavLink>
        
        <NavLink to="/data-bisnis" className={dapatkanGayaTautan}>
          <MdStorefront className="text-xl" />
          <span>Data Bisnis</span>
        </NavLink>
        
        <NavLink to="/scraper" className={dapatkanGayaTautan}>
          <MdTerminal className="text-xl" />
          <span>Scraper Bisnis</span>
        </NavLink>
      </nav>

      {/* Catatan Kaki Sidebar */}
      <div className="p-4 border-t border-slate-800 text-center text-xs text-slate-500">
        &copy; 2026 BizGoDigital
      </div>
    </aside>
  );
}

export default Sidebar;
