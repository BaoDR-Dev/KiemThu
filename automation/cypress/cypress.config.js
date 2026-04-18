const { defineConfig } = require("cypress");
const ExcelJS = require("exceljs");
const path    = require("path");

const EXCEL_PATH = path.join(__dirname, "../../test-data/TC_login.xlsx");
const CART_PATH  = path.join(__dirname, "../../test-data/TC_addcart.xlsx");
const CP_PATH    = path.join(__dirname, "../../test-data/TC_changepassword.xlsx");

function cellText(cell) {
  const v = cell.value;
  if (v === null || v === undefined) return "";
  if (typeof v === "object" && v.text)   return String(v.text).trim();
  if (typeof v === "object" && v.result) return String(v.result).trim();
  return String(v).trim();
}

async function writeToExcel(filePath, tcId, actual, status, colActual, colStatus) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);
  const ws = wb.getWorksheet("Sheet1");
  const PASS_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFC6EFCE" } };
  const FAIL_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFC7CE" } };
  ws.eachRow((row, i) => {
    if (i === 1) return;
    if (cellText(row.getCell(1)) === tcId) {
      row.getCell(colActual).value = actual;
      row.getCell(colStatus).value = status;
      row.getCell(colStatus).fill  = status === "PASS" ? PASS_FILL : FAIL_FILL;
      row.getCell(colStatus).alignment = { horizontal: "center", vertical: "middle" };
    }
  });
  await wb.xlsx.writeFile(filePath);
}

module.exports = defineConfig({
  e2e: {
    baseUrl: "https://webmypham-3.onrender.com",
    viewportWidth: 1280,
    viewportHeight: 720,
    defaultCommandTimeout: 60000,
    pageLoadTimeout: 120000,
    video: false,
    screenshotOnRunFailure: true,
    specPattern: "cypress/e2e/**/*.cy.js",

    setupNodeEvents(on) {
      // Đọc tất cả TC từ Excel → trả về array
      on("task", {
      // Đọc tất cả TC từ TC_login.xlsx
        async loadExcelData() {
          try {
            const wb = new ExcelJS.Workbook();
            await wb.xlsx.readFile(EXCEL_PATH);
            const ws = wb.getWorksheet("Sheet1");
            const rows = [];

            ws.eachRow((row, i) => {
              if (i === 1) return;
              const id = cellText(row.getCell(1));
              if (!id) return;

              const raw = cellText(row.getCell(5));
              const match = raw.match(/"([^"]+)","([^"]+)"/);
              const email    = match ? match[1].trim() : "";
              const password = match ? match[2].trim() : "";

              rows.push({ id, email, password });
            });
            console.log(`[Task] Đọc được ${rows.length} TC`);
            return rows;
          } catch(e) {
            console.error("[Task] Lỗi đọc Excel:", e.message);
            throw e;
          }
        },

        // Đọc TC_register.xlsx
        async loadRegisterData() {
          try {
            const regPath = path.join(__dirname, "../../test-data/TC_register.xlsx");
            const wb = new ExcelJS.Workbook();
            await wb.xlsx.readFile(regPath);
            const ws = wb.getWorksheet("Sheet1");
            const rows = [];
            ws.eachRow((row, i) => {
              if (i === 1) return;
              const id = cellText(row.getCell(1));
              if (!id) return;
              const raw = cellText(row.getCell(5));
              // Format: "name","email","pass","repass","phone","dateofbirth","address"
              const m = raw.match(/"([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)"/);
              rows.push({
                id,
                name:     m ? m[1] : "",
                email:    m ? m[2] : "",
                pass:     m ? m[3] : "",
                repass:   m ? m[4] : "",
                phone:    m ? m[5] : "",
                dob:      m ? m[6] : "",
                address:  m ? m[7] : "",
              });
            });
            console.log(`[Task] Đọc được ${rows.length} TC register`);
            return rows;
          } catch(e) {
            console.error("[Task] Lỗi đọc TC_register:", e.message);
            throw e;
          }
        },

        // Ghi kết quả TC_register
        async writeRegisterResult({ tcId, actual, status }) {
          const regPath = path.join(__dirname, "../../test-data/TC_register.xlsx");
          const wb = new ExcelJS.Workbook();
          await wb.xlsx.readFile(regPath);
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
          await wb.xlsx.writeFile(regPath);
          return null;
        },
        async writeResult({ tcId, actual, status }) {
          const wb = new ExcelJS.Workbook();
          await wb.xlsx.readFile(EXCEL_PATH);
          const ws = wb.getWorksheet("Sheet1");
          const PASS_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFC6EFCE" } };
          const FAIL_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFC7CE" } };
          ws.eachRow((row, i) => {
            if (i === 1) return;
            if (cellText(row.getCell(1)) === tcId) {
              row.getCell(7).value = actual;                              // KQ thực tế
              row.getCell(8).value = status;                             // Trạng thái
              row.getCell(8).fill  = status === "PASS" ? PASS_FILL : FAIL_FILL;
              row.getCell(8).alignment = { horizontal: "center", vertical: "middle" };
            }
          });
          await wb.xlsx.writeFile(EXCEL_PATH);
          return null;
        },

        // Ghi kết quả TC_addcart
        async writeAddCartResult({ tcId, actual, status }) {
          await writeToExcel(CART_PATH, tcId, actual, status, 7, 8);
          return null;
        },

        // Đọc TC_addcart.xlsx
        async loadAddCartData() {
          const wb = new ExcelJS.Workbook();
          await wb.xlsx.readFile(CART_PATH);
          const ws = wb.getWorksheet("Sheet1");
          const rows = [];
          ws.eachRow((row, i) => {
            if (i === 1) return;
            const id = cellText(row.getCell(1));
            if (!id) return;
            const raw = cellText(row.getCell(5));
            const m = raw.match(/"([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)"/);
            if (!m) return;
            rows.push({
              id, desc: cellText(row.getCell(3)),
              login: m[1], email: m[2], pass: m[3],
              pro_id: m[4], action: m[5],
              plus: parseInt(m[6]) || 0,
              minus: parseInt(m[7]) || 0,
              nav: m[8],
            });
          });
          return rows;
        },

        // Đọc TC_changepassword.xlsx
        async loadChangePasswordData() {
          const wb = new ExcelJS.Workbook();
          await wb.xlsx.readFile(CP_PATH);
          const ws = wb.getWorksheet("Sheet1");
          const rows = [];
          ws.eachRow((row, i) => {
            if (i === 1) return;
            const id = cellText(row.getCell(1));
            if (!id) return;
            const raw = cellText(row.getCell(5));
            const m = raw.match(/"([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)"/);
            if (!m) return;
            rows.push({
              id, desc: cellText(row.getCell(3)),
              login: m[1], email: m[2], pass: m[3],
              old_pass: m[4], new_pass: m[5], confirm_pass: m[6],
            });
          });
          return rows;
        },

        // Ghi kết quả TC_changepassword
        async writeChangePasswordResult({ tcId, actual, status }) {
          await writeToExcel(CP_PATH, tcId, actual, status, 7, 8);
          return null;
        },
      });
    },
  },
});
