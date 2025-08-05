// src/managers/strategyManager.js

const { performGoogleSearch } = require("../actions/search");
const { performYouTubeWatch } = require("../actions/youtube");
const { performGmailActions } = require("../actions/gmail");
const { performDriveUpload } = require("../actions/drive");
const { createGoogleAlerts } = require("../actions/alerts"); // <-- IMPORT HÀM MỚI
const { changeGoogleAvatar } = require("../actions/avatar"); // <-- IMPORT HÀM MỚI

const {
  getGoogleKeywords,
  getYoutubeKeywords,
  getAlertKeywords,
} = require("../utils/keywordProvider"); // <-- IMPORT TỪ FILE MỚI

const STRATEGIES = [
  // {
  //   name: "Tìm kiếm trên Google",
  //   action: performGoogleSearch,
  //   keywords: getGoogleKeywords(),
  //   needsBrowser: true, // <-- LẤY TỪ KHÓA TỪ HÀM MỚI
  // },
  // {
  //   name: "Xem video YouTube",
  //   action: performYouTubeWatch,
  //   keywords: getYoutubeKeywords(), // <-- LẤY TỪ KHÓA TỪ HÀM MỚI
  // },
  // {
  //   name: "Kiểm tra Gmail",
  //   action: performGmailActions,
  //   keywords: ["dummy_keyword"],
  // },
  // {
  //   name: "Làm việc trên Google Drive",
  //   action: performDriveUpload,
  //   keywords: ["dummy_keyword"],
  //   needsBrowser: true,
  // },
  // {
  //   name: "Tạo Google Alerts",
  //   action: createGoogleAlerts,
  //   keywords: getAlertKeywords(), // Dùng từ khóa riêng
  //   needsBrowser: true, // Cần browser object để xử lý lỗi
  // },
  {
    name: "Thay đổi Avatar Google",
    action: changeGoogleAvatar,
    keywords: ["dummy_keyword"], // Không cần từ khóa cho hành động này
    needsBrowser: true,
  },
];

function decideNextAction() {
  console.log("🤖 Bộ não đang quyết định hành động...");
  const randomIndex = Math.floor(Math.random() * STRATEGIES.length);
  return STRATEGIES[randomIndex];
}

module.exports = { decideNextAction };
