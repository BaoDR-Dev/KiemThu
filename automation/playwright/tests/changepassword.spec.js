/**
 * Playwright - Change Password Test Suite
 * Đọc từ TC_changepassword.xlsx
 * Format: "login","email","pass","old_pass","new_pass","confirm_pass","action","nav"
 * Chạy: npx playwright test tests/changepassword.spec.js --headed
 */
const { test, expect } = require("@playwright/test");
const ExcelJS = require("exceljs");
const path    = require("path");
const fs      = require("fs");

const BASE       = "https://webmypham-3.onrender.com";
const LOGIN_URL  = `${BASE}/account/login`;
const PROFILE_URL = `${BASE}/product/home`; // Modal đổi MK nằm trong header
const EXCEL_PATH = path.join(__dirname, "../../../test-data/TC_changepassword.xlsx");
const CACHE_PATH = path.join(__dirname, "../.cp_cache.json");
const SLEEP      = 1200;

// ─── Helpers ─────────────────────────────────────────────────────────────────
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

// ─── Login ────────────────────────────────────────────────────────────────────
async function doLogin(page, email, pass) {
  await page.goto(LOGIN_URL);
  await page.waitForSelector("#email", { timeout: 60000 });
  await page.fill("#email", email);
  await page.waitForTimeout(SLEEP);
  await page.fill("#password", pass);
  await page.waitForTimeout(SLEEP);
  await page.click(".btn-login-new");
  await page.waitForTimeout(SLEEP * 2);
}

// ─── Mở modal đổi mật khẩu ───────────────────────────────────────────────────
async function openChangePasswordModal(page) {
  await page.goto(PROFILE_URL);
  await page.waitForTimeout(SLEEP);

  // Dùng Bootstrap Modal API mở trực tiếp — không cần click dropdown
  await page.evaluate(() => {
    const modalEl = document.getElementById("changePasswordModal");
    if (modalEl && window.bootstrap) {
      const modal = new window.bootstrap.Modal(modalEl);
      modal.show();
    } else if (modalEl) {
      // Fallback: thêm class show thủ công
      modalEl.classList.add("show");
      modalEl.style.display = "block";
      document.body.classList.add("modal-open");
    }
  });
  await page.waitForTimeout(SLEEP);

  await page.waitForSelector("#changePasswordModal", { state: "visible", timeout: 10000 });
  await page.waitForSelector("#currentPassword",     { state: "visible", timeout: 10000 });
  await page.waitForTimeout(SLEEP);
}

// ─── Điền form và submit ──────────────────────────────────────────────────────
async function fillAndSubmit(page, old_pass, new_pass, confirm_pass) {
  await page.waitForSelector("#currentPassword", { state: "visible", timeout: 10000 });

  await page.locator("#currentPassword").click();
  await page.locator("#currentPassword").fill(old_pass);
  await page.waitForTimeout(500);

  await page.locator("#newPassword").click();
  await page.locator("#newPassword").fill(new_pass);
  await page.waitForTimeout(500);

  await page.locator("#confirmPassword").click();
  await page.locator("#confirmPassword").fill(confirm_pass);
  await page.waitForTimeout(500);

  // Kiểm tra giá trị đã điền đúng chưa
  const cv = await page.locator("#currentPassword").inputValue();
  const nv = await page.locator("#newPassword").inputValue();
  const cf = await page.locator("#confirmPassword").inputValue();
  console.log(`[Fill check] current="${cv}" new="${nv}" confirm="${cf}"`);

  await page.locator("#changePasswordForm button[type='submit']").click();
  await page.waitForTimeout(SLEEP * 2);
}

// ─── Lấy kết quả từ modal ────────────────────────────────────────────────────
async function getModalResult(page) {
  await page.waitForTimeout(2000);

  // Đọc #changePasswordMessage trước
  const msgText    = await page.locator("#changePasswordMessage").textContent().catch(() => "");
  const msg        = msgText?.trim() || "";
  const hasSuccess = await page.locator("#changePasswordMessage.text-success").count() > 0;
  const isHidden   = await page.locator("#changePasswordMessage.d-none").count() > 0;

  if (!isHidden && msg) {
    return { success: hasSuccess, message: msg };
  }

  // Modal đã đóng → thành công
  const modalVisible = await page.locator("#changePasswordModal").isVisible();
  if (!modalVisible) {
    return { success: true, message: "Modal đã đóng - Cập nhật thành công" };
  }

  return { success: false, message: "Không xác định được kết quả" };
}

// ─── Đọc cache ───────────────────────────────────────────────────────────────
let cases = [];
try {
  cases = JSON.parse(fs.readFileSync(CACHE_PATH, "utf-8"));
} catch { cases = []; }

// ─── Test Suite ───────────────────────────────────────────────────────────────
test.describe("Change Password Test Suite", () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  for (const tc of cases) {
    test(`${tc.id} - ${tc.desc}`, async ({ page }) => {
      let actual = "";
      let status = "FAIL";

      try {
        // Bước 1: Login
        await doLogin(page, tc.email, tc.pass);
        if (page.url().includes("/account/login")) {
          actual = "Đăng nhập thất bại";
          await writeResult(tc.id, actual, "FAIL");
          expect(false, actual).toBe(true);
          return;
        }

        // Bước 2: Mở modal đổi mật khẩu
        await openChangePasswordModal(page);

        // Bước 3: Điền form và submit
        await fillAndSubmit(page, tc.old_pass, tc.new_pass, tc.confirm_pass);

        // Bước 4: Lấy kết quả
        const result = await getModalResult(page);
        actual = result.message?.trim() || "Không lấy được thông báo";
        const actualStatus = (result.success || actual.toLowerCase().includes("thành công")) ? "PASS" : "FAIL";
        status = (actualStatus === tc.expected) ? "PASS" : "FAIL";

      } catch (e) {
        actual = `Lỗi: ${e.message.slice(0, 200)}`;
        status = "FAIL";
      }

      await writeResult(tc.id, actual, status);
      expect(status, `[${tc.id}] Mong đợi: ${tc.expected} | Thực tế: ${actual}`).toBe("PASS");
    });
  }
});
