/**
 * Playwright - Register Test Suite
 * Đọc từ TC_register.xlsx
 * Format cột 5: "name","email","pass","repass","phone","dob","address"
 * Chạy: npx playwright test tests/register.spec.js --headed
 */
const { test, expect } = require("@playwright/test");
const ExcelJS = require("exceljs");
const path    = require("path");
const fs      = require("fs");

const BASE         = "https://webmypham-3.onrender.com";
const REGISTER_URL = `${BASE}/account/register`;
const EXCEL_PATH   = path.join(__dirname, "../../../test-data/TC_register.xlsx");
const CACHE_PATH   = path.join(__dirname, "../.reg_cache.json");
const SLEEP        = 1200;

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
      row.getCell(7).value = actual;
      row.getCell(8).value = status;
      row.getCell(8).fill  = status === "PASS" ? PASS_FILL : FAIL_FILL;
      row.getCell(8).alignment = { horizontal: "center", vertical: "middle" };
    }
  });
  await wb.xlsx.writeFile(EXCEL_PATH);
}

// ─── Đọc cache ───────────────────────────────────────────────────────────────
let cases = [];
try { cases = JSON.parse(fs.readFileSync(CACHE_PATH, "utf-8")); } catch { cases = []; }

// ─── Test Suite ───────────────────────────────────────────────────────────────
test.describe("Register Test Suite", () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  for (const tc of cases) {
    test(`${tc.id} - ${tc.desc}`, async ({ page }) => {
      let actual = "";
      let status = "FAIL";

      try {
        await page.goto(REGISTER_URL);
        await page.waitForSelector("#fullname", { timeout: 60000 });
        await page.waitForTimeout(SLEEP);

        if (tc.name)    { await page.fill("#fullname", tc.name);         await page.waitForTimeout(500); }
        if (tc.email)   { await page.fill("#email", tc.email);           await page.waitForTimeout(500); }
        if (tc.pass)    { await page.fill("#password", tc.pass);         await page.waitForTimeout(500); }
        if (tc.repass)  { await page.fill("#confirmpassword", tc.repass);await page.waitForTimeout(500); }
        if (tc.phone)   { await page.fill("#phone_number", tc.phone);    await page.waitForTimeout(500); }
        if (tc.dob) {
          const parts = tc.dob.split("/");
          const dob = parts.length === 3 ? `${parts[2]}-${parts[1].padStart(2,"0")}-${parts[0].padStart(2,"0")}` : tc.dob;
          await page.fill("#birth_date", dob);
          await page.waitForTimeout(500);
        }
        if (tc.address) { await page.fill("#address", tc.address);       await page.waitForTimeout(500); }

        // Bypass browser validation để test server-side
        await page.evaluate(() => {
          document.querySelectorAll("input, select, textarea").forEach(el => {
            el.removeAttribute("required");
            el.removeAttribute("pattern");
            el.removeAttribute("minlength");
            el.removeAttribute("maxlength");
            el.removeAttribute("type");
          });
        });

        await page.locator(".btn-register-new").first().click();
        await page.waitForTimeout(SLEEP * 2);

        const url = page.url();
        const success = url.includes("/account/login") || url.includes("/product/home");
        let actualStatus;

        if (success) {
          actual       = `Đăng ký thành công. URL: ${url}`;
          actualStatus = "PASS";
        } else {
          const errEl = page.locator(".alert-danger, .text-danger").first();
          const err = await errEl.count() > 0 ? await errEl.textContent() : `Đăng ký thất bại. URL: ${url}`;
          actual       = err.trim();
          actualStatus = "FAIL";
        }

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
