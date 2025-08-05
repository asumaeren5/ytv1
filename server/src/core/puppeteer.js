// src/core/puppeteer.js

const puppeteer = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");

puppeteer.use(StealthPlugin());

/**
 * Khởi chạy trình duyệt với kích thước cửa sổ động
 * @param {string} profilePath - Đường dẫn đến thư mục profile
 * @param {object} viewport - Đối tượng viewport ({ width, height }) để thiết lập kích thước
 * @returns {Promise<import('puppeteer').Browser>}
 */
async function launchBrowser(profilePath, viewport) {
  console.log(`🚀 Khởi chạy trình duyệt với profile: ${profilePath}`);

  // Tính toán kích thước cửa sổ dựa trên viewport
  // Thêm một chút không gian cho các thanh công cụ, viền của trình duyệt
  // Nếu không có viewport, dùng kích thước mặc định
  const windowWidth = viewport ? viewport.width : 1280; // Thêm padding ngang
  const windowHeight = viewport ? viewport.height / 2 : 720; // Thêm padding dọc

  const browser = await puppeteer.launch({
    headless: false,
    args: [
      `--window-size=${windowWidth},${windowHeight}`,
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-accelerated-2d-canvas",
      "--disable-gpu",
      "--disable-features=IsolateOrigins,site-per-process",
    ],
    userDataDir: profilePath,
  });

  return browser;
}

module.exports = { launchBrowser };
