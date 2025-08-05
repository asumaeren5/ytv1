// src/actions/avatar.js

const path = require("path");
const fs = require("fs");
const { humanMoveAndClick, smartWait } = require("../core/humanizer");

/**
 * Module: Điều hướng đến trang tài khoản Google và thay đổi ảnh đại diện.
 * @param {import('puppeteer').Page} page
 * @param {string} keyword - Không dùng trong module này
 * @param {import('puppeteer').Browser} browser
 * @param {object} persona
 */
async function changeGoogleAvatar(page, keyword, browser, persona) {
  console.log("--- Bắt đầu Module: Thay đổi Avatar Google ---");
  try {
    // 0. Kiểm tra và chọn ảnh ngẫu nhiên
    const uploadDirectory = path.resolve(__dirname, "..", "..", "upload_files");
    const allFiles = fs.readdirSync(uploadDirectory);
    const imageFiles = allFiles.filter((file) =>
      /\.(jpg|jpeg|png|gif)$/i.test(file)
    );

    if (imageFiles.length === 0) {
      console.error(
        `❌ Lỗi: Không tìm thấy file ảnh nào trong thư mục 'upload_files'. Vui lòng thêm file ảnh để tiếp tục.`
      );
      return;
    }

    const randomImage =
      imageFiles[Math.floor(Math.random() * imageFiles.length)];
    const avatarPath = path.join(uploadDirectory, randomImage);
    console.log(`🖼️  Đã chọn ngẫu nhiên ảnh: ${randomImage}`);

    // 1. Điều hướng đến trang tài khoản Google
    await page.goto("https://myaccount.google.com/", {
      waitUntil: "networkidle2",
    });
    console.log("🌍 Đã vào trang Tài khoản Google.");
    await smartWait("after_page_load", persona);

    // 2. Click vào tab "Thông tin cá nhân"
    const personalInfoTabSelector = 'a[href="personal-info"]';
    console.log("👤 Tìm và nhấp vào tab 'Thông tin cá nhân'...");
    await page.waitForSelector(personalInfoTabSelector, { visible: true });

    await Promise.all([
      page.waitForNavigation({ waitUntil: "networkidle2" }),
      humanMoveAndClick(page, personalInfoTabSelector, persona),
    ]);

    // 3. Tìm và click vào khu vực "Ảnh hồ sơ" dựa trên văn bản
    console.log("📸 Tìm và nhấp vào khu vực 'Ảnh hồ sơ'...");
    const photoSectionXPath = "//div[contains(., 'Ảnh hồ sơ') and .//img]";
    const photoSection = await page.waitForSelector(
      "xpath/" + photoSectionXPath,
      { visible: true }
    );

    if (!photoSection) {
      throw new Error("Không tìm thấy khu vực 'Ảnh hồ sơ' để click.");
    }
    await humanMoveAndClick(page, photoSection, persona);

    // 4. (CẬP NHẬT) Chờ trực tiếp nút "Tải lên từ máy tính"
    console.log("🖼️ Chờ modal thay đổi ảnh xuất hiện...");
    const uploadButtonXPath = "//button[.//span[text()='Tải lên từ máy tính']]";
    const uploadButton = await page.waitForSelector(
      "xpath/" + uploadButtonXPath,
      { visible: true, timeout: 15000 }
    );
    console.log("✅ Modal đã xuất hiện và sẵn sàng!");

    // 5. Thao tác tải ảnh lên
    console.log(`⬆️ Chuẩn bị tải lên ảnh từ: ${avatarPath}`);
    const [fileChooser] = await Promise.all([
      page.waitForFileChooser({ timeout: 10000 }),
      uploadButton.click(),
    ]);

    await fileChooser.accept([avatarPath]);
    console.log("...Đã chọn file, đang chờ xử lý và cắt ảnh...");

    // 6. Chờ nút "Lưu làm ảnh hồ sơ" xuất hiện và click
    const saveButtonXPath = "//button[.//span[text()='Lưu làm ảnh hồ sơ']]";
    const saveButton = await page.waitForSelector("xpath/" + saveButtonXPath, {
      visible: true,
      timeout: 60000,
    });
    console.log("💾 Tìm và nhấp vào nút 'Lưu làm ảnh hồ sơ'...");
    await humanMoveAndClick(page, saveButton, persona);

    // 7. Chờ thông báo hoàn tất
    await page.waitForSelector('div[aria-live="polite"]', { timeout: 30000 });
    console.log("✅ Đã thay đổi ảnh hồ sơ thành công!");
  } catch (e) {
    console.error(`❌ Lỗi trong module Thay đổi Avatar: ${e.message}`);
    if (e.message.toLowerCase().includes("timeout")) {
      throw new Error("FATAL: Browser connection lost during Avatar change.");
    }
  }
  console.log("--- Hoàn thành Module: Thay đổi Avatar Google ---");
}

module.exports = { changeGoogleAvatar };
