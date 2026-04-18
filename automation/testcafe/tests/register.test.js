/**
 * TestCafe - Register Test Suite
 * Đọc từ TC_register.xlsx, ghi KQ thực tế cột 7, Trạng thái cột 8
 * Chạy: npx testcafe chrome tests/register.test.js
 */
const { Selector, ClientFunction } = require("testcafe");
const ExcelJS = require("exceljs");
const path    = require("path");

const EXCEL_PATH   = path.join(__dirname, "../../../test-data/TC_register.xlsx");
const REGISTER_URL = "https://webmypham-3.onrender.com/account/register";
const SLEEP        = 1200;

const getURL = ClientFunction(() => window.location.href);

function cellText(cell) {
  const v = cell.value;
  if (!v) return "";
  if (typeof v === "object" && v.text)   return String(v.text).trim();
  if (typeof v === "object" && v.result) return String(v.result).trim();
  return String(v).trim();
}

async function loadExcelData() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(EXCEL_PATH);
  const ws = wb.getWorksheet("Sheet1");
  const rows = [];
  ws.eachRow((row, i) => {
    if (i === 1) return;
    const id = cellText(row.getCell(1));
    if (!id) return;
    const raw = cellText(row.getCell(5));
    const m = raw.match(/"([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)"/);
    rows.push({
      id,
      desc:    cellText(row.getCell(3)),
      name:    m ? m[1] : "",
      email:   m ? m[2] : "",
      pass:    m ? m[3] : "",
      repass:  m ? m[4] : "",
      phone:   m ? m[5] : "",
      dob:     m ? m[6] : "",
      address: m ? m[7] : "",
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

function convertDob(dob) {
  const parts = dob.split("/");
  return parts.length === 3
    ? `${parts[2]}-${parts[1].padStart(2,"0")}-${parts[0].padStart(2,"0")}`
    : dob;
}

fixture("Register Test Suite").page(REGISTER_URL);

test("Chạy tất cả test cases từ TC_register.xlsx", async (t) => {
  const cases = await loadExcelData();

  for (const tc of cases) {
    await t.navigateTo(REGISTER_URL);
    await t.expect(Selector("#fullname").exists).ok({ timeout: 60000 });
    await t.wait(SLEEP);

    if (tc.name)    { await t.typeText(Selector("#fullname"),       tc.name,    { replace: true }); await t.wait(500); }
    if (tc.email)   { await t.typeText(Selector("#email"),          tc.email,   { replace: true }); await t.wait(500); }
    if (tc.pass)    { await t.typeText(Selector("#password"),       tc.pass,    { replace: true }); await t.wait(500); }
    if (tc.repass)  { await t.typeText(Selector("#confirmpassword"),tc.repass,  { replace: true }); await t.wait(500); }
    if (tc.phone)   { await t.typeText(Selector("#phone_number"),   tc.phone,   { replace: true }); await t.wait(500); }
    if (tc.dob) {
      const dob = convertDob(tc.dob);
      await t.eval(() => {}, { dependencies: { dob } });
      await t.eval(() => { document.getElementById("birth_date").value = dob; }, { dependencies: { dob } });
      await t.wait(500);
    }
    if (tc.address) { await t.typeText(Selector("#address"), tc.address, { replace: true }); await t.wait(500); }

    await t.click(Selector(".btn-register-new").nth(0));
    await t.wait(SLEEP * 2);

    const url      = await getURL();
    const success  = url.includes("/account/login") || url.includes("/product/home");
    let actual;

    if (success) {
      actual = `Đăng ký thành công. URL: ${url}`;
    } else {
      const errEl = Selector(".alert-danger, .text-danger").nth(0);
      actual = await errEl.exists ? await errEl.innerText : `Đăng ký thất bại. URL: ${url}`;
    }

    const status = success ? "PASS" : "FAIL";
    await writeResult(tc.id, actual, status);
    await t.expect(status).eql("PASS", `[${tc.id}] ${actual}`);
  }
});
