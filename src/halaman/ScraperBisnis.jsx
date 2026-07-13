import React, { useState, useRef, useEffect } from 'react';
import { MdTerminal, MdPlayArrow, MdHighlightOff, MdCheckCircle, MdError, MdStop, MdSettings, MdDeleteForever } from 'react-icons/md';
import { FaDatabase, FaCity, FaListUl } from 'react-icons/fa';
import Swal from 'sweetalert2';
import { mulaiScrapingLangsung, hentikanScraping, dapatkanStatusScraping, hapusSemuaBisnisAPI } from '../layanan/layananScraping';
import { ambilSemuaBisnis } from '../layanan/layananBisnis';

/**
 * Halaman ScraperBisnis
 * 
 * Terhubung ke backend Express (port 5001) untuk mengontrol proses scraping kustom
 * secara real-time dan menampilkan logs dari worker Playwright.
 */
function ScraperBisnis() {
  const [kataKunci, setKataKunci]       = useState('');
  const [provinsi, setProvinsi]         = useState('Surabaya');
  const [jumlahTarget, setJumlahTarget] = useState(5);
  const [logKonsol, setLogKonsol]       = useState(['[SISTEM] Menunggu input kata kunci untuk memulai pemindaian...']);
  const [sedangScrape, setSedangScrape] = useState(false);
  const [statusServer, setStatusServer] = useState(null); // null | 'aktif' | 'mati'
  const [engineStatus, setEngineStatus] = useState({
    status: 'idle',
    totalScraped: 0,
    currentTask: null,
    progress: {}
  });
  const [kategoriPilihan, setKategoriPilihan] = useState([]);
  const [wilayahPilihan, setWilayahPilihan] = useState([]);

  const refUjungKonsol = useRef(null);
  const refSseSource   = useRef(null); // Referensi ke EventSource untuk logs stream

  // Auto-scroll konsol ke bawah setiap ada log baru
  useEffect(() => {
    if (refUjungKonsol.current) {
      refUjungKonsol.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logKonsol]);

  // Muat status server, status scraper, dan opsi dari database saat inisialisasi
  useEffect(() => {
    cekStatusServer();
    muatStatusEngine();
    muatOpsiDatabase();

    // Polling status engine setiap 3 detik
    const intervalStatus = setInterval(() => {
      muatStatusEngine();
    }, 3000);

    return () => {
      clearInterval(intervalStatus);
      if (refSseSource.current) {
        refSseSource.current.close();
      }
    };
  }, []);

  const muatOpsiDatabase = async () => {
    try {
      const data = await ambilSemuaBisnis();
      if (data && data.length > 0) {
        const kats = Array.from(new Set(data.map(item => item.kategori).filter(p => p && p.trim() !== ''))).sort();
        const wils = Array.from(new Set(data.map(item => item.provinsi).filter(p => p && p.trim() !== ''))).sort();
        setKategoriPilihan(kats);
        setWilayahPilihan(wils);
      } else {
        setKategoriPilihan([]);
        setWilayahPilihan([]);
      }
    } catch (_) {}
  };

  // Hubungkan ulang SSE log stream jika terdeteksi scraper sedang berjalan tapi stream belum terhubung
  useEffect(() => {
    if (sedangScrape && !refSseSource.current) {
      hubungkanLogStream();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sedangScrape]);

  /**
   * Cek apakah backend server (port 5001) aktif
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
   * Mengambil status terbaru dari engine scraping
   */
  const muatStatusEngine = async () => {
    try {
      const data = await dapatkanStatusScraping();
      if (data.success) {
        setEngineStatus(data);
        setSedangScrape(data.status === 'running' || data.status === 'stopping');
        
        // Jika sedang jalan, isikan kembali input form dari progress server agar sinkron
        if (data.status === 'running' && data.progress && data.progress.keyword) {
          setKataKunci(data.progress.keyword);
          setProvinsi(data.progress.region);
          setJumlahTarget(data.progress.limit);
        }
      }
    } catch (_) {
      // Abaikan error jika backend server mati
    }
  };

  /**
   * Berlangganan ke Server-Sent Events (SSE) untuk mendapatkan log stream real-time
   */
  const hubungkanLogStream = () => {
    if (refSseSource.current) {
      refSseSource.current.close();
    }

    const eventSource = new EventSource('http://localhost:5001/scrape/stream');
    refSseSource.current = eventSource;

    eventSource.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === 'log') {
          tambahLog(payload.message);
        } else if (payload.type === 'status') {
          if (payload.status === 'idle') {
            setSedangScrape(false);
            eventSource.close();
            refSseSource.current = null;
          }
        }
      } catch (_) {
        tambahLog(event.data);
      }
    };

    eventSource.onerror = () => {
      eventSource.close();
      refSseSource.current = null;
    };
  };

  /**
   * Menambahkan log baru ke konsol log
   */
  const tambahLog = (pesan) => {
    setLogKonsol(prev => [...prev, pesan]);
  };

  /**
   * Handler untuk memulai pemindaian kustom
   */
  const handleMulaiScraping = async (e) => {
    e.preventDefault();
    if (sedangScrape || !kataKunci.trim() || !provinsi.trim()) return;

    if (statusServer === 'mati') {
      Swal.fire({
        title: 'Server Tidak Aktif!',
        html: `
          Backend server Express belum berjalan. Silakan jalankan perintah berikut di terminal:<br/><br/>
          <code style="background:#0f172a;padding:8px 12px;border-radius:8px;font-size:13px;color:#38bdf8;display:block;">
            npm run server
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
    setLogKonsol([]);
    tambahLog(`[SISTEM] Menghubungkan ke backend server Express...`);
    tambahLog(`[SISTEM] Memulai scraping: "${kataKunci}" di "${provinsi}" (Target: ${jumlahTarget} data)`);

    try {
      // Hubungkan log stream SSE terlebih dahulu
      hubungkanLogStream();
      
      // Jalankan scraper di latar belakang
      await mulaiScrapingLangsung(kataKunci, provinsi, jumlahTarget, tambahLog, refSseSource);
      
      Swal.fire({
        title: 'Proses Selesai!',
        text: 'Scraper telah menyelesaikan pencarian kustom Anda.',
        icon: 'success',
        confirmButtonColor: '#3b82f6',
        background: '#1e293b',
        color: '#fff',
      });
    } catch (error) {
      tambahLog(`[EROR] Kegagalan scraping: ${error.message}`);
      Swal.fire({
        title: 'Scraping Gagal!',
        text: error.message,
        icon: 'error',
        confirmButtonColor: '#ef4444',
        background: '#1e293b',
        color: '#fff',
      });
    } finally {
      setSedangScrape(false);
      muatStatusEngine();
      muatOpsiDatabase();
    }
  };

  /**
   * Handler untuk menghentikan pemindaian (Graceful Stop)
   */
  const handleHentikanScraping = async () => {
    try {
      tambahLog('[SISTEM] Mengirim permintaan penghentian ke backend...');
      await hentikanScraping();
      Swal.fire({
        title: 'Menghentikan Scraper...',
        text: 'Sinyal penghentian dikirim. Menunggu worker menyelesaikan tugas aktif mereka agar data tidak rusak.',
        icon: 'info',
        confirmButtonColor: '#f59e0b',
        background: '#1e293b',
        color: '#fff',
      });
    } catch (error) {
      Swal.fire({
        title: 'Gagal!',
        text: error.message,
        icon: 'error',
        confirmButtonColor: '#ef4444',
        background: '#1e293b',
        color: '#fff',
      });
    }
  };

  /**
   * Handler untuk menghapus seluruh data secara instan
   */
  const handleHapusSemuaData = async () => {
    Swal.fire({
      title: 'Apakah Anda Yakin?',
      text: 'Tindakan ini akan menghapus seluruh data bisnis dari Supabase dan LocalStorage secara instan!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#475569',
      confirmButtonText: 'Ya, Hapus Semua!',
      cancelButtonText: 'Batalkan',
      background: '#1e293b',
      color: '#fff',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await hapusSemuaBisnisAPI();
          localStorage.removeItem('data_bisnis');

          Swal.fire({
            title: 'Berhasil Dihapus!',
            text: 'Semua data telah dibersihkan secara instan.',
            icon: 'success',
            confirmButtonColor: '#3b82f6',
            background: '#1e293b',
            color: '#fff',
          });

          muatStatusEngine();
          muatOpsiDatabase();
        } catch (error) {
          Swal.fire({
            title: 'Gagal!',
            text: error.message || 'Terjadi kesalahan saat menghapus data.',
            icon: 'error',
            confirmButtonColor: '#ef4444',
            background: '#1e293b',
            color: '#fff',
          });
        }
      }
    });
  };

  /**
   * Membersihkan isi konsol log
   */
  const handleBersihkanKonsol = () => {
    setLogKonsol(['[SISTEM] Konsol dibersihkan. Menunggu aktivitas...']);
  };

  /**
   * Menentukan warna teks log berdasarkan awalan log
   */
  const warnaLog = (log) => {
    if (log.includes('[INFO]'))   return 'text-blue-400';
    if (log.includes('[SIMPAN]') || log.includes('[SUCCESS]') || log.includes('✓')) return 'text-emerald-400 font-semibold';
    if (log.includes('[ERROR]') || log.includes('[FATAL]') || log.includes('[EROR]') || log.includes('✗')) return 'text-red-400 font-semibold';
    if (log.includes('[WARN]') || log.includes('[WARN]')) return 'text-amber-400';
    if (log.includes('[WORKER]')) return 'text-violet-400';
    if (log.includes('[SKIP]'))   return 'text-slate-500 italic';
    return 'text-slate-300';
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto bg-slate-950 min-h-screen text-slate-100">
      {/* Kepala Halaman */}
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Business Scraper Panel</h1>
        <p className="text-slate-400 text-sm mt-1">
          Scraping data kustom berdasarkan kata kunci dan wilayah secara real-time
        </p>

        {/* Indikator Status Server */}
        <div className="flex items-center gap-2 mt-3">
          {statusServer === 'aktif' && (
            <span className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-3 py-1 rounded-full">
              <MdCheckCircle /> Backend Server Aktif (Port 5001)
            </span>
          )}
          {statusServer === 'mati' && (
            <span className="flex items-center gap-1.5 text-xs text-red-400 bg-red-400/10 border border-red-400/20 px-3 py-1 rounded-full">
              <MdError /> Backend Server Mati (Jalankan: <code className="bg-slate-900 px-1 rounded text-red-300">npm run server</code>)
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
            Cek Ulang
          </button>
        </div>
      </div>

      {/* Grid Konten Utama */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* ── Panel Kiri: Kontrol & Form Input ── */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col gap-5">
          <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
            <MdSettings className="text-blue-500 text-xl" />
            <span>Konfigurasi Scraper</span>
          </h2>

          <form onSubmit={handleMulaiScraping} className="flex flex-col gap-4">
            {/* Input Kata Kunci */}
            <div>
              <label className="block text-slate-400 font-semibold mb-2 text-xs uppercase tracking-wider">
                Kata Kunci Bisnis *
              </label>
              <input
                type="text"
                list="kategori-options"
                required
                disabled={sedangScrape}
                placeholder="Pilih atau ketik kategori..."
                value={kataKunci}
                onChange={(e) => setKataKunci(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder-slate-650 focus:outline-none focus:border-blue-500 disabled:opacity-50 transition-all text-sm capitalize"
              />
              <datalist id="kategori-options">
                {kategoriPilihan.map(kat => (
                  <option key={kat} value={kat} />
                ))}
                {/* Fallback Bawaan */}
                <option value="laundry" />
                <option value="coffee shop" />
                <option value="restaurant" />
                <option value="hotel" />
                <option value="manufaktur" />
                <option value="salon" />
                <option value="bengkel" />
              </datalist>
            </div>

            {/* Input Wilayah / Kota */}
            <div>
              <label className="block text-slate-400 font-semibold mb-2 text-xs uppercase tracking-wider">
                Wilayah / Kota Target *
              </label>
              <input
                type="text"
                list="wilayah-options"
                required
                disabled={sedangScrape}
                placeholder="Pilih atau ketik wilayah..."
                value={provinsi}
                onChange={(e) => setProvinsi(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder-slate-650 focus:outline-none focus:border-blue-500 disabled:opacity-50 transition-all text-sm capitalize"
              />
              <datalist id="wilayah-options">
                {wilayahPilihan.map(wil => (
                  <option key={wil} value={wil} />
                ))}
                {/* Fallback Bawaan */}
                <option value="Surabaya" />
                <option value="Malang" />
                <option value="Jakarta Pusat" />
                <option value="Jakarta Selatan" />
                <option value="Bandung" />
                <option value="Yogyakarta" />
                <option value="Medan" />
                <option value="Makassar" />
                <option value="Denpasar" />
              </datalist>
            </div>

            {/* Jumlah Target Data */}
            <div>
              <label className="block text-slate-400 font-semibold mb-2 text-xs uppercase tracking-wider">
                Jumlah Target Data (Maks 10)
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

            {/* Tombol Mulai / Stop */}
            <div className="flex flex-col gap-2 mt-2">
              {engineStatus.status === 'running' ? (
                <button
                  type="button"
                  onClick={handleHentikanScraping}
                  className="w-full py-3.5 bg-gradient-to-r from-amber-600 to-red-600 hover:from-amber-500 hover:to-red-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-red-950/20 transition-all active:scale-[0.99]"
                >
                  <MdStop className="text-xl" />
                  <span>Hentikan Pemindaian</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={statusServer === 'mati' || engineStatus.status === 'stopping' || !kataKunci.trim()}
                  className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:from-slate-800 disabled:to-slate-800 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/10 disabled:shadow-none transition-all active:scale-[0.99] disabled:cursor-not-allowed"
                >
                  <MdPlayArrow className="text-xl" />
                  <span>Mulai Pemindaian</span>
                </button>
              )}
            </div>
          </form>

          {/* Indikator Status Engine */}
          <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-4 flex flex-col gap-3 mt-1">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-450 font-bold uppercase tracking-wider">Status Mesin Scraper</span>
              <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                engineStatus.status === 'running' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' :
                engineStatus.status === 'stopping' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25' :
                'bg-slate-800 text-slate-400'
              }`}>
                {engineStatus.status === 'running' ? 'BERJALAN' :
                 engineStatus.status === 'stopping' ? 'MENGHENTIKAN' :
                 'NONAKTIF'}
              </span>
            </div>

            <div className="h-[1px] bg-slate-900 w-full" />

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Total Scraping Sesi Ini:</span>
              <span className="text-white font-bold font-mono">{engineStatus.totalScraped}</span>
            </div>

            {engineStatus.currentTask && (
              <div className="bg-blue-950/20 border border-blue-900/30 rounded-xl p-3 text-[11px] text-blue-300 flex flex-col gap-1.5 mt-1">
                <span className="text-slate-400 text-[9px] uppercase font-bold tracking-wider">Sedang Diproses:</span>
                <div className="flex items-center gap-1.5 font-medium">
                  <FaCity className="text-blue-400" />
                  <span>{engineStatus.currentTask.region}</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium">
                  <FaListUl className="text-blue-400" />
                  <span>Kata Kunci: <strong className="text-white capitalize">{engineStatus.currentTask.keyword}</strong></span>
                </div>
              </div>
            )}
          </div>

          {/* Tombol Hapus Semua Data */}
          <button
            type="button"
            disabled={sedangScrape}
            onClick={handleHapusSemuaData}
            className="w-full py-3 border border-red-500/20 hover:border-red-500/50 bg-red-500/5 hover:bg-red-500/10 disabled:opacity-40 disabled:cursor-not-allowed text-red-400 hover:text-red-300 font-bold rounded-xl flex items-center justify-center gap-2 transition-all mt-auto"
          >
            <MdDeleteForever className="text-xl" />
            <span>Hapus Semua Data</span>
          </button>
        </div>

        {/* ── Panel Kanan: Konsol Log Real-Time ── */}
        <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col gap-4 h-[580px]">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <MdTerminal className="text-xl text-blue-500" />
              <h2 className="text-lg font-bold text-white">Konsol Output Real-Time</h2>
              {sedangScrape && (
                <span className="flex items-center gap-1.5 text-xs text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2 py-0.5 rounded-full">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  Aktif...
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
          <div className="flex-1 bg-slate-950 rounded-2xl p-4 font-mono text-[11px] overflow-y-auto border border-slate-800/50 flex flex-col gap-1.5 shadow-inner leading-relaxed">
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
            <span>Sumber: Google Maps → Playwright Chromium Engine → Supabase</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ScraperBisnis;
