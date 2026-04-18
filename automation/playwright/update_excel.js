/**
 * Đọc results.json từ Playwright và ghi kết quả vào Excel
 * Chạy: node update_excel.js
 */
const ExcelJS = require("exceljs");
const fs = require("fs");
const path = require("path");

const EXCEL_PATH = path.join(__dirname, "../../test-data/login_test_data.xlsx");
const REPORT_PATH = path.join(__dirname, "results.json");

// Map tên test → row trong Excel
const TC_ROW_MAP = {
  "TC_LOGIN_001": 2,  "TC_LOGIN_002": 3,  "TC_LOGIN_003": 4,
  "TC_LOGIN_004": 5,  "TC_LOGIN_005": 6,  "TC_LOGIN_006": 7,
  "TC_LOGIN_007": 8,  "TC_LOGIN_008": 9,  "TC_LOGIN_010": 11,
  "TC_LOGIN_011": 12, "TC_LOGIN_012": 13, "TC_LOGIN_013": 14,
  "TC_LOGIN_014": 15, "TC_LOGIN_015": 16, "TC_LOGIN_016": 17,
  "TC_LOGIN_017": 18,
};

async function main() {
  if (!fs.existsSync(REPORT_PATH)) {
    console.error("❌ Không tìm thấy results.json. Chạy: npx playwright test trước.");
    process.exit(1);
  }

  const report = JSON.parse(fs.readFileSync(REPORT_PATH, "utf-8"));
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(EXCEL_PATH);
  const ws = wb.getWorksheet("Login_Test_Cases");

  const PASS_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFC6EFCE" } };
  const FAIL_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFC7CE" } };

  // Duyệt qua tất cả test results
  for (const suite of report.suites || []) {
    for (const spec of suite.specs || []) {
      const title = spec.title; // e.g. "TC_LOGIN_001 - Đăng nhập thành công..."
      const tcId  = title.match(/TC_LOGIN_\d+/)?.[0];
      if (!tcId) continue;

      const row    = TC_ROW_MAP[tcId];
      if (!row) continue;

      const passed = spec.tests?.every(t => t.results?.every(r => r.status === "passed"));
      const status = passed ? "PASS" : "FAIL";
      const fill   = passed ? PASS_FILL : FAIL_FILL;

      const errorMsg = !passed
        ? spec.tests?.[0]?.results?.[0]?.error?.message?.slice(0, 200) || "Xem report"
        : "Đúng như mong đợi";

      const actualCell = ws.getCell(row, 8);
      const statusCell = ws.getCell(row, 10);

      actualCell.value = errorMsg;
      statusCell.value = status;
      statusCell.fill  = fill;
      statusCell.alignment = { horizontal: "center", vertical: "middle" };
    }
  }

  const now = new Date().toLocaleString("vi-VN");
  ws.getCell(1, 11).value = `Playwright cập nhật: ${now}`;

  await wb.xlsx.writeFile(EXCEL_PATH);
  console.log(`✅ Đã cập nhật kết quả Playwright vào ${EXCEL_PATH}`);
}

main().catch(console.error);
