/**
 * Đọc TestCafe JSON report và ghi kết quả vào Excel
 * Chạy: npx testcafe chrome tests/login.test.js --reporter json:report.json && node update_excel.js
 */
const ExcelJS = require("exceljs");
const fs = require("fs");
const path = require("path");

const EXCEL_PATH  = path.join(__dirname, "../../test-data/login_test_data.xlsx");
const REPORT_PATH = path.join(__dirname, "report.json");

const TC_ROW_MAP = {
  "TC_LOGIN_001": 2,  "TC_LOGIN_002": 3,  "TC_LOGIN_003": 4,
  "TC_LOGIN_004": 5,  "TC_LOGIN_005": 6,  "TC_LOGIN_006": 7,
  "TC_LOGIN_007": 8,  "TC_LOGIN_008": 9,  "TC_LOGIN_010": 11,
  "TC_LOGIN_011": 12, "TC_LOGIN_012": 13, "TC_LOGIN_014": 15,
  "TC_LOGIN_015": 16, "TC_LOGIN_016": 17, "TC_LOGIN_017": 18,
};

async function main() {
  if (!fs.existsSync(REPORT_PATH)) {
    console.error("❌ Không tìm thấy report.json.");
    process.exit(1);
  }

  const report = JSON.parse(fs.readFileSync(REPORT_PATH, "utf-8"));
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(EXCEL_PATH);
  const ws = wb.getWorksheet("Login_Test_Cases");

  const PASS_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFC6EFCE" } };
  const FAIL_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFC7CE" } };

  for (const fixture of report.fixtures || []) {
    for (const testResult of fixture.tests || []) {
      const title = testResult.name;
      const tcId  = title.match(/TC_LOGIN_\d+/)?.[0];
      if (!tcId) continue;

      const row = TC_ROW_MAP[tcId];
      if (!row) continue;

      const passed = testResult.errs?.length === 0;
      const status = passed ? "PASS" : "FAIL";
      const fill   = passed ? PASS_FILL : FAIL_FILL;
      const msg    = passed ? "Đúng như mong đợi"
                            : (testResult.errs?.[0]?.toString()?.slice(0, 200) || "Xem report");

      ws.getCell(row, 8).value  = msg;
      ws.getCell(row, 10).value = status;
      ws.getCell(row, 10).fill  = fill;
      ws.getCell(row, 10).alignment = { horizontal: "center", vertical: "middle" };
    }
  }

  const now = new Date().toLocaleString("vi-VN");
  ws.getCell(1, 11).value = `TestCafe cập nhật: ${now}`;

  await wb.xlsx.writeFile(EXCEL_PATH);
  console.log(`✅ Đã cập nhật kết quả TestCafe vào ${EXCEL_PATH}`);
}

main().catch(console.error);
