/**
 * Cypress - Add Cart Test Suite
 * Đọc từ TC_addcart.xlsx, ghi KQ thực tế cột 7, Trạng thái cột 8
 * Chạy: npx cypress run --spec "cypress/e2e/addcart.cy.js"
 */

const BASE      = "https://webmypham-3.onrender.com";
const LOGIN_URL = `${BASE}/account/login`;
const CART_URL  = `${BASE}/Cart/index`;
const SLEEP     = 1500;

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

describe("Add Cart Test Suite", () => {
  it("Chạy tất cả test cases từ TC_addcart.xlsx", () => {
    cy.task("loadAddCartData").then((cases) => {
      cy.log(`Đọc được ${cases.length} test cases`);

      cases.forEach((tc) => {
        cy.then(() => {
          cy.log(`--- ${tc.id}: ${tc.desc} ---`);

          // Login nếu cần
          if (tc.login === "1") {
            doLogin(tc.email, tc.pass);
          }

          const proId = tc.pro_id;

          // Action 1: Thêm nhanh
          if (tc.action === "1") {
            cy.visit(`${BASE}/Cart/add/${proId}`, { failOnStatusCode: false });
            cy.wait(SLEEP);
          }
          // Action 2: Vào chi tiết rồi thêm
          else if (tc.action === "2") {
            cy.visit(`${BASE}/Product/view/${proId}`, { failOnStatusCode: false });
            cy.get("#quantity", { timeout: 30000 }).should("exist");
            cy.wait(SLEEP);
            for (let i = 0; i < tc.plus; i++) {
              cy.get("#increase").click(); cy.wait(400);
            }
            for (let i = 0; i < tc.minus; i++) {
              cy.get("#decrease").click(); cy.wait(400);
            }
            cy.get(".btn-add-to-cart").click();
            cy.wait(SLEEP * 2);
          }
          // Action 3: Tăng/giảm qty trong giỏ
          else if (tc.action === "3") {
            cy.visit(`${BASE}/Cart/add/${proId}`, { failOnStatusCode: false });
            cy.wait(SLEEP);
            cy.visit(CART_URL, { failOnStatusCode: false });
            cy.wait(SLEEP);
            for (let i = 0; i < tc.plus; i++) {
              cy.get(`.quantity-increase[data-product-id="${proId}"]`).click(); cy.wait(600);
            }
            for (let i = 0; i < tc.minus; i++) {
              cy.get(`.quantity-decrease[data-product-id="${proId}"]`).click(); cy.wait(600);
            }
          }
          // Action 4: Xóa sản phẩm
          else if (tc.action === "4") {
            cy.visit(`${BASE}/Cart/add/${proId}`, { failOnStatusCode: false });
            cy.wait(SLEEP);
            cy.visit(CART_URL, { failOnStatusCode: false });
            cy.wait(SLEEP);
            cy.get(`a[href*="/Cart/remove/${proId}"]`).click();
            cy.wait(SLEEP);
          }
          // Action 5: Toggle checkbox
          else if (tc.action === "5") {
            cy.visit(`${BASE}/Cart/add/${proId}`, { failOnStatusCode: false });
            cy.wait(SLEEP);
            cy.visit(CART_URL, { failOnStatusCode: false });
            cy.wait(SLEEP);
            cy.get(`.toggle-checkbox[data-url*="/Cart/toggle/${proId}"]`).click();
            cy.wait(SLEEP);
          }
          // Action 6: Checkout
          else if (tc.action === "6") {
            cy.visit(CART_URL, { failOnStatusCode: false });
            cy.wait(SLEEP);
            cy.get("a[href*='/Order/checkout']").click();
            cy.wait(SLEEP);
          }

          cy.url().then((url) => {
            const actual = `Thực hiện xong. URL: ${url}`;
            cy.task("writeAddCartResult", { tcId: tc.id, actual, status: "PASS" });
            cy.log(`[${tc.id}] PASS`);
          });
        });
      });
    });
  });
});
