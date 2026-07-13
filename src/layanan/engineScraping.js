/**
 * @fileoverview Mesin Scraping Bisnis menggunakan Playwright.
 * Mengelola proses scraping paralel, retry dengan exponential backoff,
 * deduping data, dan integrasi dengan Supabase berdasarkan pencarian kustom.
 */

const { chromium } = require('playwright');
const { createClient } = require('@supabase/supabase-js');
const EventEmitter = require('events');
const path = require('path');
const fs = require('fs');

const config = require('../config/scraperConfig');
const logger = require('./logger');
const progressTracker = require('./progressTracker');

// Inisialisasi klien Supabase Node.js
const urlProyek = 'https://irsrsixteduqdapchlbi.supabase.co';
const kunciAnon = 'sb_publishable_pXsffM5bHazhD3VCNuc2KA_mD98wVwr';
const klienSupabase = createClient(urlProyek, kunciAnon);

class ScraperEngine extends EventEmitter {
  constructor() {
    super();
    this.status = 'idle'; // 'idle' | 'running' | 'stopping'
    this.shouldStop = false;
    this.totalScraped = 0;
    this.currentTask = null;
    this.progress = progressTracker.loadProgress();
  }

  /**
   * Log ke Winston dan kirimkan ke SSE klien
   * @param {string} level - Level log ('info' | 'error' | 'warn')
   * @param {string} message - Pesan log
   */
  log(level, message) {
    logger[level](message);
    this.emit('log', `[${level.toUpperCase()}] ${message}`);
  }

  /**
   * Menghentikan proses scraping secara aman (graceful stop)
   */
  stop() {
    if (this.status === 'running') {
      this.status = 'stopping';
      this.shouldStop = true;
      this.log('info', 'Sinyal berhenti diterima. Menunggu proses aktif menyelesaikan tugas saat ini...');
    }
  }

  /**
   * Mengambil status scraper saat ini
   * @returns {Object} Status scraper
   */
  getStatus() {
    return {
      status: this.status,
      totalScraped: this.totalScraped,
      currentTask: this.currentTask,
      progress: this.progress
    };
  }

  /**
   * Fungsi helper untuk exponential backoff retry
   * @param {Function} fn - Fungsi async yang akan dieksekusi
   * @param {number} retries - Jumlah sisa percobaan ulang
   * @param {number} delay - Jeda awal dalam milidetik
   */
  async runWithRetry(fn, retries = 3, delay = 2000) {
    try {
      return await fn();
    } catch (error) {
      if (retries <= 0 || this.shouldStop) {
        throw error;
      }
      this.log('warn', `Kesalahan terdeteksi: ${error.message}. Mengulangi dalam ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return this.runWithRetry(fn, retries - 1, delay * 2);
    }
  }

  /**
   * Mengecek apakah bisnis sudah ada di database Supabase berdasarkan nama atau koordinat maps
   * @param {string} nama - Nama bisnis
   * @param {string} mapsUrl - URL Maps (koordinat)
   * @returns {Promise<boolean>} True jika duplikat
   */
  async cekDuplikatSupabase(nama, mapsUrl) {
    try {
      this.log('info', `  [DEBUG-DB] Mengecek duplikasi data untuk: "${nama}"...`);
      // 1. Cek berdasarkan Maps URL (koordinat unik)
      if (mapsUrl) {
        const { data: dataMaps, error: errMaps } = await klienSupabase
          .from('bisnis')
          .select('id')
          .eq('maps', mapsUrl)
          .limit(1);
        if (errMaps) this.log('warn', `  [DEBUG-DB] Gagal cek maps: ${errMaps.message}`);
        if (dataMaps && dataMaps.length > 0) {
          this.log('info', `  [DEBUG-DB] Duplikat terdeteksi berdasarkan URL Google Maps.`);
          return true;
        }
      }

      // 2. Cek berdasarkan nama bisnis
      if (nama) {
        const { data: dataNama, error: errNama } = await klienSupabase
          .from('bisnis')
          .select('id')
          .eq('nama', nama)
          .limit(1);
        if (errNama) this.log('warn', `  [DEBUG-DB] Gagal cek nama: ${errNama.message}`);
        if (dataNama && dataNama.length > 0) {
          this.log('info', `  [DEBUG-DB] Duplikat terdeteksi berdasarkan Nama Bisnis.`);
          return true;
        }
      }
      this.log('info', `  [DEBUG-DB] Data baru (tidak duplikat).`);
    } catch (err) {
      this.log('error', `Gagal melakukan pengecekan duplikasi Supabase: ${err.message}`);
    }
    return false;
  }

  /**
   * Memulai proses scraping secara asinkron berdasarkan parameter kustom
   * @param {string} keyword - Kata kunci bisnis
   * @param {string} region - Wilayah pencarian
   * @param {number} limit - Jumlah target pencarian
   */
  async start(keyword, region, limit) {
    if (this.status === 'running') {
      this.log('warn', 'Scraper sudah berjalan.');
      return;
    }

    this.status = 'running';
    this.shouldStop = false;

    // Load progress state untuk resume jika sesuai pencarian yang sama
    const savedProgress = progressTracker.loadProgress();
    if (savedProgress && savedProgress.keyword === keyword && savedProgress.region === region) {
      this.progress = savedProgress;
      this.log('info', `Melanjutkan progres pencarian terakhir yang tertunda di indeks ke-${this.progress.currentIndex}...`);
    } else {
      this.progress = {
        keyword,
        region,
        limit: limit || 5,
        currentIndex: 0,
        totalScraped: 0
      };
      progressTracker.saveProgress(this.progress);
    }

    this.totalScraped = this.progress.totalScraped || 0;
    this.currentTask = { keyword: this.progress.keyword, region: this.progress.region, limit: this.progress.limit };
    this.emit('status', this.status);

    this.log('info', `Memulai scraper untuk: "${this.progress.keyword}" di wilayah "${this.progress.region}" (Target: ${this.progress.limit} data)`);

    this.runScrapingProcess().catch(err => {
      this.log('error', `Fatal error pada proses scraping: ${err.message}`);
      this.status = 'idle';
      this.emit('status', this.status);
    });
  }

  /**
   * Menjalankan browser Playwright dan mencari data
   */
  async runScrapingProcess() {
    const { settings } = config;

    const queryPencarian = `${this.progress.keyword} di ${this.progress.region}`;
    this.log('info', `[WORKER] Meluncurkan browser Chromium...`);

    const browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-blink-features=AutomationControlled',
        '--disable-features=IsolateOrigins',
      ],
    });

    // Buat context dengan User-Agent desktop agar menghindari captcha/consent loop
    const konteks = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      viewport: { width: 1280, height: 800 }
    });

    const halaman = await konteks.newPage();
    
    try {
      // Step 1: Navigasi langsung ke URL pencarian Google Maps
      const searchUrl = `https://www.google.com/maps/search/${encodeURIComponent(queryPencarian)}`;
      this.log('info', `[WORKER] Navigasi ke URL pencarian Google Maps: ${searchUrl}`);
      await halaman.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: settings.timeoutMs });

      // Jeda sejenak untuk membiarkan pengalihan selesai
      this.log('info', '[WORKER] Menunggu jeda halaman (3 detik)...');
      await halaman.waitForTimeout(3000);

      this.log('info', `[WORKER] URL Halaman saat ini: ${halaman.url()}`);

      // Step 2: Menangani Google Cookie Consent Page (jika terdeteksi)
      const currentUrl = halaman.url();
      if (currentUrl.includes('consent.google.com') || (await halaman.locator('form button').count()) > 0) {
        try {
          this.log('info', '[WORKER] Halaman Cookie Consent / Syarat Ketentuan Google terdeteksi.');
          const formButtons = halaman.locator('form button');
          const count = await formButtons.count();
          this.log('info', `[WORKER] Ditemukan ${count} tombol persetujuan pada form.`);
          if (count > 0) {
            this.log('info', '[WORKER] Menyetujui syarat & ketentuan Google...');
            await formButtons.nth(count - 1).click();
            // Tunggu pengalihan kembali ke Google Maps
            this.log('info', '[WORKER] Menunggu pengalihan kembali ke Google Maps...');
            await halaman.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 15000 });
          }
        } catch (consentErr) {
          this.log('warn', `[WORKER] Gagal melakukan bypass consent page: ${consentErr.message}`);
        }
      }

      // Step 3: Tunggu pemuatan hasil pencarian
      this.log('info', '[WORKER] Mencari elemen hasil penambangan...');
      let ditemukan = false;
      try {
        // Tunggu maksimal 10 detik untuk kemunculan list tempat bisnis
        await halaman.waitForSelector('a[href*="/maps/place/"]', { timeout: 10000 });
        ditemukan = true;
        this.log('info', '[WORKER] Elemen link bisnis /maps/place/ berhasil ditemukan.');
      } catch (errWait) {
        this.log('warn', `[WORKER] Pemuatan list melampaui batas instan: ${errWait.message}. Memeriksa feed alternatif...`);
      }

      // Periksa keberadaan feed pencarian
      const selFeed = 'div[role="feed"]';
      const feedExists = await halaman.locator(selFeed).count() > 0;
      this.log('info', `[WORKER] Keberadaan panel feed pencarian: ${feedExists}`);

      // Jika tidak ada feed dan tidak ditemukan list, cek jika kata kunci tidak menghasilkan apa pun
      if (!ditemukan && !feedExists) {
        this.log('info', '[WORKER] Tidak mendeteksi feed, memeriksa halaman kosong...');
        const content = await halaman.content();
        if (content.includes('tidak dapat menemukan') || content.includes('tidak ditemukan') || content.includes('No results found')) {
          this.log('info', `[WORKER] Google Maps tidak menemukan hasil apa pun untuk: "${queryPencarian}"`);
          progressTracker.resetProgress();
          this.progress = { keyword: '', region: '', limit: 5, currentIndex: 0, totalScraped: 0 };
          return;
        }
      }

      // Step 4: Lakukan scrolling pada panel feed untuk memuat lebih banyak item
      if (feedExists || ditemukan) {
        this.log('info', '[WORKER] Memulai scrolling panel hasil untuk memuat lebih banyak data...');
        let scrollAttempts = 0;
        const selectorScroll = feedExists ? selFeed : 'body';
        
        while (scrollAttempts < 5 && !this.shouldStop) {
          this.log('info', `[WORKER] Gulir halaman ke bawah (percobaan ke-${scrollAttempts + 1}/5)...`);
          await halaman.evaluate(s => {
            const f = document.querySelector(s);
            if (f) {
              f.scrollTop = f.scrollHeight;
            } else {
              window.scrollTo(0, document.body.scrollHeight);
            }
          }, selectorScroll);
          await halaman.waitForTimeout(2000);
          scrollAttempts++;
        }
      }

      // Step 5: Ambil elemen link bisnis
      const elemenBisnis = halaman.locator('a[href*="/maps/place/"]');
      const totalItemDitemukan = await elemenBisnis.count();
      this.log('info', `[WORKER] Menemukan total ${totalItemDitemukan} tempat potensial.`);

      if (totalItemDitemukan === 0) {
        this.log('info', '[WORKER] Tidak ada bisnis yang dapat diekstrak (Indeks 0).');
        progressTracker.resetProgress();
        this.progress = { keyword: '', region: '', limit: 5, currentIndex: 0, totalScraped: 0 };
        return;
      }

      // Step 6: Scraping detail item demi item
      while (this.progress.currentIndex < totalItemDitemukan && this.totalScraped < this.progress.limit && !this.shouldStop) {
        const i = this.progress.currentIndex;
        this.log('info', `[WORKER] Memproses item ke-${i + 1}/${totalItemDitemukan}...`);

        try {
          const item = elemenBisnis.nth(i);
          this.log('info', `  [DEBUG] Menggulir ke item ke-${i + 1}...`);
          await item.scrollIntoViewIfNeeded({ timeout: 5000 }).catch((e) => this.log('warn', `  [DEBUG] Gagal scroll item: ${e.message}`));
          
          await halaman.waitForTimeout(500);
          this.log('info', `  [DEBUG] Mengklik item ke-${i + 1}...`);
          await item.click({ timeout: 5000 }).catch((e) => this.log('warn', `  [DEBUG] Gagal klik item: ${e.message}`));

          // Tunggu detail panel muncul
          this.log('info', '  [DEBUG] Menunggu pemuatan detail panel (mencari h1)...');
          await halaman.waitForSelector('h1', { timeout: 8000 });
          await halaman.waitForTimeout(2500);

          // ── Ambil Nama Bisnis ──
          const nama = await ekstrakTeks(halaman, [
            'h1[class*="fontHeadlineLarge"]',
            'h1[class*="DUwDvf"]',
            'h1'
          ]);
          this.log('info', `  [DEBUG] Nama terekstrak: "${nama}"`);

          // Validasi Data: Nama harus valid
          if (!nama || nama.length < 3 || nama.toLowerCase().includes('google') || nama.toLowerCase().includes('maps')) {
            this.log('warn', `  [SKIP] Nama bisnis tidak valid: "${nama}"`);
            this.progress.currentIndex++;
            progressTracker.saveProgress(this.progress);
            continue;
          }

          // ── Ambil Alamat ──
          const alamat = await ekstrakTeks(halaman, [
            'button[data-item-id="address"] span.Io6YTe',
            'button[aria-label*="Alamat:"]',
            '[data-item-id="address"] span'
          ]);
          this.log('info', `  [DEBUG] Alamat terekstrak: "${alamat}"`);

          // ── Ambil URL Maps (koordinat) ──
          const tautanMaps = halaman.url();
          this.log('info', `  [DEBUG] URL Maps terekstrak: "${tautanMaps}"`);

          // Validasi Data: Harus memiliki maps URL yang valid
          if (!tautanMaps || !tautanMaps.includes('/maps/place/')) {
            this.log('warn', '  [SKIP] URL Google Maps tidak valid.');
            this.progress.currentIndex++;
            progressTracker.saveProgress(this.progress);
            continue;
          }

          // Cek Duplikasi Database
          const terduplikasi = await this.cekDuplikatSupabase(nama, tautanMaps);
          if (terduplikasi) {
            this.log('info', `  [SKIP] Data duplikat terdeteksi di Supabase: "${nama}"`);
            this.progress.currentIndex++;
            progressTracker.saveProgress(this.progress);
            continue;
          }

          // ── Ambil Telepon ──
          let phone = '';
          const elTel = halaman.locator('button[data-item-id^="phone:tel:"]');
          if (await elTel.count() > 0) {
            const dataId = await elTel.first().getAttribute('data-item-id');
            phone = bersihkanNomorTelepon(dataId.replace('phone:tel:', ''));
          }
          this.log('info', `  [DEBUG] Telepon terekstrak: "${phone}"`);

          // ── Ambil Website (Simpan URL jika ada, jika tidak 'Belum Punya') ──
          let website_status = 'Belum Punya';
          const elWeb = halaman.locator('a[data-item-id="authority"], a[aria-label*="Situs Web"]');
          if (await elWeb.count() > 0) {
            const href = await elWeb.first().getAttribute('href').catch(() => '');
            if (href && (href.startsWith('http://') || href.startsWith('https://'))) {
              website_status = href;
            } else {
              website_status = 'Sudah Punya';
            }
          }
          this.log('info', `  [DEBUG] Website terekstrak: "${website_status}"`);

          // ── Ambil Instagram (jika ada) ──
          let instagram = '';
          try {
            const elIg = halaman.locator('a[href*="instagram.com"]');
            if (await elIg.count() > 0) {
              const hrefIg = await elIg.first().getAttribute('href') || '';
              const match = hrefIg.match(/instagram\.com\/([A-Za-z0-9._]+)/);
              if (match && match[1] && !['p', 'reel', 'stories'].includes(match[1])) {
                instagram = match[1];
              }
            }
          } catch (_) {}
          this.log('info', `  [DEBUG] Instagram terekstrak: "${instagram}"`);

          // Hanya mengambil data sesuai kebutuhan database (10 kolom utama)
          const dataBisnis = {
            id: `biz-${Date.now()}-${i}-${Math.floor(Math.random() * 1000)}`,
            nama,
            owner: 'Pemilik Bisnis',
            kategori: this.progress.keyword,
            phone: phone || '',
            instagram: instagram || '',
            maps: tautanMaps,
            provinsi: this.progress.region,
            website_status,
            pitch_status: 'Belum Ditawari'
          };

          // Simpan ke Supabase
          this.log('info', '  [DEBUG] Menyimpan data ke Supabase...');
          const { error: insertErr } = await klienSupabase
            .from('bisnis')
            .insert([dataBisnis]);

          if (insertErr) {
            this.log('error', `Gagal menyimpan data ke Supabase: ${insertErr.message}`);
          } else {
            this.totalScraped++;
            this.progress.totalScraped = this.totalScraped;
            this.log('info', `  [SIMPAN] Berhasil menambang bisnis: "${nama}" | WA: ${phone || '-'} | Web: ${website_status}`);
          }

          // Majukan indeks tugas
          this.progress.currentIndex++;
          progressTracker.saveProgress(this.progress);

        } catch (itemErr) {
          this.log('error', `Gagal mengekstrak detail bisnis ke-${i + 1}: ${itemErr.message}`);
          this.progress.currentIndex++;
          progressTracker.saveProgress(this.progress);
        }
      }

      if (this.totalScraped >= this.progress.limit || this.progress.currentIndex >= totalItemDitemukan) {
        this.log('info', `Scraping selesai! Berhasil mengumpulkan ${this.totalScraped} bisnis.`);
        progressTracker.resetProgress();
        this.progress = { keyword: '', region: '', limit: 5, currentIndex: 0, totalScraped: 0 };
      }

    } catch (globalErr) {
      this.log('error', `Gagal mengeksekusi proses scraping: ${globalErr.message}`);
      this.log('error', `Detail Stack Trace: ${globalErr.stack}`);
      throw globalErr;
    } finally {
      await browser.close();
      this.status = 'idle';
      this.currentTask = null;
      this.emit('status', this.status);
      this.log('info', 'Mesin browser ditutup. Scraper kembali nonaktif.');
    }
  }
}

// ─── Fungsi Pembantu ──────────────────────────────────────────────────────────

/**
 * Ekstrak teks dari selektor pertama yang berhasil ditemukan
 */
const ekstrakTeks = async (halaman, selektors) => {
  for (const sel of selektors) {
    try {
      const el = halaman.locator(sel).first();
      if (await el.count() > 0) {
        const txt = await el.textContent({ timeout: 2000 });
        if (txt && txt.trim().length > 1) return txt.trim();
      }
    } catch (_) {}
  }
  return '';
};

/**
 * Menormalisasi format nomor telepon Indonesia ke format standar (diawali 08 / 021 dll)
 */
const bersihkanNomorTelepon = (nomor = '') => {
  let bersih = nomor.replace(/\D/g, '');
  if (bersih.startsWith('62')) {
    bersih = '0' + bersih.slice(2);
  }
  return bersih;
};

const engine = new ScraperEngine();
module.exports = engine;
