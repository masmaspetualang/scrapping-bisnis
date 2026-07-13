import React from 'react';
import { MdStorefront, MdClose } from 'react-icons/md';
import { FaWhatsapp, FaInstagram, FaMapMarkerAlt } from 'react-icons/fa';

/**
 * Komponen ModalDetail untuk menampilkan detail informasi lengkap tentang suatu bisnis target.
 */
function ModalDetail({ bisnis, onClose }) {
  if (!bisnis) return null;

  // Handler untuk mengklik kontak WhatsApp
  const handleHubungiWhatsApp = () => {
    if (!bisnis.phone) return;
    // Bersihkan karakter non-digit untuk nomor telepon
    const nomorBersih = bisnis.phone.replace(/\D/g, '');
    // Gunakan tautan API WhatsApp
    const tautanWa = `https://wa.me/${nomorBersih.startsWith('0') ? '62' + nomorBersih.slice(1) : nomorBersih}`;
    window.open(tautanWa, '_blank');
  };

  // Handler untuk membuka profil Instagram
  const handleBukaInstagram = () => {
    if (!bisnis.instagram) return;
    const tautanIg = `https://instagram.com/${bisnis.instagram.replace('@', '')}`;
    window.open(tautanIg, '_blank');
  };

  // Handler untuk membuka peta Google Maps
  const handleBukaPeta = () => {
    if (!bisnis.maps) return;
    window.open(bisnis.maps, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm transition-opacity duration-300">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        
        {/* Kepala Modal (Header) */}
        <div className="p-6 border-b border-slate-850 flex items-center justify-between bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center text-xl shadow-inner">
              <MdStorefront />
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight truncate max-w-[280px]">
              {bisnis.nama}
            </h2>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-slate-800/80 p-2 rounded-xl transition-all"
            aria-label="Tutup modal"
          >
            <MdClose className="text-xl" />
          </button>
        </div>

        {/* Isi Modal (Content) */}
        <div className="p-6 flex flex-col gap-6">
          {/* Grid Informasi Umum */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm border-b border-slate-800/50 pb-6">
            <div>
              <span className="text-slate-400 text-xs font-semibold tracking-wider block mb-1">NAMA PEMILIK</span>
              <span className="text-white font-medium text-base">{bisnis.owner || 'Pemilik Bisnis'}</span>
            </div>
            <div>
              <span className="text-slate-400 text-xs font-semibold tracking-wider block mb-1">KATEGORI USAHA</span>
              <span className="text-white font-medium text-base">{bisnis.kategori || '-'}</span>
            </div>
            <div>
              <span className="text-slate-400 text-xs font-semibold tracking-wider block mb-1">WILAYAH PROVINSI</span>
              <span className="text-white font-medium text-base">{bisnis.provinsi || '-'}</span>
            </div>
            <div>
              <span className="text-slate-400 text-xs font-semibold tracking-wider block mb-1">KESIAPAN WEBSITE</span>
              {(() => {
                const status = bisnis.website_status;
                if (!status || status === 'Belum Punya') {
                  return (
                    <span className="inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/10 text-amber-450 border border-amber-500/20 mt-1">
                      Belum Punya Website
                    </span>
                  );
                }
                const isUrl = status.startsWith('http://') || status.startsWith('https://');
                return (
                  <div className="flex flex-col gap-1 items-start mt-1">
                    <span className="inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Sudah Punya Website
                    </span>
                    {isUrl && (
                      <a
                        href={status}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-400 hover:text-blue-300 hover:underline font-semibold"
                        title={status}
                      >
                        Kunjungi Situs Web
                      </a>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Bagian Status Penawaran */}
          <div className="border-b border-slate-800/50 pb-6">
            <span className="text-slate-400 text-xs font-semibold tracking-wider block mb-2">STATUS PENAWARAN PEMBUATAN WEB</span>
            <span className={`inline-flex px-4 py-1.5 rounded-xl text-sm font-semibold tracking-wide ${
              bisnis.pitch_status === 'Deal' || bisnis.pitch_status === 'Deal (Setuju Dibuatkan Web)'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : bisnis.pitch_status === 'Dalam Proses' || bisnis.pitch_status === 'Dalam Proses (Follow-up)'
                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                : bisnis.pitch_status === 'Ditolak'
                ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
            }`}>
              {bisnis.pitch_status}
            </span>
          </div>

          {/* Grid Tombol Aksi Kontak */}
          <div className="grid grid-cols-3 gap-3">
            {/* Kartu WhatsApp */}
            <div className="bg-slate-900 border border-emerald-500/20 rounded-2xl p-4 flex flex-col items-center justify-between text-center min-h-[140px] hover:bg-emerald-950/10 transition-all duration-300">
              <FaWhatsapp className="text-emerald-400 text-3xl mb-1 shrink-0" />
              <span className="text-slate-300 text-xs font-medium block">WhatsApp</span>
              <button 
                onClick={handleHubungiWhatsApp}
                disabled={!bisnis.phone}
                className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-xs rounded-xl transition-all shadow-md shadow-emerald-500/10 active:scale-[0.97] mt-3"
              >
                Hubungi
              </button>
            </div>

            {/* Kartu Instagram */}
            <div className="bg-slate-900 border border-pink-500/20 rounded-2xl p-4 flex flex-col items-center justify-between text-center min-h-[140px] hover:bg-pink-950/10 transition-all duration-300">
              <FaInstagram className="text-pink-400 text-3xl mb-1 shrink-0" />
              <span className="text-slate-300 text-xs font-medium block">Instagram</span>
              <button 
                onClick={handleBukaInstagram}
                disabled={!bisnis.instagram}
                className="w-full py-2 bg-pink-500 hover:bg-pink-600 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-xs rounded-xl transition-all shadow-md shadow-pink-500/10 active:scale-[0.97] mt-3"
              >
                Buka Profil
              </button>
            </div>

            {/* Kartu Google Maps */}
            <div className="bg-slate-900 border border-rose-500/20 rounded-2xl p-4 flex flex-col items-center justify-between text-center min-h-[140px] hover:bg-rose-950/10 transition-all duration-300">
              <FaMapMarkerAlt className="text-rose-400 text-3xl mb-1 shrink-0" />
              <span className="text-slate-300 text-xs font-medium block">Google Maps</span>
              <button 
                onClick={handleBukaPeta}
                disabled={!bisnis.maps}
                className="w-full py-2 bg-rose-500 hover:bg-rose-600 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-xs rounded-xl transition-all shadow-md shadow-rose-500/10 active:scale-[0.97] mt-3"
              >
                Buka Peta
              </button>
            </div>
          </div>
        </div>

        {/* Bagian Kaki Modal (Footer) */}
        <div className="p-4 bg-slate-900 border-t border-slate-850 flex justify-end">
          <button 
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm rounded-xl transition-all active:scale-[0.98]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalDetail;
