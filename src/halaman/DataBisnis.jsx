import React, { useState, useEffect } from 'react';
import { MdAdd, MdSearch, MdVisibility, MdDelete, MdDeleteForever } from 'react-icons/md';
import { FaWhatsapp, FaInstagram, FaMapMarkerAlt, FaSlash } from 'react-icons/fa';
import Swal from 'sweetalert2';
import { 
  ambilSemuaBisnis, 
  tambahBisnis, 
  perbaruiBisnis, 
  hapusBisnis,
  hapusSemuaBisnis
} from '../layanan/layananBisnis';
import ModalDetail from '../komponen/ModalDetail';
import ModalTambahEdit from '../komponen/ModalTambahEdit';

/**
 * Halaman DataBisnis untuk mengelola dan memfilter daftar target bisnis.
 */
function DataBisnis() {
  const [dataBisnis, setDataBisnis] = useState([]);
  const [loading, setLoading] = useState(true);

  // State untuk pencarian dan pemfilteran
  const [pencarian, setPencarian] = useState('');
  const [filterProvinsi, setFilterProvinsi] = useState('Semua Provinsi');
  const [filterKategori, setFilterKategori] = useState('Semua Kategori');
  const [filterWebsite, setFilterWebsite] = useState('Status Website (Semua)');
  const [filterPenawaran, setFilterPenawaran] = useState('Status Penawaran (Semua)');

  // State untuk modal
  const [bisnisTerpilih, setBisnisTerpilih] = useState(null);
  const [bukaModalDetail, setBukaModalDetail] = useState(false);
  const [bukaModalTambahEdit, setBukaModalTambahEdit] = useState(false);
  const [modeEdit, setModeEdit] = useState(false);

  // Dapatkan daftar provinsi unik yang ada di database (hanya yang pernah di-scrape/ditambahkan)
  const provinsiTersedia = Array.from(
    new Set(
      dataBisnis
        .map(item => item.provinsi)
        .filter(p => p && p.trim() !== '')
    )
  ).sort();

  // Dapatkan daftar kategori unik berdasarkan provinsi yang dipilih
  const kategoriTersedia = Array.from(
    new Set(
      dataBisnis
        .filter(item => filterProvinsi === 'Semua Provinsi' || item.provinsi === filterProvinsi)
        .map(item => item.kategori)
        .filter(k => k && k.trim() !== '')
    )
  ).sort();

  // Fungsi untuk memuat semua data bisnis
  const muatData = async () => {
    setLoading(true);
    try {
      const data = await ambilSemuaBisnis();
      setDataBisnis(data);
    } catch (error) {
      console.error("Gagal memuat data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    muatData();
  }, []);

  // Validasi filter kategori jika provinsi berubah agar tidak stuck pada kategori yang tidak ada
  useEffect(() => {
    if (filterProvinsi !== 'Semua Provinsi') {
      const match = dataBisnis.filter(item => item.provinsi === filterProvinsi);
      const categories = Array.from(new Set(match.map(item => item.kategori).filter(Boolean)));
      if (filterKategori !== 'Semua Kategori' && !categories.includes(filterKategori)) {
        setFilterKategori('Semua Kategori');
      }
    }
  }, [filterProvinsi, dataBisnis, filterKategori]);

  // Handler untuk menyimpan data (tambah baru atau edit)
  const handleSimpanData = async (dataForm) => {
    try {
      if (modeEdit) {
        await perbaruiBisnis(dataForm.id, dataForm);
        Swal.fire({
          title: 'Berhasil!',
          text: 'Data bisnis berhasil diperbarui.',
          icon: 'success',
          confirmButtonColor: '#3b82f6',
          background: '#1e293b',
          color: '#fff'
        });
      } else {
        await tambahBisnis(dataForm);
        Swal.fire({
          title: 'Berhasil!',
          text: 'Data target bisnis baru berhasil ditambahkan.',
          icon: 'success',
          confirmButtonColor: '#3b82f6',
          background: '#1e293b',
          color: '#fff'
        });
      }
      setBukaModalTambahEdit(false);
      muatData();
    } catch (error) {
      Swal.fire({
        title: 'Gagal!',
        text: 'Terjadi kesalahan saat menyimpan data.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
        background: '#1e293b',
        color: '#fff'
      });
    }
  };

  // Handler untuk mengubah status penawaran secara langsung di tabel
  const handleUbahStatusPenawaran = async (id, statusBaru) => {
    try {
      await perbaruiBisnis(id, { pitch_status: statusBaru });
      
      // Update state lokal untuk performa instan tanpa loading spinner penuh
      setDataBisnis(prev => prev.map(item => item.id === id ? { ...item, pitch_status: statusBaru } : item));
      
      Swal.fire({
        title: 'Status Diperbarui!',
        text: `Status penawaran berhasil diubah menjadi: ${statusBaru}`,
        icon: 'success',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        background: '#1e293b',
        color: '#fff'
      });
    } catch (error) {
      Swal.fire({
        title: 'Gagal!',
        text: 'Gagal memperbarui status penawaran.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
        background: '#1e293b',
        color: '#fff'
      });
    }
  };

  // Handler untuk menghapus seluruh data bisnis secara instan
  const handleHapusSemuaData = async () => {
    Swal.fire({
      title: 'Apakah Anda yakin?',
      text: 'Tindakan ini akan menghapus seluruh data target bisnis dari database dan LocalStorage secara permanen!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#475569',
      confirmButtonText: 'Ya, Hapus Semua!',
      cancelButtonText: 'Batalkan',
      background: '#1e293b',
      color: '#fff'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await hapusSemuaBisnis();
          Swal.fire({
            title: 'Berhasil!',
            text: 'Seluruh data bisnis telah berhasil dihapus.',
            icon: 'success',
            confirmButtonColor: '#3b82f6',
            background: '#1e293b',
            color: '#fff'
          });
          muatData();
        } catch (error) {
          Swal.fire({
            title: 'Gagal!',
            text: error.message || 'Terjadi kesalahan saat menghapus data.',
            icon: 'error',
            confirmButtonColor: '#ef4444',
            background: '#1e293b',
            color: '#fff'
          });
        }
      }
    });
  };

  // Handler untuk menghapus data bisnis
  const handleHapusBisnis = async (id, nama) => {
    Swal.fire({
      title: 'Apakah Anda yakin?',
      text: `Anda akan menghapus data bisnis "${nama}" secara permanen!`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#475569',
      confirmButtonText: 'Ya, Hapus!',
      cancelButtonText: 'Batalkan',
      background: '#1e293b',
      color: '#fff'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await hapusBisnis(id);
          Swal.fire({
            title: 'Terhapus!',
            text: 'Data bisnis berhasil dihapus.',
            icon: 'success',
            confirmButtonColor: '#3b82f6',
            background: '#1e293b',
            color: '#fff'
          });
          muatData();
        } catch (error) {
          Swal.fire({
            title: 'Gagal!',
            text: 'Gagal menghapus data.',
            icon: 'error',
            confirmButtonColor: '#ef4444',
            background: '#1e293b',
            color: '#fff'
          });
        }
      }
    });
  };

  // Handler untuk mengklik ikon kontak WhatsApp
  const handleKlikWa = (phone) => {
    if (!phone) return;
    const nomorBersih = phone.replace(/\D/g, '');
    const url = `https://wa.me/${nomorBersih.startsWith('0') ? '62' + nomorBersih.slice(1) : nomorBersih}`;
    window.open(url, '_blank');
  };

  // Handler untuk mengklik ikon Instagram
  const handleKlikIg = (ig) => {
    if (!ig) return;
    const url = `https://instagram.com/${ig.replace('@', '')}`;
    window.open(url, '_blank');
  };

  // Filter logika untuk menyaring data bisnis di tabel
  const dataTerfilter = dataBisnis.filter(item => {
    // Saring berdasarkan pencarian (nama bisnis atau nama pemilik)
    const cocokPencarian = 
      item.nama.toLowerCase().includes(pencarian.toLowerCase()) || 
      (item.owner && item.owner.toLowerCase().includes(pencarian.toLowerCase()));

    // Saring berdasarkan provinsi
    const cocokProvinsi = 
      filterProvinsi === 'Semua Provinsi' || 
      item.provinsi === filterProvinsi;

    // Saring berdasarkan kategori
    const cocokKategori = 
      filterKategori === 'Semua Kategori' || 
      item.kategori === filterKategori;

    // Saring berdasarkan status website
    const cocokWebsite = 
      filterWebsite === 'Status Website (Semua)' || 
      (filterWebsite === 'Belum Punya' && item.website_status === 'Belum Punya') ||
      (filterWebsite === 'Sudah Punya' && item.website_status === 'Sudah Punya');

    // Saring berdasarkan status penawaran
    const cocokPenawaran = 
      filterPenawaran === 'Status Penawaran (Semua)' || 
      (filterPenawaran === 'Belum Ditawari' && (item.pitch_status === 'Belum Ditawari' || !item.pitch_status)) ||
      (filterPenawaran === 'Dalam Proses' && (item.pitch_status === 'Dalam Proses' || item.pitch_status === 'Dalam Proses (Follow-up)')) ||
      (filterPenawaran === 'Deal' && (item.pitch_status === 'Deal' || item.pitch_status === 'Deal (Setuju Dibuatkan Web)')) ||
      (filterPenawaran === 'Ditolak' && item.pitch_status === 'Ditolak');

    return cocokPencarian && cocokProvinsi && cocokKategori && cocokWebsite && cocokPenawaran;
  });

  return (
    <div className="flex-1 p-8 overflow-y-auto bg-slate-950 min-h-screen text-slate-100">
      {/* Kepala Halaman */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Data Target Bisnis</h1>
          <p className="text-slate-400 text-sm mt-1">
            Kelola data bisnis/usaha, ubah status penawaran web dan lakukan pemfilteran
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleHapusSemuaData}
            className="flex items-center gap-2 px-5 py-2.5 bg-red-600/10 hover:bg-red-600/20 border border-red-500/25 hover:border-red-500/55 text-red-400 font-semibold rounded-xl shadow-lg transition-all active:scale-[0.98]"
          >
            <MdDeleteForever className="text-xl" />
            <span>Hapus Semua</span>
          </button>
          
          <button
            onClick={() => {
              setModeEdit(false);
              setBisnisTerpilih(null);
              setBukaModalTambahEdit(true);
            }}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <MdAdd className="text-xl" />
            <span>Tambah Bisnis</span>
          </button>
        </div>
      </div>

      {/* Kontainer Daftar Target Bisnis */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col gap-6">
        <h2 className="text-lg font-bold text-white">Daftar Target Bisnis/Usaha</h2>

        {/* Panel Saringan (Filters) */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-sm">
          {/* Kolom Input Cari */}
          <div className="relative md:col-span-1">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
              <MdSearch className="text-xl" />
            </span>
            <input 
              type="text" 
              placeholder="Cari nama bisnis atau pemilik..."
              value={pencarian}
              onChange={(e) => setPencarian(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-11 pr-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 transition-all"
            />
          </div>

          {/* Saringan Provinsi */}
          <select 
            value={filterProvinsi}
            onChange={(e) => setFilterProvinsi(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 focus:outline-none focus:border-blue-500 transition-all capitalize"
          >
            <option value="Semua Provinsi">Semua Provinsi</option>
            {provinsiTersedia.map(prov => (
              <option key={prov} value={prov}>{prov}</option>
            ))}
          </select>

          {/* Saringan Kategori */}
          <select 
            value={filterKategori}
            onChange={(e) => setFilterKategori(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 focus:outline-none focus:border-blue-500 transition-all capitalize"
          >
            <option value="Semua Kategori">Semua Kategori</option>
            {kategoriTersedia.map(kat => (
              <option key={kat} value={kat}>{kat}</option>
            ))}
          </select>

          {/* Saringan Status Website */}
          <select 
            value={filterWebsite}
            onChange={(e) => setFilterWebsite(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 focus:outline-none focus:border-blue-500 transition-all"
          >
            <option value="Status Website (Semua)">Status Website (Semua)</option>
            <option value="Belum Punya">Belum Punya Website</option>
            <option value="Sudah Punya">Sudah Punya Website</option>
          </select>

          {/* Saringan Status Penawaran */}
          <select 
            value={filterPenawaran}
            onChange={(e) => setFilterPenawaran(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 focus:outline-none focus:border-blue-500 transition-all"
          >
            <option value="Status Penawaran (Semua)">Status Penawaran (Semua)</option>
            <option value="Belum Ditawari">Belum Ditawari</option>
            <option value="Dalam Proses">Dalam Proses</option>
            <option value="Deal">Deal</option>
            <option value="Ditolak">Ditolak</option>
          </select>
        </div>

        {/* Tabel Data Bisnis */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-800">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <th className="p-4">NAMA BISNIS</th>
                  <th className="p-4">PEMILIK</th>
                  <th className="p-4">KATEGORI</th>
                  <th className="p-4">PROVINSI</th>
                  <th className="p-4">KONTAK</th>
                  <th className="p-4">STATUS WEB</th>
                  <th className="p-4">PENAWARAN</th>
                  <th className="p-4 text-center">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850">
                {dataTerfilter.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="p-8 text-center text-slate-500">
                      Tidak ada data bisnis yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                ) : (
                  dataTerfilter.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-800/20 transition-all">
                      {/* Nama Bisnis */}
                      <td className="p-4 font-bold text-white max-w-[200px] truncate">
                        {item.nama}
                      </td>
                      
                      {/* Pemilik */}
                      <td className="p-4 text-slate-300 font-medium">
                        {item.owner || 'Pemilik Bisnis'}
                      </td>
                      
                      {/* Kategori */}
                      <td className="p-4 text-slate-350">
                        {item.kategori}
                      </td>
                      
                      {/* Provinsi */}
                      <td className="p-4 text-slate-350">
                        {item.provinsi}
                      </td>
                      
                      {/* Kontak WhatsApp, Instagram, Maps */}
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {/* WhatsApp */}
                          <button
                            onClick={() => handleKlikWa(item.phone)}
                            disabled={!item.phone}
                            className={`p-1.5 rounded-lg transition-all ${
                              item.phone 
                                ? 'text-emerald-450 hover:bg-emerald-500/10' 
                                : 'text-slate-700 cursor-not-allowed'
                            }`}
                            title={item.phone ? `Hubungi WA: ${item.phone}` : 'Kontak WA tidak tersedia'}
                          >
                            <FaWhatsapp className="text-lg" />
                          </button>
                          
                          {/* Instagram */}
                          <button
                            onClick={() => handleKlikIg(item.instagram)}
                            disabled={!item.instagram}
                            className={`p-1.5 rounded-lg transition-all relative ${
                              item.instagram 
                                ? 'text-pink-450 hover:bg-pink-500/10' 
                                : 'text-slate-700 cursor-not-allowed'
                            }`}
                            title={item.instagram ? `Buka IG: @${item.instagram}` : 'Instagram tidak tersedia'}
                          >
                            <FaInstagram className="text-lg" />
                            {!item.instagram && (
                              <span className="absolute inset-0 flex items-center justify-center text-[10px] text-red-500 font-bold">
                                <FaSlash className="scale-75" />
                              </span>
                            )}
                          </button>
                          
                          {/* Google Maps Link */}
                          <a
                            href={item.maps}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`p-1.5 rounded-lg transition-all ${
                              item.maps 
                                ? 'text-rose-450 hover:bg-rose-500/10' 
                                : 'text-slate-700 pointer-events-none'
                            }`}
                            title="Buka lokasi di Google Maps"
                          >
                            <FaMapMarkerAlt className="text-lg" />
                          </a>
                        </div>
                      </td>
                      
                      {/* Status Web */}
                      <td className="p-4">
                        {(() => {
                          const status = item.website_status;
                          if (!status || status === 'Belum Punya') {
                            return (
                              <span className="inline-flex px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-amber-500/10 text-amber-450 border border-amber-500/20">
                                Belum Punya
                              </span>
                            );
                          }
                          const isUrl = status.startsWith('http://') || status.startsWith('https://');
                          return (
                            <div className="flex flex-col gap-1 items-start">
                              <span className="inline-flex px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                Sudah Punya
                              </span>
                              {isUrl && (
                                <a
                                  href={status}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] text-blue-400 hover:text-blue-300 hover:underline font-semibold"
                                  title={status}
                                >
                                  Kunjungi Web
                                </a>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      
                      {/* Penawaran (Dropdown Inline untuk Kemudahan Edit) */}
                      <td className="p-4">
                        <select
                          value={item.pitch_status || 'Belum Ditawari'}
                          onChange={(e) => handleUbahStatusPenawaran(item.id, e.target.value)}
                          className={`bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:border-blue-500 cursor-pointer ${
                            item.pitch_status === 'Deal' || item.pitch_status === 'Deal (Setuju Dibuatkan Web)'
                              ? 'text-emerald-400'
                              : item.pitch_status === 'Dalam Proses' || item.pitch_status === 'Dalam Proses (Follow-up)'
                              ? 'text-blue-400'
                              : item.pitch_status === 'Ditolak'
                              ? 'text-red-400'
                              : 'text-slate-400'
                          }`}
                        >
                          <option value="Belum Ditawari">Belum Ditawari</option>
                          <option value="Dalam Proses">Dalam Proses</option>
                          <option value="Deal">Deal</option>
                          <option value="Ditolak">Ditolak</option>
                        </select>
                      </td>
                      
                      {/* Tombol Aksi */}
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => {
                              setBisnisTerpilih(item);
                              setBukaModalDetail(true);
                            }}
                            className="p-1.5 text-indigo-400 hover:text-white hover:bg-indigo-500/10 rounded-lg transition-all"
                            title="Lihat Detail Lengkap"
                          >
                            <MdVisibility className="text-lg" />
                          </button>
                          

                          
                          <button
                            onClick={() => handleHapusBisnis(item.id, item.nama)}
                            className="p-1.5 text-rose-500 hover:text-white hover:bg-rose-500/10 rounded-lg transition-all"
                            title="Hapus Data Bisnis"
                          >
                            <MdDelete className="text-lg" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Detail Bisnis */}
      {bukaModalDetail && (
        <ModalDetail
          bisnis={bisnisTerpilih}
          onClose={() => {
            setBukaModalDetail(false);
            setBisnisTerpilih(null);
          }}
        />
      )}

      {/* Modal Tambah/Edit Bisnis */}
      {bukaModalTambahEdit && (
        <ModalTambahEdit
          bisnis={bisnisTerpilih}
          onClose={() => {
            setBukaModalTambahEdit(false);
            setBisnisTerpilih(null);
          }}
          onSimpan={handleSimpanData}
        />
      )}
    </div>
  );
}

export default DataBisnis;
