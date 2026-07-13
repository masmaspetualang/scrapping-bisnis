/**
 * @fileoverview Modul logging menggunakan Winston.
 * Mencatat informasi aktivitas scraper ke konsol dan file log lokal.
 */

const winston = require('winston');
const path = require('path');
const fs = require('fs');

// Pastikan folder src/data ada untuk menyimpan file log
const logDirectory = path.join(__dirname, '../data');
if (!fs.existsSync(logDirectory)) {
  fs.mkdirSync(logDirectory, { recursive: true });
}

/**
 * Konfigurasi Winston Logger.
 * Menyediakan logging ke file 'scraper.log', 'error.log' (hanya error), dan output Console.
 */
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'business-scraper' },
  transports: [
    // Menulis semua log level info ke bawah ke scraper.log
    new winston.transports.File({
      filename: path.join(logDirectory, 'scraper.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    // Menulis log level error ke error.log
    new winston.transports.File({
      filename: path.join(logDirectory, 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    // Menampilkan log berwarna ke konsol
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message }) => {
          return `[${timestamp}] ${level}: ${message}`;
        })
      )
    })
  ]
});

module.exports = logger;
