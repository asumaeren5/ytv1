const path = require("path");
const fs = require("fs");
const {
  humanMoveAndClick,
  smartWait,
  randomWait,
  humanMoveAndClickFrame,
} = require("../core/humanizer");

/**
 * Module: Điều hướng đến trang tài khoản Google và thay đổi ảnh đại diện.
 * @param {import('puppeteer').Page} page
 * @param {string} keyword
 * @param {import('puppeteer').Browser} browser
 * @param {object} persona
 */
async function changeGoogleAvatar(page, keyword, browser, persona) {
  console.log("--- Bắt đầu Module: Thay đổi Avatar Google ---");
  try {
    const uploadDirectory = path.resolve(__dirname, "..", "..", "upload_files");
    const allFiles = fs.readdirSync(uploadDirectory);
    const imageFiles = allFiles.filter((file) =>
      /\.(jpg|jpeg|png|gif)$/i.test(file)
    );

    if (imageFiles.length === 0) {
      console.error(
        "❌ Lỗi: Không tìm thấy file ảnh nào trong thư mục 'upload_files'."
      );
      return;
    }

    const randomImage =
      imageFiles[Math.floor(Math.random() * imageFiles.length)];
    const avatarPath = path.join(uploadDirectory, randomImage);
    console.log(`🖼️  Đã chọn ngẫu nhiên ảnh: ${randomImage}`);

    await page.goto("https://myaccount.google.com/", {
      waitUntil: "networkidle2",
    });
    console.log("🌍 Đã vào trang Tài khoản Google.");
    await smartWait("after_page_load", persona);

    const personalInfoTabSelector = 'a[href="personal-info"]';
    console.log("👤 Tìm và nhấp vào tab 'Thông tin cá nhân'...");
    await page.waitForSelector(personalInfoTabSelector, { visible: true });

    await Promise.all([
      page.waitForNavigation({ waitUntil: "networkidle2" }),
      humanMoveAndClick(page, personalInfoTabSelector, persona),
    ]);

    console.log("🔄 Làm mới trang để đảm bảo ổn định...");
    await page.reload({ waitUntil: "networkidle2" });
    await smartWait("after_page_load", persona);

    console.log("📸 Đang tìm nút thay đổi ảnh...");
    const changePhotoButtonXPath =
      "//button[.//div[contains(@aria-label,'ảnh hồ sơ')]]";
    const changePhotoButton = await page.waitForSelector(
      "xpath/" + changePhotoButtonXPath,
      { visible: true }
    );

    if (!changePhotoButton)
      throw new Error("❌ Không tìm thấy nút thay đổi ảnh hồ sơ");

    await humanMoveAndClick(page, changePhotoButton, persona);
    console.log("✅ Đã click nút thay đổi ảnh hồ sơ");

    // 5. Xác định iframe modal chứa avatar
    console.log("🖼️ Chờ modal đầu tiên (Thêm ảnh) xuất hiện...");
    await randomWait(1, 2);

    let avatarFrame = page
      .frames()
      .find(
        (f) =>
          f.url().includes("/profile-picture") ||
          f.url().includes("/profile-picture/art")
      );

    if (!avatarFrame) {
      console.warn(
        "⚠️ Không tìm thấy iframe, thử dùng chính trang hiện tại..."
      );
      avatarFrame = page;
    }

    console.log("🔍 Đang tìm nút 'Thêm ảnh' trong avatarFrame...");
    const addPhotoButtonXPath =
      "//button[contains(normalize-space(.), 'Thêm ảnh')]";
    const allButtons = await avatarFrame.$$("button");
    let addPhotoBtn = null;

    for (const btn of allButtons) {
      const text = await avatarFrame.evaluate((el) => el.innerText.trim(), btn);
      if (text.includes("Thêm ảnh hồ sơ")) {
        addPhotoBtn = btn;
        break;
      }
    }

    if (addPhotoBtn) {
      await (addPhotoBtn.click
        ? addPhotoBtn.click()
        : avatarFrame.evaluate((el) => el.click(), addPhotoBtn));
      console.log("✅ Đã click nút 'Thêm ảnh hồ sơ'");
    } else {
      throw new Error("❌ Không thể thực hiện click vì addPhotoBtn bị null.");
    }
    console.log("🧪 DEBUG: Các nút có trong avatarFrame:");
    allButtons.forEach((btn, i) =>
      console.log(`[${i}] Text: '${btn.text}' | Aria: '${btn.aria}'`)
    );
    if (addPhotoBtn) {
      await humanMoveAndClickFrame(avatarFrame, addPhotoBtn, persona);
      console.log("✅ Đã click nút 'Thêm ảnh'");
    } else {
      throw new Error("❌ Không thể thực hiện click vì addPhotoBtn bị null.");
    }

    if (addPhotoBtn) {
      await humanMoveAndClickFrame(avatarFrame, addPhotoBtn, persona);
      console.log("✅ Đã click nút 'Thêm ảnh'");
    } else {
      throw new Error("❌ Không thể thực hiện click vì addPhotoBtn bị null.");
    }

    await randomWait(1, 2);
    const frames = page.frames(); // ✅ Bổ sung dòng này trước khi dùng
    const debugButtons = await avatarFrame.$$eval("button", (btns) =>
      btns.map((btn, i) => ({
        i,
        text: btn.innerText.trim(),
        aria: btn.getAttribute("aria-label") || "",
      }))
    );
    console.log("🧪 Các nút đang hiển thị trong avatarFrame:");
    debugButtons.forEach((b) =>
      console.log(`[${b.i}] Text: '${b.text}' | Aria: '${b.aria}'`)
    );
    for (const [i, frame] of frames.entries()) {
      try {
        const content = await frame.content();
        console.log(`📄 Frame #${i}: ${frame.url().slice(0, 100)}`);
        console.log(
          `🔸 Nội dung bắt đầu: ${content.slice(0, 200).replace(/\s+/g, " ")}`
        );
      } catch (err) {
        console.log(`⚠️ Không thể đọc nội dung frame #${i}: ${err.message}`);
      }
    }

    const tabXPaths = [
      "//button[contains(normalize-space(.), 'Từ máy tính')]",
      "//button[contains(normalize-space(.), 'Từ máy tính')]",
      "//button[contains(normalize-space(.), 'Tải ảnh lên')]",
      "//button[contains(normalize-space(.), 'Tải lên từ máy tính')]",
      "//button[contains(normalize-space(.), 'Upload')]",
    ];

    let fromComputerTab = null;
    let fromComputerTabXPath = null;

    for (const xpath of tabXPaths) {
      try {
        fromComputerTab = await avatarFrame.waitForSelector("xpath/" + xpath, {
          visible: true,
          timeout: 3000,
        });
        if (fromComputerTab) {
          fromComputerTabXPath = xpath; // ✅ Gán xpath đúng vào đây
          console.log(`✅ Tìm thấy tab: ${xpath}`);
          break;
        }
      } catch (err) {
        console.log(`...Không thấy tab với XPath: ${xpath}`);
      }
    }

    if (!fromComputerTab) {
      const debugTabs = await avatarFrame.$$eval("button", (btns) =>
        btns.map((btn) => ({
          text: btn.innerText.trim(),
          aria: btn.getAttribute("aria-label") || "",
        }))
      );
      console.log("🧪 Debug: Các nút khả dụng để phân tích thêm:");
      debugTabs.forEach((b, i) =>
        console.log(`[${i}] Text: '${b.text}' | Aria: '${b.aria}'`)
      );
      throw new Error("❌ Không tìm thấy tab 'Từ máy tính'.");
    }

    let retries = 5;

    while (retries-- > 0) {
      try {
        fromComputerTab = await avatarFrame.waitForSelector(
          "xpath/" + fromComputerTabXPath,
          { visible: true, timeout: 4000 }
        );
        if (fromComputerTab) break;
      } catch {
        console.log("...Giao diện chưa sẵn sàng, thử lại...");
        await randomWait(1, 2);
      }
    }

    if (!fromComputerTab) {
      throw new Error("❌ Không tìm thấy tab 'Từ máy tính'.");
    }

    await humanMoveAndClickFrame(avatarFrame, fromComputerTab, persona);
    console.log("✅ Đã chuyển sang tab 'Từ máy tính'");
    await randomWait(1, 2);
    const uploadTabXpaths = [
      "//button[contains(normalize-space(.), 'Từ máy tính')]",
      "//button[contains(normalize-space(.), 'Từ máy tính')]",
      "//button[contains(normalize-space(.), 'Tải ảnh lên')]",
    ];
    let tabBtn = null;
    for (const xpath of uploadTabXpaths) {
      try {
        tabBtn = await avatarFrame.waitForSelector("xpath/" + xpath, {
          visible: true,
          timeout: 3000,
        });
        if (tabBtn) {
          console.log(`✅ Tìm thấy tab: ${xpath}`);
          await (tabBtn.click
            ? tabBtn.click()
            : avatarFrame.evaluate((el) => el.click(), tabBtn));
          break;
        }
      } catch (err) {
        console.log(`...Không thấy tab với XPath: ${xpath}`);
      }
    }

    if (!tabBtn) {
      throw new Error("❌ Không tìm thấy tab 'Từ máy tính'.");
    }
    console.log("⏳ Đợi giao diện 'Từ máy tính' sẵn sàng...");
    await delay(1500);

    // 3. Tìm nút "Tải lên từ máy tính" (không dùng waitForSelector cứng)
    const start = Date.now();
    let uploadBtn = null;
    while (Date.now() - start < 15000) {
      const buttons = await avatarFrame.$$("button");

      for (const btn of buttons) {
        const text = await avatarFrame.evaluate(
          (el) => el.innerText.trim(),
          btn
        );
        if (
          text.includes("Tải ảnh lên") ||
          text.includes("Tải lên từ máy tính") ||
          text.includes("Upload")
        ) {
          uploadBtn = btn;
          break;
        }
      }

      if (uploadBtn) break;

      console.log("...Giao diện chưa sẵn sàng, thử lại...");
      await delay(1200);
    }

    if (!uploadBtn) {
      throw new Error("❌ Không tìm thấy nút 'Tải lên từ máy tính'.");
    }

    // 4. Click vào nút upload
    await (uploadBtn.click
      ? uploadBtn.click()
      : avatarFrame.evaluate((el) => el.click(), uploadBtn));

    console.log("✅ Đã click nút 'Tải lên từ máy tính'");
    await randomWait(1, 2);

    try {
      const fileInput = await avatarFrame.waitForSelector(
        'input[type="file"]',
        {
          visible: true,
          timeout: 10000,
        }
      );
      if (!fileInput) throw new Error("Input not found");
      await fileInput.uploadFile(avatarPath);
      console.log("✅ Đã upload ảnh thành công bằng input[type=file]");
    } catch (err) {
      console.log("⚠️ Không tìm thấy input[type=file] – thử dùng fileChooser");
      const [fileChooser] = await Promise.all([
        page.waitForFileChooser({ timeout: 10000 }),
        avatarFrame.evaluate((el) => el.click(), uploadBtn),
      ]);
      await fileChooser.accept([avatarPath]);
      console.log("✅ Đã chọn file ảnh thông qua fileChooser");
    }
    const allFrames = page.frames();
    const pickerFrame = allFrames.find(
      (f) => f.url().includes("picker") || f.url().includes("upload")
    );

    if (pickerFrame) {
      console.log("✅ Đã phát hiện iframe Google Picker hoặc upload");
      avatarFrame = pickerFrame; // Gán lại frame đang dùng
    } else {
      console.warn("⚠️ Không phát hiện frame mới – tiếp tục dùng avatarFrame");
    }
    await randomWait(1, 2);

    // Chờ nút "Tiếp theo"
    const nextButtonXPath =
      "//button[.//span[normalize-space(text())='Tiếp theo']]";
    let nextBtn;
    try {
      nextBtn = await avatarFrame.waitForSelector("xpath/" + nextButtonXPath, {
        visible: true,
        timeout: 30000,
      });

      await humanMoveAndClickFrame(avatarFrame, nextBtn, persona);
      console.log("✅ Đã click nút 'Tiếp theo'");
      await randomWait(1, 2);
    } catch (err) {
      throw new Error("❌ Không tìm thấy hoặc click được nút 'Tiếp theo'");
    }

    const saveButtonXPath = "//button[.//span[text()='Lưu làm ảnh hồ sơ']]";
    let saveButton = null;
    let maxWaitTime = 90000; // 90 giây

    while (Date.now() - start < maxWaitTime) {
      try {
        saveButton = await page.$x(saveButtonXPath);
        if (saveButton?.[0]) {
          console.log("✅ Nút 'Lưu làm ảnh hồ sơ' đã sẵn sàng");
          break;
        }
      } catch {}
      await delay(1000); // đợi thêm 1s rồi thử lại
    }

    if (!saveButton?.[0]) {
      throw new Error("❌ Không tìm thấy nút 'Lưu làm ảnh hồ sơ'");
    }

    console.log("💾 Tìm và nhấp vào nút 'Lưu làm ảnh hồ sơ'...");
    await humanMoveAndClick(page, saveButton[0], persona);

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

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = { changeGoogleAvatar };
