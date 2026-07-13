/**
 * @fileoverview Konfigurasi untuk Business Scraper.
 * Menyimpan opsi penanganan worker & retry.
 */

module.exports = {
  /**
   * Pengaturan Operasional Scraper.
   */
  settings: {
    /** Jumlah maksimal worker / proses browser paralel */
    maxWorkers: 2,
    /** Batas waktu tunggu (timeout) dalam milidetik (30 detik) */
    timeoutMs: 30000,
    /** Jumlah percobaan ulang (retry) jika terjadi kegagalan pemuatan halaman */
    maxRetries: 3,
    /** Jeda dasar (milidetik) untuk mekanisme retry exponential backoff */
    baseDelayMs: 2000
  }
};
