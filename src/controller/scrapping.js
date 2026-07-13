/**
 * BizGoDigital - Multi-Source Business Scraper menggunakan Playwright
 * 
 * Lokasi File: frontend/src/controller/scrapping.js
 * 
 * Sumber Data Yang Digunakan:
 *   1. Google Maps       -> Nama bisnis, kategori, alamat, telepon, website
 *   2. Google Search     -> Konfirmasi data, WhatsApp link (wa.me), Instagram, nama pemilik
 *   3. Knowledge Panel   -> Ringkasan bisnis dari Google (nomor, jam, website)
 *   4. Website Bisnis    -> Nama pemilik dari halaman "Tentang Kami" / "About Us"
 * 
 * Cara Menjalankan (dari folder frontend):
 *   npm install playwright
 *   npx playwright install chromium
 *   node src/controller/scrapping.js "Laundry Bandung" 10
 */

const { chromium } = require('playwright');
const fs   = require('fs');
const path = require('path');

// ─── Konfigurasi Utama ────────────────────────────────────────────────────────
const kataKunciPencarian = process.argv[2] || 'Laundry Bandung';
const batasData          = parseInt(process.argv[3], 10) || 10;
const batasAkhirData     = Math.min(batasData, 10); // Maks 10 data

// ─── Fungsi Utilitas ──────────────────────────────────────────────────────────

/**
 * Jeda acak 2-3 detik untuk menghindari pemblokiran (anti-detection)
 */
const jedaAcak = (min = 2000, max = 3000) => {
  const durasi = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise(resolve => setTimeout(resolve, durasi));
};

/**
 * Membersihkan teks dari spasi berlebih
 */
const bersihkanTeks = (teks = '') => teks.replace(/\s+/g, ' ').trim();

/**
 * Mendeteksi provinsi dari teks alamat atau kata kunci
 */
const dapatkanProvinsi = (alamat = '', kataKunci = '') => {
  const teks = (alamat + ' ' + kataKunci).toLowerCase();
  const peta = [
    { provinsi: 'DKI Jakarta',      kata: ['jakarta', 'dki', 'jakpus', 'jaksel', 'jakut', 'jakbar', 'jaktim'] },
    { provinsi: 'Jawa Barat',       kata: ['bandung', 'bogor', 'bekasi', 'depok', 'cimahi', 'sukabumi', 'cirebon', 'garut', 'tasikmalaya', 'jawa barat', 'jabar'] },
    { provinsi: 'Jawa Tengah',      kata: ['semarang', 'solo', 'surakarta', 'magelang', 'pekalongan', 'tegal', 'kudus', 'purwokerto', 'jawa tengah', 'jateng'] },
    { provinsi: 'DI Yogyakarta',    kata: ['yogyakarta', 'jogja', 'sleman', 'bantul', 'gunung kidul', 'kulonprogo', 'wonosari'] },
    { provinsi: 'Jawa Timur',       kata: ['surabaya', 'malang', 'batu', 'sidoarjo', 'gresik', 'mojokerto', 'kediri', 'pasuruan', 'probolinggo', 'blitar', 'jember', 'banyuwangi', 'madiun', 'jawa timur', 'jatim'] },
    { provinsi: 'Bali',             kata: ['bali', 'denpasar', 'kuta', 'ubud', 'singaraja', 'tabanan', 'badung', 'gianyar', 'nusa dua'] },
    { provinsi: 'Banten',           kata: ['banten', 'tangerang', 'serang', 'cilegon', 'lebak', 'pandeglang', 'serpong'] },
    { provinsi: 'Sumatera Utara',   kata: ['medan', 'binjai', 'pematangsiantar', 'tebing tinggi', 'sumatera utara', 'sumut'] },
    { provinsi: 'Sumatera Selatan', kata: ['palembang', 'prabumulih', 'pagar alam', 'sumatera selatan', 'sumsel'] },
    { provinsi: 'Riau',             kata: ['pekanbaru', 'dumai', 'riau'] },
    { provinsi: 'Sulawesi Selatan', kata: ['makassar', 'parepare', 'palopo', 'maros', 'gowa', 'sulawesi selatan', 'sulsel'] },
    { provinsi: 'Kalimantan Timur', kata: ['samarinda', 'balikpapan', 'bontang', 'kalimantan timur', 'kaltim'] },
    { provinsi: 'Kalimantan Selatan', kata: ['banjarmasin', 'banjarbaru', 'kalimantan selatan', 'kalsel'] },
    { provinsi: 'NTB',              kata: ['mataram', 'lombok', 'bima', 'nusa tenggara barat', 'ntb'] },
    { provinsi: 'Aceh',             kata: ['banda aceh', 'aceh', 'lhokseumawe'] },
  ];
  for (const { provinsi, kata } of peta) {
    if (kata.some(k => teks.includes(k))) return provinsi;
  }
  return 'Tidak Diketahui';
};

/**
 * Validasi nomor telepon Indonesia (diawali 08, 10-14 digit)
 */
const validasiNomor = (nomor = '') => {
  let bersih = nomor.replace(/\D/g, '');
  if (bersih.startsWith('628')) bersih = '0' + bersih.slice(2);
  else if (bersih.startsWith('62'))  bersih = '0' + bersih.slice(2);
  if (bersih.startsWith('08') && bersih.length >= 10 && bersih.length <= 14) return bersih;
  return '';
};

/**
 * Ekstrak teks dari beberapa selektor CSS secara fallback
 */
const ekstrakTeks = async (halaman, daftarSelektor) => {
  for (const sel of daftarSelektor) {
    try {
      const el = halaman.locator(sel).first();
      if (await el.count() > 0) {
        const txt = await el.textContent({ timeout: 2000 });
        const bersih = bersihkanTeks(txt || '');
        if (bersih.length > 1) return bersih;
      }
    } catch (_) { /* lanjut ke selektor berikutnya */ }
  }
  return '';
};

/**
 * Ekstrak semua href dari halaman yang cocok dengan pola regex
 */
const ekstrakHrefPola = async (halaman, pola) => {
  try {
    const tautan = await halaman.locator('a').all();
    for (const t of tautan) {
      const href = await t.getAttribute('href').catch(() => '');
      if (href && pola.test(href)) return href;
    }
  } catch (_) {}
  return '';
};

// ─── Fungsi Inti Sumber Data ──────────────────────────────────────────────────

/**
 * SUMBER 1: Ambil daftar bisnis dari Google Maps
 * @returns {Array} - Daftar objek bisnis dasar dari Maps
 */
const ambilDariGoogleMaps = async (browser, kataKunci, jumlahTarget) => {
  console.log('\n[MAPS] Membuka Google Maps...');
  const halaman = await browser.newPage();

  const daftarBisnis = [];

  try {
    await halaman.goto('https://www.google.com/maps', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await halaman.waitForSelector('input#searchboxinput', { timeout: 10000 });

    console.log(`[MAPS] Mencari: "${kataKunci}"...`);
    await halaman.fill('input#searchboxinput', kataKunci);
    await halaman.keyboard.press('Enter');
    await jedaAcak(4000, 6000);

    // Gulir panel kiri untuk memuat lebih banyak hasil
    const selFeed = 'div[role="feed"]';
    try {
      await halaman.waitForSelector(selFeed, { timeout: 10000 });
      let ulang = 0;
      while (ulang < 8) {
        const jml = await halaman.locator('a[href*="/maps/place/"]').count();
        console.log(`[MAPS] Terdeteksi ${jml} item...`);
        if (jml >= jumlahTarget) break;
        await halaman.evaluate(s => {
          const f = document.querySelector(s);
          if (f) f.scrollTop = f.scrollHeight;
        }, selFeed);
        await jedaAcak(2000, 3000);
        ulang++;
      }
    } catch (_) {
      console.log('[MAPS] Panel feed tidak terdeteksi, lanjut...');
    }

    // Klik setiap item dan ekstrak detail
    const elemenBisnis = halaman.locator('a[href*="/maps/place/"]');
    const jumlah = Math.min(await elemenBisnis.count(), jumlahTarget);
    console.log(`[MAPS] Mulai ekstraksi ${jumlah} bisnis...\n`);

    for (let i = 0; i < jumlah; i++) {
      console.log(`  ── Item ${i + 1}/${jumlah} ──`);
      try {
        const item = elemenBisnis.nth(i);
        await item.scrollIntoViewIfNeeded();
        await jedaAcak(500, 1000);
        await item.click();

        // Tunggu panel detail muncul
        await halaman.waitForSelector('h1', { timeout: 8000 });
        await jedaAcak(1500, 2500);

        // ── Nama Bisnis ──
        const nama = await ekstrakTeks(halaman, [
          'h1[class*="fontHeadlineLarge"]',
          'h1[class*="DUwDvf"]',
          'h1',
        ]);
        if (!nama || nama.length < 3) { console.log('  [SKIP] Nama tidak valid'); continue; }
        console.log(`  Nama    : ${nama}`);

        // ── Kategori ──
        const kategori = await ekstrakTeks(halaman, [
          'button[jsaction*="category"]',
          'span[class*="fontBodyMedium"] button',
          'button[class*="LJKBpe"]',
        ]) || 'Lainnya';
        console.log(`  Kategori: ${kategori}`);

        // ── Alamat ──
        const alamat = await ekstrakTeks(halaman, [
          'button[data-item-id="address"] span.Io6YTe',
          'button[data-item-id="address"] [class*="fontBodyMedium"]',
          '[data-item-id="address"] span',
          'button[aria-label*="Alamat:"]',
        ]);
        const provinsi = dapatkanProvinsi(alamat, kataKunci);
        console.log(`  Alamat  : ${alamat || '-'} | Provinsi: ${provinsi}`);

        // ── Nomor Telepon dari Maps ──
        let nomorMaps = '';
        const elTel = halaman.locator('button[data-item-id^="phone:tel:"]');
        if (await elTel.count() > 0) {
          const dataId = await elTel.first().getAttribute('data-item-id');
          nomorMaps = validasiNomor((dataId || '').replace('phone:tel:', ''));
        }
        if (!nomorMaps) {
          const arTel = halaman.locator('button[aria-label^="Telepon:"], button[aria-label^="Phone:"]');
          if (await arTel.count() > 0) {
            const lbl = await arTel.first().getAttribute('aria-label') || '';
            nomorMaps = validasiNomor(lbl.replace('Telepon:', '').replace('Phone:', ''));
          }
        }
        console.log(`  Telp(Maps): ${nomorMaps || 'Tidak ada'}`);

        // ── Status Website dari Maps ──
        let websiteMaps = false;
        const elWeb = halaman.locator('a[data-item-id="authority"], a[aria-label*="Situs Web"], a[data-tooltip*="Web"]');
        if (await elWeb.count() > 0) websiteMaps = true;

        // ── URL Maps ──
        const tautanMaps = halaman.url();

        // Simpan data mentah
        daftarBisnis.push({
          nama,
          kategori,
          alamat,
          provinsi,
          nomorMaps,
          websiteMaps,
          tautanMaps,
        });

        // Jeda anti-detection
        await jedaAcak(2000, 3000);

      } catch (e) {
        console.log(`  [EROR] ${e.message}`);
      }
    }

  } finally {
    await halaman.close();
  }

  return daftarBisnis;
};

/**
 * SUMBER 2 & 3: Perkaya data dari Google Search + Knowledge Panel
 * Mencari: nomor WA, Instagram, konfirmasi website, nama pemilik
 * @param {object} browser - Instance Playwright browser
 * @param {object} bisnisData - Data bisnis dari Maps
 * @returns {object} - Data yang sudah diperkaya
 */
const perkayaDariGoogleSearch = async (browser, bisnisData) => {
  const halaman = await browser.newPage();
  const hasilPerkaya = {
    nomorWa: '',
    instagram: '',
    websiteUrl: '',
    statusWebsite: bisnisData.websiteMaps ? 'Sudah Punya' : 'Belum Punya',
    namaPemilik: 'Pemilik Bisnis',
  };

  try {
    // Buat query pencarian yang spesifik (nama bisnis + kota)
    const kota = bisnisData.alamat
      ? bisnisData.alamat.split(',').slice(-2).join(' ')
      : '';
    const queryPencarian = `"${bisnisData.nama}" ${kota}`.trim();

    console.log(`  [SEARCH] Query: ${queryPencarian}`);
    const urlSearch = `https://www.google.com/search?q=${encodeURIComponent(queryPencarian)}`;
    await halaman.goto(urlSearch, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await jedaAcak(1500, 2500);

    // ── Nomor dari Knowledge Panel (bagian kanan Google) ──────────────────
    const nomorKnowledge = await ekstrakTeks(halaman, [
      '[data-attrid="kc:/local:phone"] span',
      '[aria-label*="Telepon"] span',
      'a[href^="tel:"]',
      '[data-dtype="d3ph"] span',
    ]);
    if (nomorKnowledge) {
      const valid = validasiNomor(nomorKnowledge);
      if (valid) {
        hasilPerkaya.nomorWa = valid;
        console.log(`  [SEARCH] Nomor dari Knowledge Panel: ${valid}`);
      }
    }

    // ── Konfirmasi & URL Website dari Knowledge Panel ─────────────────────
    const urlWebKp = await ekstrakHrefPola(halaman, /^https?:\/\/(?!www\.google|maps\.google|goo\.gl|wa\.me|instagram)/);
    if (urlWebKp) {
      hasilPerkaya.statusWebsite = 'Sudah Punya';
      hasilPerkaya.websiteUrl    = urlWebKp;
      console.log(`  [SEARCH] Website ditemukan: ${urlWebKp}`);
    }

    // ── Cari tautan WhatsApp (wa.me) di hasil pencarian ───────────────────
    const tautanWa = await ekstrakHrefPola(halaman, /wa\.me\/(\d+)/);
    if (tautanWa) {
      const nomorWaMatch = tautanWa.match(/wa\.me\/(\d+)/);
      if (nomorWaMatch) {
        const nomorWaValid = validasiNomor(nomorWaMatch[1]);
        if (nomorWaValid) {
          hasilPerkaya.nomorWa = nomorWaValid;
          console.log(`  [SEARCH] WhatsApp dari link wa.me: ${nomorWaValid}`);
        }
      }
    }

    // ── Cari tautan Instagram di hasil pencarian ──────────────────────────
    const tautanIg = await ekstrakHrefPola(halaman, /instagram\.com\/(p\/|reel\/)?([A-Za-z0-9._]+)/);
    if (tautanIg) {
      const igMatch = tautanIg.match(/instagram\.com\/(?:p\/|reel\/)?([A-Za-z0-9._]+)/);
      if (igMatch && igMatch[1] && !['p', 'reel', 'stories', 'explore'].includes(igMatch[1])) {
        hasilPerkaya.instagram = igMatch[1];
        console.log(`  [SEARCH] Instagram: @${igMatch[1]}`);
      }
    }

    // ── Cari nama pemilik di teks snippet hasil pencarian ─────────────────
    // Biasanya disebutkan dalam format "oleh [Nama]", "pemilik [Nama]", "by [Nama]"
    const kontenHalaman = await halaman.content();
    const polaPemilik = [
      /(?:pemilik|owner|oleh|by|founder|pendiri)[:\s]+([A-Z][a-z]+(?:\s[A-Z][a-z]+){0,3})/gi,
      /(?:Bapak|Ibu|Pak|Bu|Mas|Mbak|Hj\.|H\.)\s([A-Z][a-z]+(?:\s[A-Z][a-z]+){0,2})/g,
    ];

    for (const pola of polaPemilik) {
      const cocok = [...kontenHalaman.matchAll(pola)];
      if (cocok.length > 0) {
        const namaCalon = bersihkanTeks(cocok[0][1] || '');
        // Tolak kata-kata yang bukan nama orang
        const kataHitam = ['website', 'bisnis', 'usaha', 'toko', 'this', 'our', 'the', 'your'];
        if (namaCalon.length > 2 && !kataHitam.some(k => namaCalon.toLowerCase().includes(k))) {
          hasilPerkaya.namaPemilik = namaCalon;
          console.log(`  [SEARCH] Nama pemilik ditemukan: ${namaCalon}`);
          break;
        }
      }
    }

    await jedaAcak(1000, 2000);

    // ── SUMBER 4: Kunjungi website bisnis untuk info pemilik ──────────────
    if (hasilPerkaya.websiteUrl && hasilPerkaya.namaPemilik === 'Pemilik Bisnis') {
      await perkayaDariWebsiteBisnis(halaman, hasilPerkaya);
    }

  } catch (e) {
    console.log(`  [SEARCH] Gagal: ${e.message}`);
  } finally {
    await halaman.close();
  }

  return hasilPerkaya;
};

/**
 * SUMBER 4: Kunjungi website resmi bisnis untuk menemukan nama pemilik
 * dari halaman "Tentang Kami", "About", atau footer
 */
const perkayaDariWebsiteBisnis = async (halaman, hasilPerkaya) => {
  try {
    console.log(`  [WEBSITE] Mengunjungi: ${hasilPerkaya.websiteUrl}`);
    await halaman.goto(hasilPerkaya.websiteUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await jedaAcak(1000, 1500);

    // Cari halaman "Tentang Kami" / "About"
    const linkTentang = halaman.locator('a').filter({ hasText: /tentang|about|kami|us|profil/i });
    if (await linkTentang.count() > 0) {
      await linkTentang.first().click();
      await jedaAcak(1500, 2000);
    }

    // Ambil teks dari halaman untuk mencari nama pemilik
    const teksHalaman = await halaman.locator('body').textContent() || '';
    const polaNama = [
      /(?:pemilik|owner|pendiri|founder|ceo|direktur)[:\s]+([A-Z][a-z]+(?:\s[A-Z][a-z]+){0,3})/gi,
      /(?:Bapak|Ibu|Pak|Bu|Hj\.|H\.)\s([A-Z][a-z]+(?:\s[A-Z][a-z]+){0,2})/g,
      /(?:dipimpin oleh|dikelola oleh)[:\s]+([A-Z][a-z]+(?:\s[A-Z][a-z]+){0,3})/gi,
    ];

    for (const pola of polaNama) {
      const cocok = [...teksHalaman.matchAll(pola)];
      if (cocok.length > 0) {
        const nama = bersihkanTeks(cocok[0][1] || '');
        const kataHitam = ['website', 'bisnis', 'usaha', 'toko', 'this', 'our', 'the'];
        if (nama.length > 2 && !kataHitam.some(k => nama.toLowerCase().includes(k))) {
          hasilPerkaya.namaPemilik = nama;
          console.log(`  [WEBSITE] Nama pemilik dari website: ${nama}`);
          return;
        }
      }
    }

    // Cari WhatsApp di website jika belum ada
    if (!hasilPerkaya.nomorWa) {
      const kontenWeb = await halaman.content();
      const waMatch = kontenWeb.match(/wa\.me\/(\d{10,14})/);
      if (waMatch) {
        const waValid = validasiNomor(waMatch[1]);
        if (waValid) {
          hasilPerkaya.nomorWa = waValid;
          console.log(`  [WEBSITE] WA dari website: ${waValid}`);
        }
      }
    }

  } catch (e) {
    console.log(`  [WEBSITE] Gagal mengakses website: ${e.message}`);
  }
};

// ─── Fungsi Utama ─────────────────────────────────────────────────────────────

async function jalankanScraper() {
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║  BizGoDigital - Multi-Source Business Scraper   ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log(`Kata Kunci : "${kataKunciPencarian}"`);
  console.log(`Target Data: ${batasAkhirData} item (maks 10)`);
  console.log('Sumber     : Google Maps + Google Search + Website Bisnis');
  console.log('─'.repeat(52));

  // Inisialisasi browser dengan konfigurasi anti-detection
  const browser = await chromium.launch({
    headless: false,
    args: [
      '--no-sandbox',
      '--disable-blink-features=AutomationControlled',
      '--disable-features=IsolateOrigins',
    ],
  });

  const hasilScraping = [];

  try {
    // ═══ TAHAP 1: Ambil daftar bisnis dari Google Maps ════════════════════
    const daftarMaps = await ambilDariGoogleMaps(browser, kataKunciPencarian, batasAkhirData);
    console.log(`\n[INFO] Berhasil mengambil ${daftarMaps.length} bisnis dari Maps`);

    if (daftarMaps.length === 0) {
      console.log('[PERINGATAN] Tidak ada bisnis yang berhasil diambil dari Google Maps.');
      return;
    }

    // ═══ TAHAP 2: Perkaya setiap bisnis dari Google Search ════════════════
    console.log('\n[INFO] Memulai pengayaan data dari Google Search...\n');

    for (let i = 0; i < daftarMaps.length; i++) {
      const bisnisMaps = daftarMaps[i];
      console.log(`\n══ Pengayaan Bisnis ${i + 1}/${daftarMaps.length}: "${bisnisMaps.nama}" ══`);

      // Jeda anti-detection sebelum membuka tab baru
      await jedaAcak(1500, 2500);

      // Perkaya dari Google Search + Knowledge Panel + Website Bisnis
      const dataPerkaya = await perkayaDariGoogleSearch(browser, bisnisMaps);

      // ─── Gabungkan semua data dari berbagai sumber ───────────────────
      // Prioritas nomor: WhatsApp link > Knowledge Panel > Google Maps
      const nomorAkhir = dataPerkaya.nomorWa || bisnisMaps.nomorMaps || '';

      const bisnisLengkap = {
        id             : `biz-${Date.now()}-${i}`,
        nama           : bisnisMaps.nama,
        owner          : dataPerkaya.namaPemilik,
        kategori       : bisnisMaps.kategori,
        phone          : nomorAkhir,
        instagram      : dataPerkaya.instagram,
        maps           : bisnisMaps.tautanMaps,
        provinsi       : bisnisMaps.provinsi,
        website_status : dataPerkaya.statusWebsite,
        pitch_status   : 'Belum Ditawari',
        // Metadata tambahan (tidak disimpan ke DB, hanya untuk verifikasi)
        _alamat        : bisnisMaps.alamat,
        _website_url   : dataPerkaya.websiteUrl,
      };

      // ─── Validasi akhir sebelum disimpan ────────────────────────────
      const dataValid = (
        bisnisLengkap.nama.length >= 3 &&
        !bisnisLengkap.nama.toLowerCase().includes('google') &&
        !bisnisLengkap.nama.toLowerCase().includes('maps')
      );

      if (!dataValid) {
        console.log(`  [SKIP] Data tidak memenuhi validasi akhir.`);
        continue;
      }

      hasilScraping.push(bisnisLengkap);

      console.log(`\n  ✓ Ringkasan data final:`);
      console.log(`    Nama    : ${bisnisLengkap.nama}`);
      console.log(`    Pemilik : ${bisnisLengkap.owner}`);
      console.log(`    Kategori: ${bisnisLengkap.kategori}`);
      console.log(`    Provinsi: ${bisnisLengkap.provinsi}`);
      console.log(`    WA/Telp : ${bisnisLengkap.phone || 'Tidak tersedia'}`);
      console.log(`    Instagram: ${bisnisLengkap.instagram ? '@' + bisnisLengkap.instagram : 'Tidak ada'}`);
      console.log(`    Website : ${bisnisLengkap.website_status}`);
    }

    // ═══ TAHAP 3: Simpan ke JSON ══════════════════════════════════════════
    // Hapus metadata internal sebelum disimpan
    const dataUntukSimpan = hasilScraping.map(({ _alamat, _website_url, ...data }) => data);

    const namaBerkas  = 'hasil_scraping.json';
    const pathOutput  = path.join(process.cwd(), namaBerkas);
    fs.writeFileSync(pathOutput, JSON.stringify(dataUntukSimpan, null, 2), 'utf-8');

    // ─── Laporan Akhir ───────────────────────────────────────────────────
    console.log('\n╔══════════════════════════════════════════════════╗');
    console.log('║              HASIL SCRAPING SELESAI             ║');
    console.log('╚══════════════════════════════════════════════════╝');
    console.log(`Total data valid : ${hasilScraping.length} bisnis`);
    console.log(`Data disimpan di : ${pathOutput}`);

    console.log('\n[TABEL HASIL]:');
    console.log('-'.repeat(90));
    console.log(`${'No'.padEnd(4)} ${'Nama Bisnis'.padEnd(30)} ${'Kategori'.padEnd(12)} ${'Provinsi'.padEnd(15)} ${'WA'.padEnd(15)} Web`);
    console.log('-'.repeat(90));
    hasilScraping.forEach((b, idx) => {
      console.log(
        `${String(idx + 1).padEnd(4)} ` +
        `${b.nama.slice(0, 29).padEnd(30)} ` +
        `${b.kategori.slice(0, 11).padEnd(12)} ` +
        `${b.provinsi.slice(0, 14).padEnd(15)} ` +
        `${(b.phone || '-').padEnd(15)} ` +
        `${b.website_status}`
      );
    });
    console.log('-'.repeat(90));

  } catch (err) {
    console.error('[FATAL ERROR]', err.message);
  } finally {
    await browser.close();
    console.log('\n[INFO] Browser ditutup. Scraping selesai.');
  }
}

// Mulai proses
jalankanScraper();
