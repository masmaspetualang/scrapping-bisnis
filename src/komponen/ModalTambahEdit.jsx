import React, { useState, useEffect } from 'react';
import { MdStorefront, MdClose } from 'react-icons/md';

/**
 * Komponen ModalTambahEdit untuk menambah atau memperbarui data bisnis.
 */
function ModalTambahEdit({ bisnis, onClose, onSimpan }) {
  const [nama, setNama] = useState('');
  const [owner, setOwner] = useState('');
  const [kategori, setKategori] = useState('Jasa');
  const [provinsi, setProvinsi] = useState('Jawa Timur');
  const [phone, setPhone] = useState('');
  const [instagram, setInstagram] = useState('');
  const [maps, setMaps] = useState('');
  const [websiteStatus, setWebsiteStatus] = useState('Belum Punya');
  const [pitchStatus, setPitchStatus] = useState('Belum Ditawari');

  // Load data bisnis jika dalam mode edit
  useEffect(() => {
    if (bisnis) {
      setNama(bisnis.nama || '');
      setOwner(bisnis.owner || '');
      setKategori(bisnis.kategori || 'Jasa');
      setProvinsi(bisnis.provinsi || 'Jawa Timur');
      setPhone(bisnis.phone || '');
      setInstagram(bisnis.instagram || '');
      setMaps(bisnis.maps || '');
      setWebsiteStatus(bisnis.website_status || 'Belum Punya');
      setPitchStatus(bisnis.pitch_status || 'Belum Ditawari');
    }
  }, [bisnis]);

  // Handler pengiriman form
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!nama.trim() || !provinsi.trim()) return;

    const dataBisnis = {
      id: bisnis ? bisnis.id : `biz-${Date.now()}`,
      nama,
      owner: owner || 'Pemilik Bisnis',
      kategori,
      provinsi,
      phone,
      instagram,
      maps,
      website_status: websiteStatus,
      pitch_status: pitchStatus
    };

    onSimpan(dataBisnis);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm transition-opacity duration-300">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        
        {/* Kepala Modal (Header) */}
        <div className="p-6 border-b border-slate-850 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center text-xl shadow-inner">
              <MdStorefront />
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              {bisnis ? 'Edit Data Target Bisnis' : 'Tambah Target Bisnis Baru'}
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

        {/* Form Isi Modal */}
        <form onSubmit={handleSubmit}>
          <div className="p-6 flex flex-col gap-4 max-h-[500px] overflow-y-auto custom-scrollbar text-sm">
            {/* Input Nama Bisnis */}
            <div>
              <label className="block text-slate-400 font-semibold mb-1">Nama Bisnis / Usaha *</label>
              <input 
                type="text"
                required
                placeholder="Masukkan nama tempat usaha"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 transition-all font-medium"
              />
            </div>

            {/* Grid 2 Kolom */}
            <div className="grid grid-cols-2 gap-4">
              {/* Input Pemilik */}
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Nama Pemilik</label>
                <input 
                  type="text"
                  placeholder="Nama pemilik bisnis"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 transition-all font-medium"
                />
              </div>

              {/* Pilihan Kategori */}
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Kategori Usaha</label>
                <select 
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-all font-medium"
                >
                  <option value="Kuliner">Kuliner</option>
                  <option value="Fashion">Fashion</option>
                  <option value="Jasa">Jasa</option>
                  <option value="Ritel">Ritel</option>
                  <option value="Kerajinan">Kerajinan</option>
                  <option value="Kesehatan">Kesehatan</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
            </div>

            {/* Grid 2 Kolom */}
            <div className="grid grid-cols-2 gap-4">
              {/* Pilihan Provinsi */}
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Provinsi (Wilayah) *</label>
                <select 
                  value={provinsi}
                  onChange={(e) => setProvinsi(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-all font-medium"
                >
                  <option value="Jawa Timur">Jawa Timur</option>
                  <option value="DKI Jakarta">DKI Jakarta</option>
                  <option value="Jawa Barat">Jawa Barat</option>
                  <option value="Jawa Tengah">Jawa Tengah</option>
                  <option value="Bali">Bali</option>
                  <option value="Banten">Banten</option>
                  <option value="DI Yogyakarta">DI Yogyakarta</option>
                </select>
              </div>

              {/* Input Nomor Telepon/WhatsApp */}
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Nomor WhatsApp / HP</label>
                <input 
                  type="tel"
                  placeholder="Contoh: 081234567890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 transition-all font-medium"
                />
              </div>
            </div>

            {/* Input Instagram dan Maps */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">username Instagram</label>
                <input 
                  type="text"
                  placeholder="Contoh: bakso_joko"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 transition-all font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Tautan Google Maps</label>
                <input 
                  type="url"
                  placeholder="Contoh: https://maps.google.com/..."
                  value={maps}
                  onChange={(e) => setMaps(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 transition-all font-medium"
                />
              </div>
            </div>

            {/* Status Website dan Penawaran */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Status Kesiapan Website</label>
                <select 
                  value={websiteStatus}
                  onChange={(e) => setWebsiteStatus(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-all font-medium"
                >
                  <option value="Belum Punya">Belum Punya Website</option>
                  <option value="Sudah Punya">Sudah Punya Website</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Status Penawaran Pembuatan Web</label>
                <select 
                  value={pitchStatus}
                  onChange={(e) => setPitchStatus(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-all font-medium"
                >
                  <option value="Belum Ditawari">Belum Ditawari</option>
                  <option value="Dalam Proses">Dalam Proses (Follow-up)</option>
                  <option value="Deal">Deal (Setuju Dibuatkan Web)</option>
                  <option value="Ditolak">Ditolak</option>
                </select>
              </div>
            </div>
          </div>

          {/* Kaki Modal (Buttons) */}
          <div className="p-6 bg-slate-900/50 border-t border-slate-850 flex justify-end gap-3">
            <button 
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl transition-all active:scale-[0.98]"
            >
              Batalkan
            </button>
            <button 
              type="submit"
              className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-indigo-500/10 active:scale-[0.98]"
            >
              Simpan Data
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ModalTambahEdit;
