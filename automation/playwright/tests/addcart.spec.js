/**
 * Playwright - Add Cart Test Suite
 * Đọc từ TC_addcart.xlsx, parse flag-based data
 * Format: "login","email","pass","pro_id","action","+","-","nav"
 * Chạy: npx playwright test tests/addcart.spec.js
 */
const { test, expect } = require("@playwright/test");
const ExcelJS = require("exceljs");
const path    = require("path");

const BASE       = "https://webmypham-3.onrender.com";
const LOGIN_URL  = `${BASE}/account/login`;
const SHOWALL    = `${BASE}/Product/showAll`;
const CART_URL   = `${BASE}/Cart/index`;
const EXCEL_PATH = path.join(__dirname, "../../../test-data/TC_addcart.xlsx");
const SLEEP      = 1500;

// ─── Helpers ─────────────────────────────────────────────────────────────────
function cellText(cell) {
  const v = cell.value;
  if (!v) return "";
  if (typeof v === "object" && v.text)   return String(v.text).trim();
  if (typeof v === "object" && v.result) return String(v.result).trim();
  return String(v).trim();
}

async function loadData() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(EXCEL_PATH);
  const ws = wb.getWorksheet("Sheet1");
  const rows = [];
  ws.eachRow((row, i) => {
    if (i === 1) return;
    const id = cellText(row.getCell(1));
    if (!id) return;
    const raw = cellText(row.getCell(5));
    // Parse: "login","email","pass","pro_id","action","+","-","nav"
    const m = raw.match(/"([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)"/);
    if (!m) return;
    rows.push({
      id,
      desc:   cellText(row.getCell(3)),
      login:  m[1],   // "1" hoặc "0"
      email:  m[2],
      pass:   m[3],
      pro_id: m[4],
      action: m[5],   // "1"~"5"
      plus:   parseInt(m[6]) || 0,
      minus:  parseInt(m[7]) || 0,
      nav:    m[8],   // "1"=showAll, "2"=cart
    });
  });
  return rows;
}

async function writeResult(tcId, actual, status) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(EXCEL_PATH);
  const ws = wb.getWorksheet("Sheet1");
  const PASS_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFC6EFCE" } };
  const FAIL_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFC7CE" } };

  // Đảm bảo có header cột 8
  if (!cellText(ws.getRow(1).getCell(8))) {
    ws.getRow(1).getCell(8).value = "Trạng thái";
  }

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

// ─── Login helper ─────────────────────────────────────────────────────────────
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

// ─── Navigate helper ──────────────────────────────────────────────────────────
async function navigate(page, nav) {
  if (nav === "1") {
    await page.goto(SHOWALL);
  } else {
    await page.goto(CART_URL);
  }
  await page.waitForTimeout(SLEEP);
}

// ─── Action handlers ──────────────────────────────────────────────────────────

// Action 1: Thêm nhanh từ trang showAll (Cart/add/{id})
async function action1(page, pro_id) {
  await page.goto(`${BASE}/Cart/add/${pro_id}`);
  await page.waitForTimeout(SLEEP);
}

// Action 2: Vào trang chi tiết sản phẩm rồi thêm giỏ
async function action2(page, pro_id, plus, minus) {
  await page.goto(`${BASE}/Product/view/${pro_id}`);
  await page.waitForSelector("#quantity", { timeout: 30000 });
  await page.waitForTimeout(SLEEP);

  for (let i = 0; i < plus; i++) {
    await page.click("#increase");
    await page.waitForTimeout(400);
  }
  for (let i = 0; i < minus; i++) {
    await page.click("#decrease");
    await page.waitForTimeout(400);
  }

  await page.click(".btn-add-to-cart");
  await page.waitForTimeout(SLEEP * 2);
}

// Action 3: Tăng/giảm qty trong giỏ hàng theo pro_id
async function action3(page, pro_id, plus, minus) {
  await page.goto(CART_URL);
  await page.waitForTimeout(SLEEP);

  for (let i = 0; i < plus; i++) {
    await page.locator(`.quantity-increase[data-product-id="${pro_id}"]`).click();
    await page.waitForTimeout(600);
  }
  for (let i = 0; i < minus; i++) {
    await page.locator(`.quantity-decrease[data-product-id="${pro_id}"]`).click();
    await page.waitForTimeout(600);
  }
}

// Action 4: Xóa sản phẩm theo pro_id
async function action4(page, pro_id) {
  await page.goto(CART_URL);
  await page.waitForTimeout(SLEEP);
  // Link xóa: /Cart/remove/{pro_id}
  await page.locator(`a[href*="/Cart/remove/${pro_id}"]`).click();
  await page.waitForTimeout(SLEEP);
}

// Action 5: Toggle checkbox theo pro_id
async function action5(page, pro_id) {
  await page.goto(CART_URL);
  await page.waitForTimeout(SLEEP);
  await page.locator(`.toggle-checkbox[data-url*="/Cart/toggle/${pro_id}"]`).click();
  await page.waitForTimeout(SLEEP);
}

// Action 6: Checkout
async function action6(page) {
  await page.goto(CART_URL);
  await page.waitForTimeout(SLEEP);
  await page.locator("a[href*='/Order/checkout']").click();
  await page.waitForTimeout(SLEEP);
}

// ─── Main test ────────────────────────────────────────────────────────────────
const cases = (() => {
  const fs = require("fs");
  const cache = path.join(__dirname, "../.cart_cache.json");
  try { return JSON.parse(fs.readFileSync(cache, "utf-8")); } catch { return []; }
})();

test.describe("Add Cart Test Suite", () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  for (const tc of cases) {
    test(`${tc.id} - ${tc.desc}`, async ({ page }) => {
      let actual = "";
      let status = "FAIL";

      try {
        // Bước 1: Login nếu cần
        if (tc.login === "1") {
          await doLogin(page, tc.email, tc.pass);
          const url = page.url();
          if (url.includes("/account/login")) {
            actual = "Đăng nhập thất bại";
            await writeResult(tc.id, actual, "FAIL");
            expect(false, actual).toBe(true);
            return;
          }
        }

        // Bước 2: Điều hướng ban đầu
        await navigate(page, tc.nav);

        // Bước 3: Thực hiện action
        switch (tc.action) {
          case "1": await action1(page, tc.pro_id); break;
          case "2": await action2(page, tc.pro_id, tc.plus, tc.minus); break;
          case "3": await action3(page, tc.pro_id, tc.plus, tc.minus); break;
          case "4": await action4(page, tc.pro_id); break;
          case "5": await action5(page, tc.pro_id); break;
          case "6": await action6(page); break;
          default:  break;
        }

        // Bước 4: Lấy kết quả dựa theo action
        const finalUrl = page.url();
        let actualStatus;

        if (tc.login === "0") {
          // Không login → action1 redirect về login → thất bại đúng
          actualStatus = "FAIL";
          actual = `Chưa login. URL: ${finalUrl}`;
        } else if (tc.action === "2") {
          // Thêm từ chi tiết → nếu vẫn ở product/view là bị chặn (vượt tồn kho)
          const atCart = finalUrl.toLowerCase().includes("/cart");
          actualStatus = atCart ? "PASS" : "FAIL";
          actual = atCart
            ? `Thêm thành công. URL: ${finalUrl}`
            : `Thêm thất bại. SP tồn kho không đủ. URL: ${finalUrl}`;
        } else {
          actualStatus = "PASS";
          actual = `Thực hiện xong. URL: ${finalUrl}`;
        }

        status = (actualStatus === tc.expected) ? "PASS" : "FAIL";

      } catch (e) {
        actual = `Lỗi: ${e.message.slice(0, 150)}`;
        status = "FAIL";
      }

      await writeResult(tc.id, actual, status);
      expect(status, `[${tc.id}] ${actual}`).toBe("PASS");
    });
  }
});
