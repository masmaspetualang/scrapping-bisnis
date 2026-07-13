import React, { useState, useEffect } from 'react';
import { MdAdd, MdBusiness, MdLanguage, MdCheckCircle, MdQueryBuilder } from 'react-icons/md';
import Swal from 'sweetalert2';
import { ambilSemuaBisnis, tambahBisnis } from '../layanan/layananBisnis';
import GrafikDonat from '../komponen/GrafikDonat';
import GrafikPai from '../komponen/GrafikPai';
import ModalTambahEdit from '../komponen/ModalTambahEdit';

/**
 * Halaman Dashboard Utama untuk memvisualisasikan analitik dan statistik data bisnis.
 */
function Dashboard() {
  const [dataBisnis, setDataBisnis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bukaModalTambah, setBukaModalTambah] = useState(false);

  // Fungsi untuk memuat semua data bisnis dari layanan
  const muatData = async () => {
    setLoading(true);
    try {
      const data = await ambilSemuaBisnis();
      setDataBisnis(data);
    } catch (error) {
      console.error("Gagal memuat data bisnis:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    muatData();
  }, []);

  // Handler untuk menyimpan bisnis baru
  const handleSimpanBisnisBaru = async (bisnisBaru) => {
    try {
      await tambahBisnis(bisnisBaru);
      setBukaModalTambah(false);
      muatData(); // Muat ulang data agar statistik terupdate
      
      Swal.fire({
        title: 'Berhasil!',
        text: 'Data target bisnis baru berhasil ditambahkan.',
        icon: 'success',
        confirmButtonColor: '#3b82f6',
        background: '#1e293b',
        color: '#fff'
      });
    } catch (error) {
      Swal.fire({
        title: 'Gagal!',
        text: 'Terjadi kesalahan saat menambahkan data.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
        background: '#1e293b',
        color: '#fff'
      });
    }
  };

  // Hitung metrik statistik
  const totalBisnis = dataBisnis.length;
  const belumPunyaWeb = dataBisnis.filter(item => item.website_status === 'Belum Punya').length;
  const jumlahDeal = dataBisnis.filter(item => item.pitch_status === 'Deal' || item.pitch_status === 'Deal (Setuju Dibuatkan Web)').length;
  const jumlahProses = dataBisnis.filter(item => item.pitch_status === 'Dalam Proses' || item.pitch_status === 'Dalam Proses (Follow-up)').length;

  return (
    <div className="flex-1 p-8 overflow-y-auto bg-slate-950 min-h-screen text-slate-100">
      {/* Bagian Atas / Kepala Halaman */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Dashboard Analisis</h1>
          <p className="text-slate-400 text-sm mt-1">
            Pemetaan dan monitoring status digitalisasi bisnis daerah
          </p>
        </div>
        <button
          onClick={() => setBukaModalTambah(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <MdAdd className="text-xl" />
          <span>Tambah Bisnis</span>
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {/* Baris 4 Kartu Statistik */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* Kartu 1: Total Bisnis */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex justify-between items-center shadow-lg transition-all hover:border-slate-700/80">
              <div>
                <span className="text-slate-400 text-xs font-semibold tracking-wider block mb-1">TOTAL BISNIS</span>
                <span className="text-3xl font-bold text-white">{totalBisnis}</span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center text-2xl shadow-inner">
                <MdBusiness />
              </div>
            </div>

            {/* Kartu 2: Belum Punya Web */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex justify-between items-center shadow-lg transition-all hover:border-slate-700/80">
              <div>
                <span className="text-slate-400 text-xs font-semibold tracking-wider block mb-1">BELUM PUNYA WEB</span>
                <span className="text-3xl font-bold text-white">{belumPunyaWeb}</span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center text-2xl shadow-inner">
                <MdLanguage />
              </div>
            </div>

            {/* Kartu 3: Status Deal */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex justify-between items-center shadow-lg transition-all hover:border-slate-700/80">
              <div>
                <span className="text-slate-400 text-xs font-semibold tracking-wider block mb-1">STATUS DEAL</span>
                <span className="text-3xl font-bold text-white">{jumlahDeal}</span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-2xl shadow-inner">
                <MdCheckCircle />
              </div>
            </div>

            {/* Kartu 4: Proses Penawaran */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex justify-between items-center shadow-lg transition-all hover:border-slate-700/80">
              <div>
                <span className="text-slate-400 text-xs font-semibold tracking-wider block mb-1">PROSES PENAWARAN</span>
                <span className="text-3xl font-bold text-white">{jumlahProses}</span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center text-2xl shadow-inner">
                <MdQueryBuilder />
              </div>
            </div>
          </div>

          {/* Baris Grafik Analisis */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <GrafikDonat data={dataBisnis} />
            <GrafikPai data={dataBisnis} />
          </div>
        </div>
      )}

      {/* Modal Tambah Target Bisnis */}
      {bukaModalTambah && (
        <ModalTambahEdit
          onClose={() => setBukaModalTambah(false)}
          onSimpan={handleSimpanBisnisBaru}
        />
      )}
    </div>
  );
}

export default Dashboard;
