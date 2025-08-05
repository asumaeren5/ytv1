// src/managers/profileManager.js

const path = require("path");
const fs = require("fs");
const { launchBrowser } = require("../core/puppeteer");

const COMMON_VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 393, height: 873 },
  { width: 414, height: 896 },
  { width: 375, height: 812 },
  { width: 393, height: 852 },
  { width: 412, height: 915 },
  { width: 360, height: 780 },
  { width: 360, height: 640 },
  { width: 428, height: 926 },
  { width: 414, height: 895 },
  { width: 375, height: 667 },
  { width: 320, height: 568 },
  { width: 412, height: 847 },
  { width: 412, height: 824 },
  { width: 412, height: 732 },
  { width: 360, height: 740 },
  { width: 480, height: 853 },
  { width: 414, height: 736 },
  { width: 360, height: 760 },
  { width: 360, height: 720 },
  { width: 375, height: 800 },
  { width: 375, height: 760 },
  { width: 430, height: 932 },
  { width: 393, height: 780 },
  { width: 400, height: 800 },
  { width: 404, height: 896 },
  { width: 414, height: 880 },
  { width: 418, height: 896 },
  { width: 420, height: 915 },
  { width: 430, height: 920 },
  { width: 440, height: 930 },
  { width: 444, height: 915 },
  { width: 445, height: 915 },
  { width: 450, height: 940 },
  { width: 480, height: 960 },
  { width: 320, height: 600 },
  { width: 360, height: 900 },
  { width: 360, height: 850 },
  { width: 375, height: 900 },
  { width: 375, height: 880 },
  { width: 412, height: 860 },
  { width: 414, height: 912 },
  { width: 428, height: 900 },
  { width: 430, height: 900 },
  { width: 440, height: 920 },
  { width: 444, height: 910 },
  { width: 360, height: 870 },
  { width: 375, height: 830 },
];

/**
 * Tạo một phiên làm việc (session) cho một profile cụ thể
 * @param {string} profileId - Tên định danh cho profile (ví dụ: 'user_01')
 * @returns {Promise<{browser: import('puppeteer').Browser, page: import('puppeteer').Page}>}
 */
async function createProfileSession(profileId) {
  // Tạo đường dẫn tuyệt đối đến thư mục profile
  const profilePath = path.resolve(
    __dirname,
    "..",
    "..",
    "profiles",
    profileId
  );

  // Đảm bảo thư mục profile tồn tại
  if (!fs.existsSync(profilePath)) {
    console.log(`📂 Tạo thư mục profile mới tại: ${profilePath}`);
    fs.mkdirSync(profilePath, { recursive: true });
  }

  // 1. Chọn một viewport ngẫu nhiên TRƯỚC KHI khởi chạy trình duyệt
  const viewport =
    COMMON_VIEWPORTS[Math.floor(Math.random() * COMMON_VIEWPORTS.length)];
  console.log(
    `🖥️  Thiết lập viewport ngẫu nhiên: ${viewport.width}x${viewport.height}`
  );

  // 2. Truyền viewport đã chọn vào hàm launchBrowser
  const browser = await launchBrowser(profilePath, viewport);
  const page = (await browser.pages())[0];

  // 3. Thiết lập viewport cho trang web để render đúng
  await page.setViewport(viewport);

  console.log("✅ Phiên làm việc đã sẵn sàng!");
  return { browser, page };
}

module.exports = { createProfileSession };
