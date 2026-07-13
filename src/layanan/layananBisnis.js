import { klienSupabase } from './klienSupabase';

// Data bawaan untuk simulasi dan fallback jika database kosong/tidak terhubung
const dataBawaan = [
  {
    id: "biz-1",
    nama: "Bakso Beranak Pak Joko",
    owner: "Pak Joko",
    kategori: "Kuliner",
    phone: "081234567890",
    instagram: "bakso_joko",
    maps: "https://maps.google.com/?q=Bakso+Beranak+Pak+Joko",
    provinsi: "Jawa Timur",
    website_status: "Belum Punya",
    pitch_status: "Dalam Proses"
  },
  {
    id: "biz-2",
    nama: "Butik Kebaya Cantik",
    owner: "Bu Retno",
    kategori: "Fashion",
    phone: "082345678901",
    instagram: "butik_kebaya_cantik",
    maps: "https://maps.google.com/?q=Butik+Kebaya+Cantik",
    provinsi: "DKI Jakarta",
    website_status: "Belum Punya",
    pitch_status: "Deal"
  },
  {
    id: "biz-3",
    nama: "Bengkel Motor Jaya",
    owner: "Mas Rudi",
    kategori: "Jasa",
    phone: "083456789012",
    instagram: "",
    maps: "https://maps.google.com/?q=Bengkel+Motor+Jaya",
    provinsi: "Jawa Barat",
    website_status: "Belum Punya",
    pitch_status: "Belum Ditawari"
  },
  {
    id: "biz-4",
    nama: "Kerajinan Rotan Malang",
    owner: "Pak Hendra",
    kategori: "Kerajinan",
    phone: "084567890123",
    instagram: "rotan_malang",
    maps: "https://maps.google.com/?q=Kerajinan+Rotan+Malang",
    provinsi: "Bali",
    website_status: "Sudah Punya",
    pitch_status: "Deal"
  },
  {
    id: "biz-5",
    nama: "Toko Sembako Barokah",
    owner: "Hj. Aminah",
    kategori: "Ritel",
    phone: "085678901234",
    instagram: "",
    maps: "https://maps.google.com/?q=Toko+Sembako+Barokah",
    provinsi: "DKI Jakarta",
    website_status: "Belum Punya",
    pitch_status: "Ditolak"
  },
  {
    id: "biz-6",
    nama: "Salon Rias Ayu",
    owner: "Mba Ayu",
    kategori: "Jasa",
    phone: "086789012345",
    instagram: "salon_rias_ayu",
    maps: "https://maps.google.com/?q=Salon+Rias+Ayu",
    provinsi: "Jawa Timur",
    website_status: "Belum Punya",
    pitch_status: "Dalam Proses"
  }
];

// Fungsi pembantu untuk mendapatkan data dari LocalStorage
const dapatkanDataLokal = () => {
  const data = localStorage.getItem('data_bisnis');
  if (!data) {
    localStorage.setItem('data_bisnis', JSON.stringify(dataBawaan));
    return dataBawaan;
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

    // Jika Supabase kosong, mari kita isi dengan data bawaan untuk simulasi awal
    if (!data || data.length === 0) {
      console.log('Supabase kosong, menginisialisasi dengan data bawaan...');
      const dataLokal = dapatkanDataLokal();
      for (const item of dataLokal) {
        await klienSupabase.from('bisnis').insert({
          id: item.id,
          nama: item.nama,
          owner: item.owner,
          kategori: item.kategori,
          phone: item.phone,
          instagram: item.instagram,
          maps: item.maps,
          provinsi: item.provinsi,
          website_status: item.website_status,
          pitch_status: item.pitch_status
        });
      }
      return dataLokal;
    }

    return data;
  } catch (err) {
    console.error('Terjadi kesalahan saat memuat data:', err);
    return dapatkanDataLokal();
  }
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
