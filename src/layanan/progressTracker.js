/**
 * @fileoverview Modul manajemen progress scraping (Resume capability).
 * Menyimpan status iterasi terakhir (wilayah, kota, kategori) agar proses dapat dilanjutkan jika terhenti.
 */

const fs = require('fs');
const path = require('path');
const logger = require('./logger');

const progressFilePath = path.join(__dirname, '../data/scraper_progress.json');

/**
 * Default progress data structure.
 */
const defaultProgress = {
  currentWilayahIndex: 0,
  currentKotaIndex: 0,
  currentKategoriIndex: 0,
  totalScraped: 0,
  lastRunTimestamp: null
};

/**
 * Memuat progress scraping terakhir dari file lokal.
 * 
 * @returns {Object} Progress data.
 */
const loadProgress = () => {
  try {
    if (fs.existsSync(progressFilePath)) {
      const rawData = fs.readFileSync(progressFilePath, 'utf8');
      return JSON.parse(rawData);
    }
  } catch (error) {
    logger.error(`Gagal membaca file progress: ${error.message}`);
  }
  return { ...defaultProgress };
};

/**
 * Menyimpan progress scraping saat ini ke file lokal.
 * 
 * @param {Object} progressData - Status progress yang akan disimpan.
 */
const saveProgress = (progressData) => {
  try {
    const dataToSave = {
      ...progressData,
      lastRunTimestamp: new Date().toISOString()
    };
    fs.writeFileSync(progressFilePath, JSON.stringify(dataToSave, null, 2), 'utf8');
    logger.info(`Progress berhasil disimpan: WilayahIdx=${progressData.currentWilayahIndex}, KotaIdx=${progressData.currentKotaIndex}, KategoriIdx=${progressData.currentKategoriIndex}`);
  } catch (error) {
    logger.error(`Gagal menyimpan file progress: ${error.message}`);
  }
};

/**
 * Mereset progress scraping kembali ke awal.
 */
const resetProgress = () => {
  try {
    if (fs.existsSync(progressFilePath)) {
      fs.unlinkSync(progressFilePath);
    }
    logger.info('Progress scraping berhasil direset ke nilai awal.');
  } catch (error) {
    logger.error(`Gagal mereset file progress: ${error.message}`);
  }
};

module.exports = {
  loadProgress,
  saveProgress,
  resetProgress
};
