/**
 * Global Setup - đọc tất cả 4 file Excel → lưu cache JSON
 */
const ExcelJS = require("exceljs");
const path    = require("path");
const fs      = require("fs");

const DATA  = path.join(__dirname, "../../test-data");
const CACHE = __dirname;

function cellText(cell) {
  const v = cell.value;
  if (!v) return "";
  if (typeof v === "object" && v.text)   return String(v.text).trim();
  if (typeof v === "object" && v.result) return String(v.result).trim();
  return String(v).trim();
}

async function readSheet(filePath) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);
  return wb.getWorksheet("Sheet1");
}

function parseRow(raw, keys) {
  const regex = new RegExp(keys.map(() => '"([^"]*)"').join(","));
  const m = raw.match(regex);
  if (!m) return null;
  const obj = {};
  keys.forEach((k, i) => { obj[k] = m[i + 1]; });
  return obj;
}

module.exports = async function globalSetup() {

  // ── TC_login.xlsx ──────────────────────────────────────────────────────────
  try {
    const ws = await readSheet(path.join(DATA, "TC_login.xlsx"));
    const rows = [];
    const PASS_KW = ["thành công", "success"];
    const FAIL_KW = ["lỗi", "không", "thất bại", "trống", "fail", "error"];
    ws.eachRow((row, i) => {
      if (i === 1) return;
      const id = cellText(row.getCell(1));
      if (!id) return;
      const d = parseRow(cellText(row.getCell(5)), ["email", "pass"]);
      if (!d) return;
      // Đọc KQ mong đợi (col 6) để suy ra expected PASS/FAIL
      const kqMongDoi = cellText(row.getCell(6)).toLowerCase();
      let expected = "FAIL";
      if (PASS_KW.some(k => kqMongDoi.includes(k))) expected = "PASS";
      else if (FAIL_KW.some(k => kqMongDoi.includes(k))) expected = "FAIL";
      rows.push({ id, desc: cellText(row.getCell(3)), expected, ...d });
    });
    fs.writeFileSync(path.join(CACHE, ".tc_cache.json"), JSON.stringify(rows, null, 2));
    console.log(`✅ Đã đọc ${rows.length} login test cases`);
  } catch(e) { console.log("⚠️ TC_login.xlsx:", e.message); }

  // ── TC_register.xlsx ───────────────────────────────────────────────────────
  try {
    const ws = await readSheet(path.join(DATA, "TC_register.xlsx"));
    const rows = [];
    const PASS_KW = ["thành công", "success"];
    ws.eachRow((row, i) => {
      if (i === 1) return;
      const id = cellText(row.getCell(1));
      if (!id) return;
      const d = parseRow(cellText(row.getCell(5)),
        ["name", "email", "pass", "repass", "phone", "dob", "address"]);
      if (!d) return;
      const kq = cellText(row.getCell(6)).toLowerCase();
      const expected = PASS_KW.some(k => kq.includes(k)) ? "PASS" : "FAIL";
      rows.push({ id, desc: cellText(row.getCell(3)), expected, ...d });
    });
    fs.writeFileSync(path.join(CACHE, ".reg_cache.json"), JSON.stringify(rows, null, 2));
    console.log(`✅ Đã đọc ${rows.length} register test cases`);
  } catch(e) { console.log("⚠️ TC_register.xlsx:", e.message); }

  // ── TC_addcart.xlsx ────────────────────────────────────────────────────────
  try {
    const ws = await readSheet(path.join(DATA, "TC_addcart.xlsx"));
    const rows = [];
    const PASS_KW = ["thành công", "success"];
    ws.eachRow((row, i) => {
      if (i === 1) return;
      const id = cellText(row.getCell(1));
      if (!id) return;
      const d = parseRow(cellText(row.getCell(5)),
        ["login", "email", "pass", "pro_id", "action", "plus", "minus", "nav"]);
      if (!d) return;
      d.plus  = parseInt(d.plus)  || 0;
      d.minus = parseInt(d.minus) || 0;
      const kq = cellText(row.getCell(6)).toLowerCase();
      const expected = PASS_KW.some(k => kq.includes(k)) ? "PASS" : "FAIL";
      rows.push({ id, desc: cellText(row.getCell(3)), expected, ...d });
    });
    fs.writeFileSync(path.join(CACHE, ".cart_cache.json"), JSON.stringify(rows, null, 2));
    console.log(`✅ Đã đọc ${rows.length} cart test cases`);
  } catch(e) { console.log("⚠️ TC_addcart.xlsx:", e.message); }

  // ── TC_changepassword.xlsx ─────────────────────────────────────────────────
  try {
    const ws = await readSheet(path.join(DATA, "TC_changepassword.xlsx"));
    const rows = [];
    const PASS_KW = ["thành công", "success"];
    ws.eachRow((row, i) => {
      if (i === 1) return;
      const id = cellText(row.getCell(1));
      if (!id) return;
      const d = parseRow(cellText(row.getCell(5)),
        ["login", "email", "pass", "old_pass", "new_pass", "confirm_pass", "action", "nav"]);
      if (!d) return;
      const kq = cellText(row.getCell(6)).toLowerCase();
      const expected = PASS_KW.some(k => kq.includes(k)) ? "PASS" : "FAIL";
      rows.push({ id, desc: cellText(row.getCell(3)), expected, ...d });
    });
    fs.writeFileSync(path.join(CACHE, ".cp_cache.json"), JSON.stringify(rows, null, 2));
    console.log(`✅ Đã đọc ${rows.length} change password test cases`);
  } catch(e) { console.log("⚠️ TC_changepassword.xlsx:", e.message); }
};
