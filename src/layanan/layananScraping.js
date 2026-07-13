/**
 * @fileoverview Layanan frontend untuk berkomunikasi dengan API Scraper di backend.
 */

/**
 * Memulai proses scraping dengan mengirimkan permintaan POST ke server Express
 * dan menghubungkan EventSource ke log stream server.
 * 
 * @param {string} keyword - Kata kunci bisnis
 * @param {string} region - Wilayah pencarian
 * @param {number} limit - Jumlah target pencarian
 * @param {Function} onLog - Callback untuk menampilkan baris log real-time ke UI
 * @param {Object} refSseSource - Referensi React useRef untuk menyimpan instance EventSource
 * @returns {Promise<boolean>} Resolves ketika status kembali ke 'idle'
 */
export const mulaiScrapingLangsung = async (keyword, region, limit, onLog, refSseSource) => {
  // Panggil endpoint /scrape/start untuk menyalakan scraper dengan parameter kustom
  const startRes = await fetch('http://localhost:5001/scrape/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keyword, region, limit })
  });

  if (!startRes.ok) {
    const errorData = await startRes.json();
    throw new Error(errorData.message || 'Gagal menjalankan scraper.');
  }

  // Buka stream SSE untuk mendengarkan log real-time dari engine
  return new Promise((resolve, reject) => {
    const eventSource = new EventSource('http://localhost:5001/scrape/stream');
    refSseSource.current = eventSource;

    eventSource.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === 'log') {
          onLog(payload.message);
        } else if (payload.type === 'status') {
          if (payload.status === 'idle') {
            eventSource.close();
            resolve(true);
          }
        }
      } catch (err) {
        onLog(event.data);
      }
    };

    eventSource.onerror = (err) => {
      eventSource.close();
      reject(new Error('Koneksi stream log terputus dari server.'));
    };
  });
};

/**
 * Mengirimkan permintaan POST ke server untuk menghentikan proses scraping secara aman.
 * 
 * @returns {Promise<boolean>}
 */
export const hentikanScraping = async () => {
  const stopRes = await fetch('http://localhost:5001/scrape/stop', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  if (!stopRes.ok) {
    const errorData = await stopRes.json();
    throw new Error(errorData.message || 'Gagal menghentikan scraper.');
  }
  return true;
};

/**
 * Mengambil status scraper saat ini dari backend server.
 * 
 * @returns {Promise<Object>} Status data scraper
 */
export const dapatkanStatusScraping = async () => {
  const statusRes = await fetch('http://localhost:5001/scrape/status');
  if (!statusRes.ok) {
    throw new Error('Gagal mengambil status scraper.');
  }
  return await statusRes.json();
};

/**
 * Mengirimkan permintaan DELETE ke server untuk menghapus semua data bisnis di database.
 * 
 * @returns {Promise<boolean>}
 */
export const hapusSemuaBisnisAPI = async () => {
  const res = await fetch('http://localhost:5001/business/all', {
    method: 'DELETE'
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Gagal menghapus data dari server.');
  }
  return true;
};
