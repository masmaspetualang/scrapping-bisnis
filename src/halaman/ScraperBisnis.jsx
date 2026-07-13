import React, { useState, useRef, useEffect } from 'react';
import { MdTerminal, MdPlayArrow, MdHighlightOff, MdCheckCircle, MdError } from 'react-icons/md';
import { FaDatabase } from 'react-icons/fa';
import Swal from 'sweetalert2';
import { mulaiScrapingLangsung } from '../layanan/layananScraping';

/**
 * Halaman ScraperBisnis
 * 
 * Terhubung ke backend Express (port 5001) via Server-Sent Events (SSE)
 * untuk menjalankan Playwright secara nyata dan menampilkan log secara real-time.
 */
function ScraperBisnis() {
  const [kataKunci, setKataKunci]       = useState('');
  const [provinsi, setProvinsi]         = useState('Jawa Timur');
  const [jumlahTarget, setJumlahTarget] = useState(5);
  const [logKonsol, setLogKonsol]       = useState(['[SISTEM] Menunggu input kata kunci untuk memulai pemindaian...']);
  const [sedangScrape, setSedangScrape] = useState(false);
  const [statusServer, setStatusServer] = useState(null); // null | 'aktif' | 'mati'

  const refUjungKonsol = useRef(null);
  const refSseSource   = useRef(null); // Referensi ke EventSource untuk cleanup

  // Auto-scroll konsol ke bawah setiap ada log baru
  useEffect(() => {
    if (refUjungKonsol.current) {
      refUjungKonsol.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logKonsol]);

  // Cek status server saat komponen pertama kali dimuat
  useEffect(() => {
    cekStatusServer();
    return () => {
      // Tutup SSE connection jika komponen di-unmount saat scraping berlangsung
      if (refSseSource.current) refSseSource.current.abort();
    };
  }, []);

  /**
   * Cek apakah backend server (port 5001) sedang aktif
   */
  const cekStatusServer = async () => {
    try {
      const res = await fetch('http://localhost:5001/api/health', { signal: AbortSignal.timeout(3000) });
      if (res.ok) {
        setStatusServer('aktif');
      } else {
        setStatusServer('mati');
      }
    } catch (_) {
      setStatusServer('mati');
    }
  };

  /**
   * Menambahkan baris baru ke konsol log
   */
  const tambahLog = (pesan) => {
    setLogKonsol(prev => [...prev, pesan]);
  };

  /**
   * Memformat kata kunci dengan menggabungkan input pengguna dan provinsi terpilih
   */
  const kataKunciLengkap = `${kataKunci.trim()} ${provinsi}`;

  /**
   * Handler utama: memulai proses scraping via backend SSE
   */
  const handleMulaiScraping = async (e) => {
    e.preventDefault();
    if (!kataKunci.trim() || sedangScrape) return;

    // Peringatan jika server tidak aktif
    if (statusServer === 'mati') {
      Swal.fire({
        title: 'Server Tidak Aktif!',
        html: `
          Backend server belum berjalan. Jalankan terlebih dahulu:<br/><br/>
          <code style="background:#0f172a;padding:8px 12px;border-radius:8px;font-size:13px;">
            cd backend && npm install && node server.js
          </code>
        `,
        icon: 'error',
        confirmButtonColor: '#ef4444',
        background: '#1e293b',
        color: '#fff',
      });
      return;
    }

    setSedangScrape(true);
    setLogKonsol([]); // Kosongkan konsol untuk pemindaian baru
    tambahLog(`[SISTEM] Menghubungkan ke backend server...`);
    tambahLog(`[SISTEM] Kata kunci: "${kataKunciLengkap}" | Target: ${jumlahTarget} data`);

    try {
      const hasilScraping = await mulaiScrapingLangsung(
        kataKunciLengkap,
        jumlahTarget,
        tambahLog, // Callback untuk streaming log
        refSseSource
      );

      Swal.fire({
        title: 'Pemindaian Selesai!',
        text: `Berhasil mengekstrak ${hasilScraping.length} bisnis dan menyimpannya ke Supabase.`,
        icon: 'success',
        confirmButtonColor: '#3b82f6',
        background: '#1e293b',
        color: '#fff',
      });

      setKataKunci('');
    } catch (error) {
      tambahLog(`[EROR] Proses pemindaian dihentikan: ${error.message}`);
      Swal.fire({
        title: 'Pemindaian Gagal!',
        text: error.message || 'Terjadi kesalahan saat pemindaian.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
        background: '#1e293b',
        color: '#fff',
      });
    } finally {
      setSedangScrape(false);
    }
  };

  /**
   * Membersihkan isi konsol log
   */
  const handleBersihkanKonsol = () => {
    setLogKonsol(['[SISTEM] Konsol dibersihkan. Menunggu input kata kunci...']);
  };

  /**
   * Menentukan warna teks log berdasarkan prefiks
   */
  const warnaLog = (log) => {
    if (log.startsWith('[SISTEM]'))   return 'text-blue-400';
    if (log.startsWith('[SELESAI]') || log.startsWith('  ✓') || log.startsWith('[DB] ✓')) return 'text-emerald-400 font-semibold';
    if (log.startsWith('[EROR]') || log.startsWith('[ERROR') || log.startsWith('[FATAL')) return 'text-red-400 font-semibold';
    if (log.startsWith('[PERINGATAN]') || log.startsWith('[WARN]')) return 'text-amber-400';
    if (log.startsWith('[MAPS]'))     return 'text-cyan-400';
    if (log.startsWith('[SEARCH]') || log.startsWith('  [SEARCH]')) return 'text-violet-400';
    if (log.startsWith('[WEBSITE]') || log.startsWith('  [WEBSITE]')) return 'text-pink-400';
    if (log.startsWith('[DB]') || log.startsWith('[TAHAP'))       return 'text-indigo-400';
    if (log.startsWith('    '))       return 'text-slate-300 pl-4 text-xs';
    return 'text-slate-300';
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto bg-slate-950 min-h-screen text-slate-100">
      {/* Kepala Halaman */}
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Scraper Pencarian Bisnis</h1>
        <p className="text-slate-400 text-sm mt-1">
          Temukan bisnis potensial secara otomatis dari Google Maps &amp; Google Search
        </p>
        {/* Indikator Status Server */}
        <div className="flex items-center gap-2 mt-3">
          {statusServer === 'aktif' && (
            <span className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-3 py-1 rounded-full">
              <MdCheckCircle /> Backend server aktif (port 5001)
            </span>
          )}
          {statusServer === 'mati' && (
            <span className="flex items-center gap-1.5 text-xs text-red-400 bg-red-400/10 border border-red-400/20 px-3 py-1 rounded-full">
              <MdError /> Backend server tidak aktif &mdash; jalankan: <code className="bg-slate-900 px-1 rounded">node backend/server.js</code>
            </span>
          )}
          {statusServer === null && (
            <span className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-800 px-3 py-1 rounded-full">
              <div className="w-2 h-2 rounded-full bg-slate-500 animate-pulse" />
              Mengecek server...
            </span>
          )}
          <button
            onClick={cekStatusServer}
            className="text-xs text-slate-500 hover:text-slate-300 transition-colors underline"
          >
            Cek ulang
          </button>
        </div>
      </div>

      {/* Grid 2 Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* ── Panel Kiri: Konfigurasi ── */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col gap-5">
          <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
            Konfigurasi Pemindai
          </h2>

          <form onSubmit={handleMulaiScraping} className="flex flex-col gap-5 flex-1">

            {/* Input Kata Kunci */}
            <div>
              <label className="block text-slate-400 font-semibold mb-2 text-sm">
                Kata Kunci Usaha *
              </label>
              <input
                type="text"
                required
                disabled={sedangScrape}
                placeholder="Contoh: Laundry, Coffee Shop, Salon"
                value={kataKunci}
                onChange={(e) => setKataKunci(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 disabled:opacity-50 transition-all text-sm"
              />
            </div>

            {/* Pilihan Provinsi */}
            <div>
              <label className="block text-slate-400 font-semibold mb-2 text-sm">
                Wilayah Provinsi *
              </label>
              <select
                value={provinsi}
                disabled={sedangScrape}
                onChange={(e) => setProvinsi(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-blue-500 disabled:opacity-50 transition-all text-sm"
              >
                <option value="Jawa Timur">Jawa Timur</option>
                <option value="DKI Jakarta">DKI Jakarta</option>
                <option value="Jawa Barat">Jawa Barat</option>
                <option value="Jawa Tengah">Jawa Tengah</option>
                <option value="DI Yogyakarta">DI Yogyakarta</option>
                <option value="Bali">Bali</option>
                <option value="Banten">Banten</option>
                <option value="Sumatera Utara">Sumatera Utara</option>
                <option value="Sulawesi Selatan">Sulawesi Selatan</option>
                <option value="Kalimantan Timur">Kalimantan Timur</option>
              </select>
            </div>

            {/* Jumlah Target Data */}
            <div>
              <label className="block text-slate-400 font-semibold mb-2 text-sm">
                Jumlah Data (maks 10)
              </label>
              <input
                type="number"
                min={1}
                max={10}
                disabled={sedangScrape}
                value={jumlahTarget}
                onChange={(e) => setJumlahTarget(Math.min(10, Math.max(1, parseInt(e.target.value) || 1)))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 disabled:opacity-50 transition-all text-sm"
              />
            </div>

            {/* Pratinjau query */}
            {kataKunci && (
              <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl px-4 py-3 text-xs text-slate-400">
                <span className="text-slate-500">Query Google Maps:</span>{' '}
                <span className="text-white font-mono">"{kataKunciLengkap}"</span>
              </div>
            )}

            {/* Tombol Mulai */}
            <button
              type="submit"
              disabled={sedangScrape || !kataKunci.trim() || statusServer === 'mati'}
              className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:from-slate-800 disabled:to-slate-800 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/10 disabled:shadow-none transition-all active:scale-[0.99] disabled:cursor-not-allowed mt-auto"
            >
              {sedangScrape ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white" />
                  <span>Sedang Memindai...</span>
                </>
              ) : (
                <>
                  <MdPlayArrow className="text-xl" />
                  <span>Mulai Pemindaian (Scrape)</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* ── Panel Kanan: Konsol Log ── */}
        <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col gap-4 h-[560px]">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <MdTerminal className="text-xl text-blue-500" />
              <h2 className="text-lg font-bold text-white">Konsol Output Real-Time</h2>
              {sedangScrape && (
                <span className="flex items-center gap-1.5 text-xs text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2 py-0.5 rounded-full">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  Berjalan...
                </span>
              )}
            </div>
            <button
              onClick={handleBersihkanKonsol}
              disabled={sedangScrape}
              className="flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1.5 rounded-lg transition-all"
            >
              <MdHighlightOff className="text-sm" />
              <span>Bersihkan</span>
            </button>
          </div>

          {/* Area Log Terminal */}
          <div className="flex-1 bg-slate-950 rounded-2xl p-4 font-mono text-xs overflow-y-auto border border-slate-800/50 flex flex-col gap-1.5 shadow-inner leading-relaxed">
            {logKonsol.map((log, idx) => (
              <div key={idx} className={`${warnaLog(log)} transition-all`}>
                <span className="text-slate-600 select-none mr-2">&gt;</span>
                {log}
              </div>
            ))}
            {sedangScrape && (
              <div className="flex items-center gap-1.5 text-slate-500 mt-1">
                <span className="text-slate-600">&gt;</span>
                <span className="animate-pulse">&#9646;</span>
              </div>
            )}
            <div ref={refUjungKonsol} />
          </div>

          {/* Footer Keterangan Sumber */}
          <div className="flex items-center gap-3 text-xs text-slate-600 pt-1 border-t border-slate-800">
            <FaDatabase />
            <span>Sumber: Google Maps + Google Search + Knowledge Panel + Website Bisnis → Supabase</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ScraperBisnis;
