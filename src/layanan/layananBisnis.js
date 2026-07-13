import { klienSupabase } from './klienSupabase';

// Fungsi pembantu untuk mendapatkan data dari LocalStorage
const dapatkanDataLokal = () => {
  const data = localStorage.getItem('data_bisnis');
  if (!data) {
    localStorage.setItem('data_bisnis', JSON.stringify([]));
    return [];
  }
  return JSON.parse(data);
};

// Fungsi pembantu untuk menyimpan data ke LocalStorage
const simpanDataLokal = (data) => {
  localStorage.setItem('data_bisnis', JSON.stringify(data));
};

/**
 * Mengambil semua data bisnis dari Supabase dengan fallback ke LocalStorage jika terjadi error.
 */
export const ambilSemuaBisnis = async () => {
  try {
    const { data, error } = await klienSupabase
      .from('bisnis')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Gagal mengambil data dari Supabase, beralih ke LocalStorage:', error.message);
      return dapatkanDataLokal();
    }

    return data || [];
  } catch (err) {
    console.error('Terjadi kesalahan saat memuat data:', err);
    return dapatkanDataLokal();
  }
};

/**
 * Menghapus seluruh data bisnis di Supabase dan LocalStorage.
 */
export const hapusSemuaBisnis = async () => {
  localStorage.removeItem('data_bisnis');
  try {
    const { error } = await klienSupabase
      .from('bisnis')
      .delete()
      .neq('id', 'placeholder_non_existent');
    if (error) throw error;
  } catch (err) {
    console.error('Kesalahan koneksi saat menghapus semua data:', err);
    throw err;
  }
  return true;
};


/**
 * Menambahkan data bisnis baru ke Supabase dan LocalStorage.
 */
export const tambahBisnis = async (bisnisBaru) => {
  const dataBaru = {
    id: bisnisBaru.id || `biz-${Date.now()}`,
    nama: bisnisBaru.nama,
    owner: bisnisBaru.owner || 'Pemilik Bisnis',
    kategori: bisnisBaru.kategori,
    phone: bisnisBaru.phone || '',
    instagram: bisnisBaru.instagram || '',
    maps: bisnisBaru.maps || '',
    provinsi: bisnisBaru.provinsi,
    website_status: bisnisBaru.website_status || 'Belum Punya',
    pitch_status: bisnisBaru.pitch_status || 'Belum Ditawari'
  };

  // Simpan lokal terlebih dahulu sebagai cadangan
  const dataLokal = dapatkanDataLokal();
  dataLokal.unshift(dataBaru);
  simpanDataLokal(dataLokal);

  try {
    const { error } = await klienSupabase
      .from('bisnis')
      .insert([dataBaru])
      .select();
      
    if (error) {
      console.warn('Gagal menambahkan ke Supabase, data disimpan secara lokal:', error.message);
    }
  } catch (err) {
    console.error('Kesalahan koneksi saat tambah data:', err);
  }

  return dataBaru;
};

/**
 * Memperbarui data bisnis yang ada.
 */
export const perbaruiBisnis = async (id, dataTerbaru) => {
  // Perbarui lokal terlebih dahulu
  const dataLokal = dapatkanDataLokal();
  const indeks = dataLokal.findIndex(item => item.id === id);
  if (indeks !== -1) {
    dataLokal[indeks] = { ...dataLokal[indeks], ...dataTerbaru };
    simpanDataLokal(dataLokal);
  }

  try {
    const { error } = await klienSupabase
      .from('bisnis')
      .update(dataTerbaru)
      .eq('id', id);

    if (error) {
      console.warn('Gagal memperbarui di Supabase, perubahan disimpan secara lokal:', error.message);
    }
  } catch (err) {
    console.error('Kesalahan koneksi saat perbarui data:', err);
  }

  return true;
};

/**
 * Menghapus data bisnis berdasarkan ID.
 */
export const hapusBisnis = async (id) => {
  // Hapus lokal terlebih dahulu
  const dataLokal = dapatkanDataLokal();
  const dataTerfilter = dataLokal.filter(item => item.id !== id);
  simpanDataLokal(dataTerfilter);

  try {
    const { error } = await klienSupabase
      .from('bisnis')
      .delete()
      .eq('id', id);

    if (error) {
      console.warn('Gagal menghapus dari Supabase, data dihapus di lokal:', error.message);
    }
  } catch (err) {
    console.error('Kesalahan koneksi saat hapus data:', err);
  }

  return true;
};

/**
 * Menjalankan simulasi scraping bisnis dan menyimpannya ke database.
 */
export const simulasiScraping = async (kataKunci, provinsi, callbackProgres) => {
  const daftarLog = [
    `[SISTEM] Memulai pemindaian pasif untuk kata kunci "${kataKunci}" di wilayah "${provinsi}"...`,
    `[SISTEM] Menghubungkan ke layanan Google Maps...`,
    `[SISTEM] Google Maps berhasil dimuat. Mencari lokasi bisnis...`,
    `[PROGRES] Melakukan gulir (scroll) dinamis pada panel pencarian untuk memuat hasil...`,
    `[PROGRES] Ditemukan beberapa tempat usaha. Mengekstrak data...`
  ];

  // Daftar nama bisnis fiktif untuk simulasi scraping
  const namaBisnisFiktif = [
    { nama: "Laundry Kilat Express", kategori: "Jasa", owner: "Ibu Indah" },
    { nama: "Clean & Fresh Laundry", kategori: "Jasa", owner: "Pak Bambang" },
    { nama: "Waroeng Kopi Sedap", kategori: "Kuliner", owner: "Mas Andre" },
    { nama: "Toko Buku Pintar", kategori: "Ritel", owner: "Pak Eko" },
    { nama: "Salon Cantik Jelita", kategori: "Jasa", owner: "Mba Fitri" },
    { nama: "Apotek Sehat Sejahtera", kategori: "Kesehatan", owner: "Bu Sari" },
    { nama: "Martabak Manis Rasa", kategori: "Kuliner", owner: "Bli Wayan" },
    { nama: "Butik Modis Elegan", kategori: "Fashion", owner: "Neng Siska" },
    { nama: "Bengkel AC Dingin", kategori: "Jasa", owner: "Mas Yudi" },
    { nama: "Kerajinan Bambu Indah", kategori: "Kerajinan", owner: "Pak Made" }
  ];

  // Pilih acak 3-5 bisnis untuk ditambahkan
  const jumlahScrape = Math.floor(Math.random() * 3) + 3; // Menghasilkan antara 3 sampai 5 bisnis
  const bisnisHasilScrape = [];

  // Tampilkan log awal
  for (let i = 0; i < daftarLog.length; i++) {
    callbackProgres(daftarLog[i]);
    await new Promise(resolve => setTimeout(resolve, 800));
  }

  // Lakukan simulasi ekstraksi item demi item
  for (let i = 0; i < jumlahScrape; i++) {
    const indeksAcak = Math.floor(Math.random() * namaBisnisFiktif.length);
    const basisBisnis = namaBisnisFiktif[indeksAcak];
    
    // Pastikan tidak ada duplikasi nama dalam satu kali run
    const sudahAda = bisnisHasilScrape.some(b => b.nama === basisBisnis.nama);
    if (sudahAda) {
      i--;
      continue;
    }

    const timestamp = Date.now() + i;
    const nomorWa = `08${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    const statusWebsite = Math.random() > 0.5 ? "Sudah Punya" : "Belum Punya";

    callbackProgres(`[SCRAPE] Menemukan bisnis (${i + 1}/${jumlahScrape}): "${basisBisnis.nama}"`);
    await new Promise(resolve => setTimeout(resolve, 1000));

    const itemBisnis = {
      id: `biz-${timestamp}`,
      nama: basisBisnis.nama,
      owner: basisBisnis.owner,
      kategori: basisBisnis.kategori,
      phone: nomorWa,
      instagram: basisBisnis.nama.toLowerCase().replace(/[^a-z0-9]/g, "_"),
      maps: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(basisBisnis.nama + ' ' + provinsi)}`,
      provinsi: provinsi,
      website_status: statusWebsite,
      pitch_status: "Belum Ditawari"
    };

    // Tambah data ke Supabase & LocalStorage
    await tambahBisnis(itemBisnis);
    bisnisHasilScrape.push(itemBisnis);

    callbackProgres(`  -> Berhasil mengekstrak kontak WA: ${nomorWa}`);
    callbackProgres(`  -> Status Website: ${statusWebsite}`);
    callbackProgres(`  -> Data disimpan ke database.`);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  callbackProgres(`[SUKSES] Pemindaian selesai! Berhasil menambahkan ${jumlahScrape} data bisnis baru.`);
  return bisnisHasilScrape;
};
