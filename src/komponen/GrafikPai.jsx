import React from 'react';

/**
 * Komponen Grafik Pai SVG murni untuk status kesiapan website bisnis.
 */
function GrafikPai({ data }) {
  // Hitung jumlah status website
  const hitungWebsite = {
    "Belum Punya": 0,
    "Sudah Punya": 0
  };

  data.forEach(item => {
    const status = item.website_status;
    if (hitungWebsite[status] !== undefined) {
      hitungWebsite[status]++;
    } else {
      hitungWebsite["Belum Punya"]++;
    }
  });

  const total = Object.values(hitungWebsite).reduce((a, b) => a + b, 0);

  // Konfigurasi lingkaran Pie (stroke tebal yang mengisi seluruh radius)
  const radius = 35;
  const keliling = 2 * Math.PI * radius; // Sekitar 219.91
  let akumulasiPersen = 0;

  // Warna segmen
  const warna = {
    "Belum Punya": "#f59e0b", // Jingga/Kuning
    "Sudah Punya": "#10b981"  // Hijau
  };

  // Bangun data segmen
  const segmen = Object.keys(hitungWebsite).map(kategori => {
    const nilai = hitungWebsite[kategori];
    const persen = total > 0 ? nilai / total : 0;
    const ukuranStroke = persen * keliling;
    const offsetStroke = keliling - (akumulasiPersen * keliling);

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
        Kesiapan Website
      </h3>

      {total === 0 ? (
        <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
          Tidak ada data untuk ditampilkan
        </div>
      ) : (
        <>
          {/* Visualisasi Pai SVG */}
          <div className="relative w-48 h-48 flex items-center justify-center my-4">
            <svg width="100%" height="100%" viewBox="0 0 100 100" className="transform -rotate-90">
              {/* Lingkaran latar belakang */}
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="transparent"
                stroke="#1e293b"
                strokeWidth={radius * 2}
              />
              {/* Segmen pie */}
              {segmen.map((seg, indeks) => (
                seg.nilai > 0 && (
                  <circle
                    key={indeks}
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="transparent"
                    stroke={seg.warna}
                    strokeWidth={radius * 2}
                    strokeDasharray={`${seg.ukuranStroke} ${keliling}`}
                    strokeDashoffset={seg.offsetStroke}
                    className="transition-all duration-500 cursor-pointer"
                  />
                )
              ))}
            </svg>
          </div>

          {/* Legenda/Keterangan */}
          <div className="flex justify-around w-full text-xs mt-2">
            {segmen.map((seg, indeks) => (
              <div key={indeks} className="flex items-center gap-2 text-slate-300">
                <span 
                  className="w-3 h-3 rounded-full shrink-0" 
                  style={{ backgroundColor: seg.warna }}
                />
                <span>{seg.kategori} ({seg.persen}%)</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default GrafikPai;
