/**
 * Cypress - Change Password Test Suite
 * Đọc từ TC_changepassword.xlsx, ghi KQ thực tế cột 7, Trạng thái cột 8
 * Chạy: npx cypress run --spec "cypress/e2e/changepassword.cy.js"
 */

const BASE        = "https://webmypham-3.onrender.com";
const LOGIN_URL   = `${BASE}/account/login`;
const PROFILE_URL = `${BASE}/product/home`;
const SLEEP       = 1200;

function doLogin(email, password) {
  cy.visit(LOGIN_URL, { failOnStatusCode: false });
  cy.get("#email", { timeout: 60000 }).should("be.visible");
  cy.get("#email").clear().type(email);
  cy.wait(SLEEP);
  cy.get("#password").clear().type(password);
  cy.wait(SLEEP);
  cy.get(".btn-login-new").click();
  cy.wait(SLEEP * 2);
}

function openModal() {
  cy.visit(PROFILE_URL, { failOnStatusCode: false });
  cy.wait(SLEEP);
  cy.window().then((win) => {
    const link = win.document.querySelector("a[data-bs-target='#changePasswordModal']");
    if (link) link.click();
  });
  cy.wait(SLEEP);
  cy.get("#changePasswordModal", { timeout: 10000 }).should("be.visible");
  cy.get("#currentPassword", { timeout: 10000 }).should("be.visible");
  cy.wait(SLEEP);
}

describe("Change Password Test Suite", () => {
  it("Chạy tất cả test cases từ TC_changepassword.xlsx", () => {
    cy.task("loadChangePasswordData").then((cases) => {
      cy.log(`Đọc được ${cases.length} test cases`);

      cases.forEach((tc) => {
        cy.then(() => {
          cy.log(`--- ${tc.id}: ${tc.desc} ---`);

          doLogin(tc.email, tc.pass);
          openModal();

          cy.get("#currentPassword").click().clear().type(tc.old_pass);
          cy.wait(500);
          cy.get("#newPassword").click().clear().type(tc.new_pass);
          cy.wait(500);
          cy.get("#confirmPassword").click().clear().type(tc.confirm_pass);
          cy.wait(500);

          cy.get("#changePasswordForm button[type='submit']").click();
          cy.wait(SLEEP * 2);

          cy.get("body").then(($body) => {
            const msgEl = $body.find("#changePasswordMessage");
            const classes = msgEl.attr("class") || "";
            const text = msgEl.text().trim();
            const hasMsg = !classes.includes("d-none") && text.length > 0;
            const isSuccess = classes.includes("text-success");

            let actual, status;
            if (hasMsg) {
              actual = text;
              status = isSuccess || text.toLowerCase().includes("thành công") ? "PASS" : "FAIL";
            } else {
              // Modal đóng = thành công
              const modalVisible = $body.find("#changePasswordModal.show").length > 0;
              actual = modalVisible ? "Không xác định" : "Modal đã đóng - Cập nhật thành công";
              status = modalVisible ? "FAIL" : "PASS";
            }

            cy.task("writeChangePasswordResult", { tcId: tc.id, actual, status });
            cy.log(`[${tc.id}] ${status} | ${actual}`);
          });
        });
      });
    });
  });
});
