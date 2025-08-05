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

    // 3. Làm mới trang để đảm bảo trạng thái ổn định
    console.log("🔄 Làm mới trang để đảm bảo ổn định...");
    await page.reload({ waitUntil: "networkidle2" });
    await smartWait("after_page_load", persona);

    // 4. Tìm và click vào nút thay đổi ảnh hồ sơ
    console.log("📸 Đang tìm nút thay đổi ảnh...");
    const changePhotoButtonXPath =
      "//button[.//div[contains(@aria-label,'ảnh hồ sơ')]]";

    const changePhotoButton = await page.waitForSelector(
      "xpath/" + changePhotoButtonXPath,
      { visible: true }
    );

    if (!changePhotoButton) {
      throw new Error("❌ Không tìm thấy nút thay đổi ảnh hồ sơ");
    }

    await humanMoveAndClick(page, changePhotoButton, persona);
    console.log("✅ Đã click nút thay đổi ảnh hồ sơ");

    // 5. (CẬP NHẬT) Chờ trực tiếp modal tải ảnh lên xuất hiện
    // 5. Chờ modal và nút "Thêm ảnh hồ sơ" xuất hiện
    console.log("🖼️ Chờ modal tải ảnh lên xuất hiện...");
    await page.screenshot({ path: "debug_avatar_step.png", fullPage: true });
    console.log(
      "📸 Đã chụp ảnh màn hình debug, kiểm tra debug_avatar_step.png"
    );
    // Dùng XPath chuẩn với waitForSelector
    const uploadButtonXPath =
      "//div[@role='button' and (contains(., 'Thêm') or contains(., 'Thay đổi'))]";

    await page.waitForSelector(`xpath/${uploadButtonXPath}`, {
      visible: true,
      timeout: 20000,
    });
    console.log("✅ Modal tải ảnh đã xuất hiện!");

    // 6. Click nút để mở file input
    await page.$eval(`xpath/${uploadButtonXPath}`, (el) => el.click());

    // 7. Upload file qua input[type=file]
    const fileInput = await page.waitForSelector('input[type="file"]', {
      visible: true,
      timeout: 10000,
    });
    await fileInput.uploadFile(avatarPath);
    console.log("...Đã chọn file, đang chờ xử lý và cắt ảnh...");

    // 8. Chờ nút "Lưu làm ảnh hồ sơ" xuất hiện và click
    const saveButtonXPath = "//button[.//span[text()='Lưu làm ảnh hồ sơ']]";
    await page.waitForSelector(`xpath/${saveButtonXPath}`, {
      visible: true,
      timeout: 60000,
    });
    await page.$eval(`xpath/${saveButtonXPath}`, (el) => el.click());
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
