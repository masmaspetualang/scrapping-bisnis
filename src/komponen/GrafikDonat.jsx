import React from 'react';

/**
 * Komponen Grafik Donat SVG murni untuk status penawaran web.
 */
function GrafikDonat({ data }) {
  // Hitung jumlah untuk setiap status penawaran
  const hitungStatus = {
    "Belum Ditawari": 0,
    "Dalam Proses": 0,
    "Deal": 0,
    "Ditolak": 0
  };

  data.forEach(item => {
    // Normalisasi string jika diperlukan (misal: "Dalam Proses (Follow-up)" -> "Dalam Proses")
    let status = item.pitch_status;
    if (status && status.includes("Dalam Proses")) {
      status = "Dalam Proses";
    } else if (status && status.includes("Deal")) {
      status = "Deal";
    }

    if (hitungStatus[status] !== undefined) {
      hitungStatus[status]++;
    } else {
      // Masuk ke default jika tidak cocok
      hitungStatus["Belum Ditawari"]++;
    }
  });

  const total = Object.values(hitungStatus).reduce((a, b) => a + b, 0);

  // Konfigurasi segmen lingkaran
  const radius = 60;
  const keliling = 2 * Math.PI * radius; // Sekitar 376.99
  let akumulasiPersen = 0;

  // Warna segmen
  const warna = {
    "Belum Ditawari": "#94a3b8", // Abu-abu
    "Dalam Proses": "#3b82f6",   // Biru
    "Deal": "#10b981",           // Hijau
    "Ditolak": "#ef4444"          // Merah
  };

  // Bangun segmen untuk SVG
  const segmen = Object.keys(hitungStatus).map(kategori => {
    const nilai = hitungStatus[kategori];
    const persen = total > 0 ? nilai / total : 0;
    const ukuranStroke = persen * keliling;
    const offsetStroke = keliling - (akumulasiPersen * keliling);
    
    // Simpan akumulasi untuk segmen berikutnya
    akumulasiPersen += persen;

    return {
      kategori,
      nilai,
      persen: Math.round(persen * 100),
      ukuranStroke,
      offsetStroke,
      warna: warna[kategori]
    };
  });

  return (
    <div className="bg-slate-800/40 backdrop-blur-md p-6 rounded-2xl border border-slate-700/50 flex flex-col items-center justify-between h-[360px] shadow-lg">
      <h3 className="text-white font-semibold text-lg self-start">
        Persentase Status Penawaran Web
      </h3>
      
      {total === 0 ? (
        <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
          Tidak ada data untuk ditampilkan
        </div>
      ) : (
        <>
          {/* Visualisasi Donat SVG */}
          <div className="relative w-48 h-48 flex items-center justify-center my-4">
            <svg width="100%" height="100%" viewBox="0 0 160 160" className="transform -rotate-90">
              {/* Lingkaran latar belakang */}
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="transparent"
                stroke="#1e293b"
                strokeWidth="16"
              />
              {/* Segmen donat */}
              {segmen.map((seg, indeks) => (
                seg.nilai > 0 && (
                  <circle
                    key={indeks}
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="transparent"
                    stroke={seg.warna}
                    strokeWidth="16"
                    strokeDasharray={`${seg.ukuranStroke} ${keliling}`}
                    strokeDashoffset={seg.offsetStroke}
                    strokeLinecap="round"
                    className="transition-all duration-500 hover:stroke-[20] cursor-pointer"
                  />
                )
              ))}
            </svg>
            
            {/* Informasi total di tengah donat */}
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-white">{total}</span>
              <span className="text-xs text-slate-400">Total Bisnis</span>
            </div>
          </div>

          {/* Legenda/Keterangan */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 w-full text-xs">
            {segmen.map((seg, indeks) => (
              <div key={indeks} className="flex items-center gap-2 text-slate-300">
                <span 
                  className="w-3 h-3 rounded-full shrink-0" 
                  style={{ backgroundColor: seg.warna }}
                />
                <span className="truncate">{seg.kategori} ({seg.persen}%)</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default GrafikDonat;
