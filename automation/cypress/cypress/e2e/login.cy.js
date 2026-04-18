/**
 * Cypress - Login Test Suite
 * Đọc từ TC_login.xlsx, ghi KQ thực tế + Trạng thái
 * Chạy: npx cypress run --headed
 */

const LOGIN_URL  = "https://webmypham-3.onrender.com/account/login";
const LOGOUT_URL = "https://webmypham-3.onrender.com/account/logout";
const SLEEP      = 1500;

// ─── Helper ──────────────────────────────────────────────────────────────────
function logout() {
  cy.visit(LOGOUT_URL, { failOnStatusCode: false });
  cy.wait(1000);
}

function openLogin() {
  logout();
  cy.visit(LOGIN_URL, { failOnStatusCode: false });
  cy.get("#email", { timeout: 60000 }).should("be.visible");
  cy.wait(SLEEP);
}

function doLogin(email, password) {
  openLogin();
  if (email && !email.includes("@")) {
    cy.get("#email").invoke("attr", "type", "text");
  }
  if (email) {
    cy.get("#email").clear().type(email);
    cy.wait(SLEEP);
  }
  if (password) {
    cy.get("#password").clear().type(password);
    cy.wait(SLEEP);
  }
  cy.get(".btn-login-new").click();
  cy.wait(SLEEP);
}

// ─── Test Suite ──────────────────────────────────────────────────────────────
describe("Login Test Suite", () => {

  it("Chạy tất cả test cases từ TC_login.xlsx", () => {
    cy.task("loadExcelData").then((cases) => {
      cy.log(`Đọc được ${cases.length} test cases`);

      cases.forEach((tc) => {
        cy.then(() => {
          cy.log(`--- Bắt đầu ${tc.id}: ${tc.email} ---`);
          doLogin(tc.email, tc.password);

          cy.url().then((url) => {
            const loggedIn = !url.toLowerCase().includes("/account/login");

            if (loggedIn) {
              const actual = `Đăng nhập thành công. URL: ${url}`;
              cy.task("writeResult", { tcId: tc.id, actual, status: "PASS" });
              cy.log(`[${tc.id}] PASS`);
            } else {
              cy.get("body").then(($body) => {
                const errEl = $body.find(".alert-danger div:last-child");
                const error = errEl.length ? errEl.text().trim() : "Đăng nhập thất bại";
                cy.task("writeResult", { tcId: tc.id, actual: error, status: "FAIL" });
                cy.log(`[${tc.id}] FAIL | ${error}`);
              });
            }
          });
        });
      });
    });
  });
});
