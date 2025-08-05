// src/actions/alerts.js

const {
  humanLikeTyping,
  smartWait,
  randomWait,
  humanMoveAndClick,
  performDistraction,
} = require("../core/humanizer");
const { getAlertKeywords } = require("../utils/keywordProvider");

// --- CÁC HÀNH ĐỘNG CON (SUB-ACTIONS) ---

/**
 * Hành động: Quản lý một thông báo đã có (sửa hoặc xóa)
 * @param {import('puppeteer').Page} page
 * @param {object} persona
 */
async function manageExistingAlert(page, persona) {
  const existingAlerts = await page.$$("div.delivery_settings_view");
  if (existingAlerts.length === 0) {
    console.log("...Không có thông báo nào để quản lý.");
    return;
  }

  const randomAlert =
    existingAlerts[Math.floor(Math.random() * existingAlerts.length)];
  const keywordHandle = await randomAlert.$("span[tabindex='0']");
  const keywordText = await keywordHandle.evaluate((el) => el.innerText);

  await randomAlert.evaluate((el) =>
    el.scrollIntoView({ block: "center", inline: "center" })
  );
  await randomWait(1, 2.5);

  const choice = Math.random();

  if (choice < 0.5) {
    // KỊCH BẢN: XÓA
    console.log(`🗑️ Chuẩn bị xóa thông báo cho: "${keywordText}"`);
    const deleteButton = await randomAlert.$(".delete_button");
    if (deleteButton) {
      await page.waitForFunction(
        (el) => {
          const rect = el.getBoundingClientRect();
          return (
            rect.top >= 0 &&
            rect.left >= 0 &&
            rect.bottom <= window.innerHeight &&
            rect.right <= window.innerWidth
          );
        },
        { timeout: 5000 },
        deleteButton
      );
      await humanMoveAndClick(page, deleteButton, persona);
      try {
        await page.waitForFunction(
          (el) => !el.isConnected,
          { timeout: 10000 },
          randomAlert
        );
        console.log(`✅ Đã xóa và xác minh thông báo "${keywordText}".`);
      } catch (e) {
        console.warn(
          "⚠️ Đã xóa, nhưng không thể xác minh. Có thể do giao diện cập nhật chậm."
        );
      }
    }
  } else {
    // KỊCH BẢN: SỬA
    console.log(`✏️ Chuẩn bị sửa thông báo cho: "${keywordText}"`);
    const editButton = await randomAlert.$(".edit_button");
    if (editButton) {
      await page.waitForFunction(
        (el) => {
          const rect = el.getBoundingClientRect();
          return (
            rect.top >= 0 &&
            rect.left >= 0 &&
            rect.bottom <= window.innerHeight &&
            rect.right <= window.innerWidth
          );
        },
        { timeout: 5000 },
        editButton
      );
      await humanMoveAndClick(page, editButton, persona);
      await smartWait("after_page_load", persona);

      const now = new Date();
      const updatedKeyword = `${
        keywordText.split(" (cập nhật")[0]
      } (cập nhật ${now.getHours()}:${String(now.getMinutes()).padStart(
        2,
        "0"
      )})`;

      const alertInputSelector = '#query_div input[type="text"]';
      await page.click(alertInputSelector, { clickCount: 3 });
      await page.keyboard.press("Backspace");
      await humanLikeTyping(page, alertInputSelector, updatedKeyword, persona);

      await page.click("div.main-page");
      await randomWait(0.5, 1);

      const updateButtonSelector = "span#save_alert:not(.jfk-button-disabled)";
      await page.waitForSelector(updateButtonSelector, { visible: true });
      await humanMoveAndClick(page, updateButtonSelector, persona);

      try {
        const updatedAlertXPath = `//span[contains(text(), "${updatedKeyword}")]`;
        await page.waitForSelector("xpath/" + updatedAlertXPath, {
          timeout: 10000,
        });
        console.log(
          `✅ Đã cập nhật và xác minh thông báo thành: "${updatedKeyword}".`
        );
      } catch (e) {
        console.warn(
          `✅ Đã cập nhật thông báo thành: "${updatedKeyword}", nhưng không thể xác minh.`
        );
      }
    }
  }
}

/**
 * Hành động: Tạo một thông báo mới, tránh trùng lặp
 * @param {import('puppeteer').Page} page
 * @param {object} persona
 */
async function createNewAlert(page, persona) {
  const existingAlertElements = await page.$$(
    "div.delivery_settings_view span[tabindex='0']"
  );
  const existingKeywords = await Promise.all(
    existingAlertElements.map((handle) =>
      handle.evaluate((el) => el.innerText.trim().toLowerCase())
    )
  );

  const allPossibleKeywords = getAlertKeywords();
  const newKeywords = allPossibleKeywords.filter(
    (k) => !existingKeywords.some((ek) => ek.startsWith(k.trim().toLowerCase()))
  );

  if (newKeywords.length === 0) {
    console.log(
      "...Tất cả các từ khóa gợi ý đã được tạo thông báo. Bỏ qua việc tạo mới."
    );
    return;
  }

  const alertKeyword =
    newKeywords[Math.floor(Math.random() * newKeywords.length)];
  console.log(`➕ Chuẩn bị tạo thông báo cho: "${alertKeyword}"`);

  const alertInputSelector = '#query_div input[type="text"]';
  await page.waitForSelector(alertInputSelector, { visible: true });
  await page.click(alertInputSelector, { clickCount: 3 });
  await page.keyboard.press("Backspace");
  await humanLikeTyping(page, alertInputSelector, alertKeyword, persona);
  await smartWait("before_major_click", persona);

  const createButtonSelector = "span#create_alert:not(.jfk-button-disabled)";
  await page.waitForSelector(createButtonSelector, { visible: true });
  await humanMoveAndClick(page, createButtonSelector, persona);
  console.log(`✅ Đã tạo thông báo cho "${alertKeyword}".`);

  try {
    const newAlertXPath = `//span[contains(text(), "${alertKeyword}")]`;
    await page.waitForSelector("xpath/" + newAlertXPath, { timeout: 10000 });
  } catch (verificationError) {
    console.warn("⚠️ Không thể xác minh thông báo mới. Bỏ qua và tiếp tục.");
  }
}

/**
 * Hành động: Tò mò xem và thay đổi cài đặt chung (Phiên bản kiên nhẫn hơn)
 * @param {import('puppeteer').Page} page
 * @param {object} persona
 */
async function checkAndChangeSettings(page, persona) {
  console.log("⚙️ Chuẩn bị xem và thay đổi cài đặt chung...");
  try {
    const settingsButton = await page.$(".user_settings_trigger");
    if (!settingsButton) throw new Error("Không tìm thấy nút cài đặt.");

    await humanMoveAndClick(page, settingsButton, persona);
    await page.waitForSelector('div[role="dialog"]', {
      visible: true,
      timeout: 10000,
    }); // Tăng thời gian chờ
    await smartWait("after_page_load", persona);

    if (Math.random() < 0.5) {
      console.log("...Quyết định thay đổi một cài đặt ngẫu nhiên.");
      const digestCheckbox = await page.$('input[type="checkbox"]');
      if (digestCheckbox) {
        await digestCheckbox.click();
        await randomWait(1, 2);
      }
    } else {
      console.log("...Chỉ xem cài đặt rồi đóng lại.");
    }

    const doneButton = await page.$(
      'div.jfk-dialog-buttons button[name="done"]'
    );
    if (doneButton) {
      await doneButton.click();
    } else {
      await page.keyboard.press("Escape");
    }
    console.log("✅ Đã đóng cài đặt.");
  } catch (e) {
    console.warn(
      `⚠️ Lỗi khi tương tác với cài đặt: ${e.message}. Bỏ qua hành động này.`
    );
    await page.keyboard.press("Escape").catch(() => {}); // Cố gắng đóng dialog nếu nó bị kẹt
  }
}

/**
 * (HÀM MỚI) Hành động: Làm mới sạch trang
 * @param {import('puppeteer').Page} page
 */
async function performCleanRefresh(page) {
  console.log("🔄 Thực hiện làm mới sạch trang để tăng ổn định...");
  const currentUrl = page.url();
  await page.goto("about:blank");
  await randomWait(0.5, 1);
  await page.goto(currentUrl, { waitUntil: "networkidle2" });
  console.log("✅ Đã làm mới sạch trang.");
}

/**
 * Module chính: Tương tác với Google Alerts trong một khoảng thời gian dài
 * @param {import('puppeteer').Page} page
 * @param {string} keyword - Không dùng
 * @param {import('puppeteer').Browser} browser
 * @param {object} persona
 */
async function createGoogleAlerts(page, keyword, browser, persona) {
  const startTime = Date.now();
  const totalDuration =
    Math.floor(Math.random() * (12 * 60 - 8 * 60 + 1)) + 8 * 60;
  console.log(
    `--- Bắt đầu Module: Google Alerts (Thời lượng: ${Math.round(
      totalDuration / 60
    )} phút) ---`
  );

  try {
    await page.goto("https://www.google.com", { waitUntil: "networkidle2" });
    await humanLikeTyping(page, 'textarea[name="q"]', "google alerts", persona);
    await page.keyboard.press("Enter");
    await page.waitForNavigation({ waitUntil: "networkidle2" });

    const firstResultSelector = "//div[@id='search']//a[h3]";
    await page.waitForSelector("xpath/" + firstResultSelector, {
      timeout: 15000,
    });
    const [firstResult] = await page.$$("xpath/" + firstResultSelector);
    if (!firstResult) throw new Error("Không tìm thấy link Google Alerts.");

    const alertPageUrl = await firstResult.evaluate((a) => a.href);
    await page.goto(alertPageUrl, { waitUntil: "networkidle2" });
    console.log("✅ Đã vào trang Google Alerts.");
    await smartWait("after_page_load", persona);

    let lastActionName = null;

    while (Date.now() - startTime < totalDuration * 1000) {
      if (page.isClosed()) break;
      console.log(
        `\n🕒 Thời gian đã trôi qua: ${Math.round(
          (Date.now() - startTime) / 60000
        )}/${Math.round(totalDuration / 60)} phút.`
      );

      const actionPool = [
        { name: "Tạo thông báo mới", func: createNewAlert, weight: 30 },
        { name: "Quản lý thông báo cũ", func: manageExistingAlert, weight: 25 },
        { name: "Kiểm tra cài đặt", func: checkAndChangeSettings, weight: 15 },
        { name: "Phân tâm", func: performDistraction, weight: 10 },
        {
          name: "Nghỉ dài",
          func: () => smartWait("thinking_break", persona),
          weight: 10,
        },
        { name: "Làm mới sạch", func: performCleanRefresh, weight: 10 },
      ];

      if (lastActionName) {
        const lastAction = actionPool.find((a) => a.name === lastActionName);
        if (lastAction) {
          lastAction.weight = lastAction.weight / 3;
        }
      }

      const totalWeight = actionPool.reduce(
        (sum, action) => sum + action.weight,
        0
      );
      let randomNum = Math.random() * totalWeight;
      const chosenAction = actionPool.find(
        (action) => (randomNum -= action.weight) <= 0
      );

      if (chosenAction) {
        console.log(`🎬 Hành động được chọn: ${chosenAction.name}`);
        lastActionName = chosenAction.name;

        if (chosenAction.name === "Phân tâm") {
          await chosenAction.func(browser, persona);
        } else {
          await chosenAction.func(page, persona);
        }
      }

      await smartWait("after_scroll", persona);
    }
  } catch (e) {
    console.error(`❌ Lỗi trong module Google Alerts: ${e.message}`);
    if (e.message.toLowerCase().includes("timeout")) {
      throw new Error("FATAL: Browser connection lost during Alerts.");
    }
  }

  console.log("--- Hoàn thành Module: Google Alerts (Thời lượng dài) ---");
}

module.exports = { createGoogleAlerts };
