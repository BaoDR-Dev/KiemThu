/**
 * TestCafe - Login Test Suite
 * Tự động đọc TẤT CẢ test cases từ data_login.xlsx
 * Chạy: npx testcafe chrome tests/login.test.js
 */
const { Selector, ClientFunction } = require("testcafe");
const ExcelJS = require("exceljs");
const path    = require("path");

const EXCEL_PATH = path.join(__dirname, "../../../test-data/TC_login.xlsx");
const LOGIN_URL  = "https://webmypham-3.onrender.com/account/login";
const SLEEP      = 1500;

const getURL     = ClientFunction(() => window.location.href);
const emailInput = Selector("#email");
const passInput  = Selector("#password");
const submitBtn  = Selector(".btn-login-new");
const errorAlert = Selector(".alert-danger div:last-child");

// ─── Đọc cell an toàn ────────────────────────────────────────────────────────
function cellText(cell) {
  const v = cell.value;
  if (v === null || v === undefined) return "";
  if (typeof v === "object" && v.text)   return String(v.text).trim();
  if (typeof v === "object" && v.result) return String(v.result).trim();
  return String(v).trim();
}

// ─── Đọc Excel ───────────────────────────────────────────────────────────────
async function loadExcelData() {
  const PASS_KW = ["thành công", "success"];
  const FAIL_KW = ["lỗi", "không", "thất bại", "trống", "chưa", "vô hiệu", "sai"];
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(EXCEL_PATH);
  const ws = wb.getWorksheet("Sheet1");
  const rows = [];
  ws.eachRow((row, i) => {
    if (i === 1) return;
    const id = cellText(row.getCell(1));
    if (!id) return;
    const raw = cellText(row.getCell(5));
    const m = raw.match(/"([^"]*)","([^"]*)"/);
    const kq = cellText(row.getCell(6)).toLowerCase();
    let expected = "FAIL";
    for (const k of PASS_KW) { if (kq.includes(k)) { expected = "PASS"; break; } }
    rows.push({
      id,
      desc:     cellText(row.getCell(3)),
      email:    m ? m[1].trim() : "",
      password: m ? m[2].trim() : "",
      expected,
    });
  });
  return rows;
}

// ─── Ghi kết quả vào Excel ───────────────────────────────────────────────────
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

// ─── Test ─────────────────────────────────────────────────────────────────────
fixture("Login Test Suite").page(LOGIN_URL);

test("Chạy tất cả test cases từ Excel", async (t) => {
  const cases = await loadExcelData();

  for (const tc of cases) {
    await t.navigateTo(LOGIN_URL);
    await t.expect(emailInput.exists).ok({ timeout: 60000 });
    await t.wait(SLEEP);

    if (tc.email && !tc.email.includes("@")) {
      await t.eval(() => { document.getElementById("email").type = "text"; });
    }
    if (tc.email) {
      await t.typeText(emailInput, tc.email, { replace: true });
      await t.wait(SLEEP);
    }
    if (tc.password) {
      await t.typeText(passInput, tc.password, { replace: true });
      await t.wait(SLEEP);
    }

    await t.click(submitBtn);
    await t.wait(SLEEP);

    const url      = await getURL();
    const loggedIn = !url.includes("/account/login");

    let actual;
    if (loggedIn) {
      actual = `Đăng nhập thành công. URL: ${url}`;
    } else {
      const errExists = await errorAlert.exists;
      actual = errExists ? await errorAlert.innerText : "Đăng nhập thất bại";
    }

    const realStatus  = loggedIn ? "PASS" : "FAIL";
    const finalStatus = realStatus === tc.expected ? "PASS" : "FAIL";

    await writeResult(tc.id, actual, finalStatus);
    console.log(`[${tc.id}] ${finalStatus} | ${actual}`);
  }
});
