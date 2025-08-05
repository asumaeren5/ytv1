// main.js

const { createProfileSession } = require("./src/managers/profileManager");
const { decideNextAction } = require("./src/managers/strategyManager");
const { checkAndLogin } = require("./src/core/auth");
const { getDynamicPersona } = require("./src/personas/userPersona");
require("dotenv").config();

const USERNAME = process.env.EUSERNAME;
const PASSWORD = process.env.EPASSWORD;
const MAX_RESTARTS = 3; // Giới hạn số lần khởi động lại để tránh vòng lặp vô hạn

async function runSession(profileId) {
  let browser;
  try {
    const persona = getDynamicPersona();
    const session = await createProfileSession(profileId);
    browser = session.browser;
    const page = session.page;

    // Lắng nghe sự kiện trình duyệt bị ngắt kết nối
    browser.on("disconnected", () => {
      console.warn("❌ BRW_EVENT: Trình duyệt đã bị ngắt kết nối!");
    });

    await checkAndLogin(page, USERNAME, PASSWORD, persona);

    const strategy = decideNextAction();
    console.log(`🎯 Hành động được chọn: ${strategy.name}`);

    const keyword =
      strategy.keywords[Math.floor(Math.random() * strategy.keywords.length)];

    await strategy.action(page, keyword, browser, persona);

    console.log("✅ Kịch bản trong phiên này đã hoàn thành!");
    return true; // Báo hiệu phiên thành công
  } catch (error) {
    console.error("❌ Đã xảy ra lỗi trong phiên làm việc:", error.message);
    // Nếu là lỗi nghiêm trọng, báo hiệu để khởi động lại
    if (error.message.includes("FATAL")) {
      return false; // Báo hiệu phiên thất bại, cần khởi động lại
    }
    return true; // Các lỗi khác không cần khởi động lại, kết thúc luôn
  } finally {
    if (browser && browser.isConnected()) {
      await browser.close();
      console.log("🔚 Trình duyệt đã được đóng.");
    }
  }
}

async function main() {
  const profileId = "user_01";
  let restartCount = 0;

  while (restartCount < MAX_RESTARTS) {
    console.log(
      `\n--- Bắt đầu phiên làm việc (Lần ${
        restartCount + 1
      }/${MAX_RESTARTS}) ---`
    );
    const success = await runSession(profileId);

    if (success) {
      console.log("🎉🎉🎉 TOÀN BỘ KỊCH BẢN ĐÃ HOÀN THÀNH NHIỆM VỤ! 🎉🎉🎉");
      break; // Thoát khỏi vòng lặp nếu phiên thành công
    }

    restartCount++;
    if (restartCount < MAX_RESTARTS) {
      console.log(`...Chờ 10 giây trước khi khởi động lại trình duyệt...`);
      await new Promise((resolve) => setTimeout(resolve, 10000));
    }
  }

  if (restartCount >= MAX_RESTARTS) {
    console.error(
      "❌ Đã đạt đến số lần khởi động lại tối đa. Dừng chương trình."
    );
  }
}

main();
