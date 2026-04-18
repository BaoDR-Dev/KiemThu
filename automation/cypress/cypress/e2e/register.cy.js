/**
 * Cypress - Register Test Suite
 * Đọc từ TC_register.xlsx: cột "Dữ liệu vào" → parse name/email/pass/repass/phone/dob/address
 * Ghi kết quả vào cột "KQ thực tế" và "Trạng thái" (PASS/FAIL)
 * Chạy: npx cypress run --spec "cypress/e2e/register.cy.js"
 */

const REGISTER_URL = "https://webmypham-3.onrender.com/account/register";
const LOGIN_URL    = "https://webmypham-3.onrender.com/account/login";
const SLEEP        = 1000;

// ─── Helper ──────────────────────────────────────────────────────────────────
function openRegister() {
  cy.visit(REGISTER_URL, { failOnStatusCode: false });
  cy.get("#fullname", { timeout: 60000 }).should("be.visible");
  cy.wait(SLEEP);
}

function doRegister(tc) {
  openRegister();

  if (tc.name)    { cy.get("#fullname").clear().type(tc.name);             cy.wait(SLEEP); }
  if (tc.email)   { cy.get("#email").clear().type(tc.email);               cy.wait(SLEEP); }
  if (tc.pass)    { cy.get("#password").clear().type(tc.pass);             cy.wait(SLEEP); }
  if (tc.repass)  { cy.get("#confirmpassword").clear().type(tc.repass);    cy.wait(SLEEP); }
  if (tc.phone)   { cy.get("#phone_number").clear().type(tc.phone);        cy.wait(SLEEP); }
  if (tc.dob) {
    // Convert DD/MM/YYYY hoặc MM/DD/YYYY → YYYY-MM-DD
    let dob = tc.dob;
    const parts = dob.split("/");
    if (parts.length === 3) {
      // Giả sử format DD/MM/YYYY
      dob = `${parts[2]}-${parts[1].padStart(2,"0")}-${parts[0].padStart(2,"0")}`;
    }
    cy.get("#birth_date").clear().type(dob);
    cy.wait(SLEEP);
  }
  if (tc.address) { cy.get("#address").clear().type(tc.address);           cy.wait(SLEEP); }

  cy.get(".btn-register-new").first().click();
  cy.wait(SLEEP);
}

// ─── Test Suite ──────────────────────────────────────────────────────────────
describe("Register Test Suite", () => {

  it("Chạy tất cả test cases từ TC_register.xlsx", () => {
    cy.task("loadRegisterData").then((cases) => {
      cy.log(`Đọc được ${cases.length} test cases`);

      cases.forEach((tc) => {
        cy.then(() => {
          cy.log(`--- ${tc.id}: ${tc.email} ---`);
          doRegister(tc);

          cy.url().then((url) => {
            const success = url.toLowerCase().includes("/account/login")
                         || url.toLowerCase().includes("/product/home");

            if (success) {
              const actual = `Đăng ký thành công. URL: ${url}`;
              cy.task("writeRegisterResult", { tcId: tc.id, actual, status: "PASS" });
              cy.log(`[${tc.id}] PASS`);
            } else {
              cy.get("body").then(($body) => {
                const errEl = $body.find(".alert-danger");
                const error = errEl.length ? errEl.text().trim() : `Đăng ký thất bại. URL: ${url}`;
                cy.task("writeRegisterResult", { tcId: tc.id, actual: error, status: "FAIL" });
                cy.log(`[${tc.id}] FAIL | ${error}`);
              });
            }
          });
        });
      });
    });
  });
});
