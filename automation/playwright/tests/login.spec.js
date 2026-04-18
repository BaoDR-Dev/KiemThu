/**
 * Playwright - Login Test Suite
 * Đọc từ TC_login.xlsx (cột 5: "email","pass")
 * Ghi KQ thực tế cột 7, Trạng thái cột 8
 * Chạy: npm test  hoặc  npx playwright test tests/login.spec.js
 */
const { test, expect } = require("@playwright/test");
const ExcelJS = require("exceljs");
const path    = require("path");
const fs      = require("fs");

const LOGIN_URL  = "https://webmypham-3.onrender.com/account/login";
const EXCEL_PATH = path.join(__dirname, "../../../test-data/TC_login.xlsx");
const CACHE_PATH = path.join(__dirname, "../.tc_cache.json");
const SLEEP      = 1500;

function cellText(cell) {
  const v = cell.value;
  if (!v) return "";
  if (typeof v === "object" && v.text)   return String(v.text).trim();
  if (typeof v === "object" && v.result) return String(v.result).trim();
  return String(v).trim();
}

async function writeResult(tcId, actual, status) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(EXCEL_PATH);
  const ws = wb.getWorksheet("Sheet1");
  const PASS_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFC6EFCE" } };
  const FAIL_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFC7CE" } };
  ws.eachRow((row, i) => {
    if (i === 1) return;
    if (cellText(row.getCell(1)) === tcId) {
      row.getCell(7).value = actual;   // KQ thực tế
      row.getCell(8).value = status;   // Trạng thái
      row.getCell(8).fill  = status === "PASS" ? PASS_FILL : FAIL_FILL;
      row.getCell(8).alignment = { horizontal: "center", vertical: "middle" };
    }
  });
  await wb.xlsx.writeFile(EXCEL_PATH);
}

async function openLogin(page) {
  await page.goto(LOGIN_URL);
  await page.waitForSelector("#email", { timeout: 60000 });
  await page.waitForTimeout(SLEEP);
}

async function doLogin(page, email, password) {
  await openLogin(page);
  if (email && !email.includes("@")) {
    await page.evaluate(() => { document.getElementById("email").type = "text"; });
  }
  if (email) { await page.fill("#email", email); await page.waitForTimeout(SLEEP); }
  if (password) { await page.fill("#password", password); await page.waitForTimeout(SLEEP); }
  await page.click(".btn-login-new");
  await page.waitForTimeout(SLEEP);
}

async function getResult(page) {
  try {
    await page.waitForFunction(
      () => !window.location.href.includes("/account/login")
            || document.querySelector(".alert-danger") !== null,
      { timeout: 20000 }
    );
  } catch (_) {}

  const url = page.url();
  if (!url.includes("/account/login")) {
    return { loggedIn: true, error: "" };
  }
  const errEl = page.locator(".alert-danger div:last-child");
  const error = (await errEl.count()) > 0 ? await errEl.textContent() : "";
  return { loggedIn: false, error: error.trim() };
}

// ─── Đọc cache từ global-setup ───────────────────────────────────────────────
let cases = [];
try { cases = JSON.parse(fs.readFileSync(CACHE_PATH, "utf-8")); } catch { cases = []; }

// ─── Test Suite ───────────────────────────────────────────────────────────────
test.describe("Login Test Suite", () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  for (const tc of cases) {
    test(`${tc.id} - ${tc.desc}`, async ({ page }) => {
      let actual = "";
      let status = "FAIL";

      try {
        await doLogin(page, tc.email, tc.pass);
        const { loggedIn, error } = await getResult(page);

        // Xác định kết quả thực tế
        let actualStatus;
        if (loggedIn) {
          actual       = `Đăng nhập thành công. URL: ${page.url()}`;
          actualStatus = "PASS";
        } else {
          actual       = error || "Đăng nhập thất bại (không có thông báo lỗi)";
          actualStatus = "FAIL";
        }

        // So sánh với mong đợi → đây mới là Trạng thái thật
        status = (actualStatus === tc.expected) ? "PASS" : "FAIL";

      } catch (e) {
        actual = `Lỗi: ${e.message.slice(0, 200)}`;
        status = "FAIL";
      }

      await writeResult(tc.id, actual, status);
      expect(status, `[${tc.id}] ${actual}`).toBe("PASS");
    });
  }
});
