// src/actions/search.js

const {
  randomWait,
  humanLikeTyping,
  advancedScroll,
  performDistraction,
  idleMouseMove,
  randomSelectTextV2,
  simulateTabSwitching,
  smartWait,
  hoverRandomly,
  gentleScroll,
} = require("../core/humanizer");

// --- CÁC HÀM HÀNH ĐỘNG CON ---

/**
 * Hành động: Đọc một kết quả tìm kiếm chính
 */
async function readMainResult(page, browser, persona) {
  console.log("-> Bắt đầu hành động: Đọc kết quả chính...");
  const resultsXPath = "//div[@id='search']//a[h3]";
  await page.waitForSelector("xpath/" + resultsXPath, { timeout: 20000 });
  const results = await page.$$("xpath/" + resultsXPath);

  if (results.length > 0) {
    const resultToRead =
      results[Math.floor(Math.random() * Math.min(results.length, 5))];
    const url = await resultToRead.evaluate((a) => a.href);
    if (url) {
      console.log(`📖 Quyết định đọc bài viết: ${url}`);
      const viewport = page.viewport();
      await interactWithArticle(url, browser, persona, viewport);
    }
  }
}

/**
 * Hành động: Lướt xem hình ảnh và truy cập trang web gốc
 */
async function browseImages(page, browser, persona) {
  console.log("-> Bắt đầu hành động: Lướt xem hình ảnh...");
  if (!(await clickGoogleTab(page, "Hình ảnh"))) return;

  await idleMouseMove(page);
  await advancedScroll(page);
  const imageResultsSelector = "div[data-docid]";
  await page.waitForSelector(imageResultsSelector, { timeout: 30000 });

  const imagesToView = Math.floor(Math.random() * 4) + 3; // Xem 3-6 ảnh
  for (let i = 0; i < imagesToView; i++) {
    if (page.isClosed()) break;
    try {
      const images = await page.$$(imageResultsSelector);
      if (i >= images.length) break;

      console.log(`[Ảnh ${i + 1}/${imagesToView}] Mở ảnh xem trước...`);
      await images[i].click();
      await randomWait(1.5, 3);

      const visitButtonXPath = `//a[contains(., "Truy cập")] | //a[contains(., "Visit")]`;
      const [visitButton] = await page.$$("xpath/" + visitButtonXPath);

      if (visitButton && Math.random() < 0.7) {
        const url = await visitButton.evaluate((a) => a.href);
        if (url) {
          console.log(`\t-> Sẽ truy cập trang web của ảnh: ${url}`);
          const viewport = page.viewport();
          await interactWithArticle(url, browser, persona, viewport);
        }
      } else {
        console.log("\t...Chỉ xem ảnh ở dạng xem trước.");
        await randomWait(3, 5);
      }

      if (!page.isClosed()) {
        await page.keyboard.press("Escape").catch(() => {});
      }
      await randomWait(1, 2);
    } catch (e) {
      console.warn(`⚠️ Lỗi nhỏ khi xem ảnh, bỏ qua: ${e.message}`);
      if (!page.isClosed()) {
        await page.keyboard.press("Escape").catch(() => {});
      }
    }
  }

  if (!page.isClosed()) {
    await clickGoogleTab(page, "Tất cả");
  }
}

/**
 * (THÊM MỚI) Hành động: Lướt xem tin tức
 */
async function browseNews(page, browser, persona) {
  console.log("-> Bắt đầu hành động: Lướt xem tin tức...");
  if (!(await clickGoogleTab(page, "Tin tức"))) return;

  await advancedScroll(page);
  // Selector cho các bài báo có thể thay đổi, dùng kết hợp để ổn định hơn
  const articles = await page.$$("a.WlydOe, a.JheGif");
  if (articles.length > 0) {
    const articleLink = articles[Math.floor(Math.random() * articles.length)];
    const url = await articleLink.evaluate((a) => a.href);
    if (url) {
      console.log(`📰 Quyết định đọc tin tức: ${url}`);
      const viewport = page.viewport();
      await interactWithArticle(url, browser, persona, viewport);
    }
  }

  if (!page.isClosed()) {
    await clickGoogleTab(page, "Tất cả"); // Quay về tab chính
  }
}

/**
 * Hành động: Chuyển sang trang kết quả tiếp theo
 */
async function changeSearchPage(page, persona) {
  console.log("-> Bắt đầu hành động: Chuyển trang kết quả...");
  try {
    const nextPageButton = await page.$("#pnnext");
    if (nextPageButton) {
      await nextPageButton.click();
      await page.waitForNavigation({ waitUntil: "networkidle2" });
      console.log("📄 Đã chuyển sang trang kết quả tiếp theo.");
      await smartWait("browsing_list", persona);
    } else {
      console.log("...Không tìm thấy nút trang kế tiếp.");
    }
  } catch (e) {
    console.warn(`⚠️ Lỗi khi chuyển trang: ${e.message}`);
  }
}

// --- CÁC HÀM TIỆN ÍCH ---

async function clickGoogleTab(page, tabText) {
  try {
    const tabXPath = `//div[@role="navigation"]//a[contains(., '${tabText}')]`;
    const [tabLink] = await page.$$("xpath/" + tabXPath);
    if (tabLink) {
      const isSelected = await tabLink.evaluate(
        (el) => el.getAttribute("aria-selected") === "true"
      );
      if (isSelected) return true;
      await tabLink.click();
      await page.waitForNavigation({
        waitUntil: "networkidle2",
        timeout: 20000,
      });
      return true;
    }
    return false;
  } catch (e) {
    return false;
  }
}

async function interactWithArticle(url, browser, persona, viewport) {
  let newPage = null;
  try {
    newPage = await browser.newPage();
    if (viewport) {
      await newPage.setViewport(viewport);
    } else {
      await newPage.setViewport({ width: 1280, height: 720 }); // Fallback
    }

    await newPage.goto(url, { waitUntil: "domcontentloaded", timeout: 40000 });
    console.log(`\t... Bắt đầu tương tác sâu với bài viết: ${url}`);

    const interactionEndTime = Date.now() + (Math.random() * 60 + 60) * 1000;

    while (Date.now() < interactionEndTime) {
      if (newPage.isClosed()) break;
      const actionChoice = Math.random();

      if (actionChoice < 0.5) {
        await gentleScroll(newPage);
      } else if (actionChoice < 0.7) {
        const interestingElements = await newPage.$$("a, h2, h3, img");
        if (interestingElements.length > 0) {
          const randomElement =
            interestingElements[
              Math.floor(Math.random() * interestingElements.length)
            ];
          await randomElement.hover().catch(() => {});
          await randomWait(2, 4);
        }
      } else if (actionChoice < 0.85) {
        await randomSelectTextV2(newPage);
        await randomWait(1, 3);
      } else {
        const pageUrl = new URL(newPage.url());
        const allLinks = await newPage.$$("a");
        let clickedInternalLink = false;

        for (const link of allLinks) {
          const href = await link.evaluate((el) => el.href);
          if (href) {
            try {
              const linkUrl = new URL(href);
              if (linkUrl.hostname === pageUrl.hostname) {
                try {
                  await link.click({ waitUntil: "domcontentloaded" });
                  clickedInternalLink = true;
                  break;
                } catch (navError) {
                  console.warn(
                    `\t\t⚠️ Lỗi nhỏ khi click link nội bộ: ${navError.message}`
                  );
                }
              }
            } catch (e) {}
          }
        }

        if (clickedInternalLink) {
          await smartWait("browsing_list", persona);
          try {
            await newPage.goBack({ waitUntil: "domcontentloaded" });
          } catch (navError) {
            console.warn(
              `\t\t⚠️ Lỗi nhỏ khi quay lại trang: ${navError.message}`
            );
          }
        }
      }
    }
  } catch (e) {
    console.warn(`⚠️ Lỗi khi tương tác với bài viết: ${e.message}`);
  } finally {
    if (newPage && !newPage.isClosed()) {
      await newPage.close();
    }
  }
}

// --- HÀM CHÍNH ĐƯỢC CẬP NHẬT ---

async function performGoogleSearch(page, keyword, browser, persona) {
  let currentPage = page;
  const startTime = Date.now();
  const totalDuration =
    Math.floor(Math.random() * (15 * 60 - 10 * 60 + 1)) + 10 * 60;
  console.log(
    `--- Bắt đầu Module: Google Search (Thời lượng: ${Math.round(
      totalDuration / 60
    )} phút) ---`
  );

  await currentPage.goto("https://www.google.com", {
    waitUntil: "networkidle2",
  });
  await hoverRandomly(currentPage, ['[aria-label="Tìm kiếm bằng giọng nói"]']);
  const searchInputSelector = 'textarea[name="q"]';
  await currentPage.waitForSelector(searchInputSelector, { visible: true });
  await humanLikeTyping(currentPage, searchInputSelector, keyword, persona);
  await currentPage.keyboard.press("Enter");
  await currentPage.waitForNavigation({ waitUntil: "networkidle2" });
  console.log("👍 Đã tải trang kết quả tìm kiếm.");

  // (CẬP NHẬT) Thêm "Đọc tin tức" và điều chỉnh trọng số
  const actionPool = [
    { name: "Đọc kết quả chính", func: readMainResult, weight: 35 },
    { name: "Lướt xem hình ảnh", func: browseImages, weight: 20 },
    { name: "Đọc tin tức", func: browseNews, weight: 15 },
    { name: "Chuyển trang kết quả", func: changeSearchPage, weight: 10 },
    { name: "Phân tâm", func: performDistraction, weight: 10 },
    {
      name: "Nghỉ dài",
      func: () => smartWait("thinking_break", persona),
      weight: 10,
    },
  ];

  while (Date.now() - startTime < totalDuration * 1000) {
    console.log(
      `\n🕒 Thời gian đã trôi qua: ${Math.round(
        (Date.now() - startTime) / 60000
      )}/${Math.round(totalDuration / 60)} phút.`
    );

    const totalWeight = actionPool.reduce(
      (sum, action) => sum + action.weight,
      0
    );
    let randomNum = Math.random() * totalWeight;
    const chosenAction = actionPool.find(
      (action) => (randomNum -= action.weight) <= 0
    );

    if (chosenAction) {
      try {
        if (
          chosenAction.name === "Phân tâm" ||
          chosenAction.name === "Nghỉ dài"
        ) {
          await chosenAction.func(browser, persona);
        } else {
          await chosenAction.func(currentPage, browser, persona);
        }
      } catch (e) {
        const errorMessage = e.message.toLowerCase();
        console.error(
          `❌ Lỗi nghiêm trọng khi thực hiện hành động "${chosenAction.name}": ${e.message}`
        );

        if (
          errorMessage.includes("closed") ||
          errorMessage.includes("detached") ||
          errorMessage.includes("crashed")
        ) {
          console.log(
            "...Sự cố không thể phục hồi ở cấp độ trang. Báo cáo lên cấp cao hơn..."
          );
          throw new Error("FATAL: Browser connection lost.");
        }
      }
    }
  }

  console.log("--- Hoàn thành Module: Google Search (Thời lượng dài) ---");
}

module.exports = { performGoogleSearch };
