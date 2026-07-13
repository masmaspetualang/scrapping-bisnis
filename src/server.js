/**
 * @fileoverview Server Express API untuk kontrol Scraper.
 * Menyediakan endpoint kontrol, pemantauan progress, log real-time SSE, dan query data ter-scrape.
 */

const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const engine = require('./layanan/engineScraping');
const logger = require('./layanan/logger');

const app = express();
const PORT = 5001;

// Inisialisasi klien Supabase Node.js untuk endpoint /business
const urlProyek = 'https://irsrsixteduqdapchlbi.supabase.co';
const kunciAnon = 'sb_publishable_pXsffM5bHazhD3VCNuc2KA_mD98wVwr';
const klienSupabase = createClient(urlProyek, kunciAnon);

app.use(cors());
app.use(express.json());

/**
 * Health Check API.
 * Digunakan oleh frontend untuk mengecek apakah backend server aktif.
 */
app.get('/api/health', (req, res) => {
  res.json({ status: 'aktif', mode: 'src-based' });
});

/**
 * POST /scrape/start
 * Memulai mesin pencari/scraper secara asinkron di latar belakang.
 */
app.post('/scrape/start', (req, res) => {
  const { keyword, region, limit } = req.body;

  if (!keyword || !region) {
    return res.status(400).json({ success: false, message: 'Parameter keyword dan region wajib diisi.' });
  }

  try {
    if (engine.status === 'running') {
      return res.status(400).json({ success: false, message: 'Scraper sudah berjalan di latar belakang.' });
    }
    engine.start(keyword, region, parseInt(limit, 10) || 5);
    res.json({ success: true, message: 'Scraper berhasil diaktifkan di latar belakang.' });
  } catch (error) {
    logger.error(`Error start endpoint: ${error.message}`);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /scrape/stop
 * Menghentikan scraper secara aman (graceful stop).
 */
app.post('/scrape/stop', (req, res) => {
  try {
    if (engine.status !== 'running') {
      return res.status(400).json({ success: false, message: 'Scraper sedang tidak aktif.' });
    }
    engine.stop();
    res.json({ success: true, message: 'Sinyal penghentian berhasil dikirim ke engine scraper.' });
  } catch (error) {
    logger.error(`Error stop endpoint: ${error.message}`);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /scrape/status
 * Memantau status dan progres scraping saat ini.
 */
app.get('/scrape/status', (req, res) => {
  try {
    res.json({ success: true, ...engine.getStatus() });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /scrape/stream (Server-Sent Events)
 * Mengalirkan log aktivitas secara real-time ke panel konsol frontend.
 */
app.get('/scrape/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');

  // Kirim koneksi sukses awal
  res.write(`data: ${JSON.stringify({ type: 'log', message: '[SISTEM] Terhubung dengan server log.' })}\n\n`);

  // Handler untuk mengalirkan log
  const logHandler = (logLine) => {
    res.write(`data: ${JSON.stringify({ type: 'log', message: logLine })}\n\n`);
  };

  // Handler untuk sinkronisasi perubahan status
  const statusHandler = (status) => {
    res.write(`data: ${JSON.stringify({ type: 'status', status })}\n\n`);
  };

  // Daftarkan listener ke engine events
  engine.on('log', logHandler);
  engine.on('status', statusHandler);

  // Jika koneksi ditutup oleh browser
  req.on('close', () => {
    engine.off('log', logHandler);
    engine.off('status', statusHandler);
    res.end();
  });
});

/**
 * GET /business?page=1&limit=100
 * Mengambil data bisnis yang sudah dikumpulkan dari Supabase secara ter-paginasi.
 */
app.get('/business', async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 100;
  const offset = (page - 1) * limit;

  try {
    const { data, count, error } = await klienSupabase
      .from('bisnis')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    res.json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        total: count,
        pages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    logger.error(`Error querying business data: ${error.message}`);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /business/all
 * Menghapus seluruh data bisnis dari Supabase secara instan.
 */
app.delete('/business/all', async (req, res) => {
  try {
    const { error } = await klienSupabase
      .from('bisnis')
      .delete()
      .neq('id', 'placeholder_non_existent');

    if (error) throw error;

    res.json({ success: true, message: 'Seluruh data bisnis di Supabase berhasil dihapus secara instan.' });
  } catch (error) {
    logger.error(`Error deleting all business data: ${error.message}`);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Jalankan Express Server
app.listen(PORT, () => {
  logger.info(`Express server running on http://localhost:${PORT}`);
});
