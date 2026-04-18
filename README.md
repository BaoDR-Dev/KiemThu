# Automation Testing - Web Mỹ Phẩm The Boys

**URL:** https://webmypham-3.onrender.com  
**Phạm vi:** Kiểm thử chức năng Đăng nhập (20 test cases)

---

## Cấu trúc dự án

```
├── test-data/
│   ├── login_test_data.py       # Script tạo file Excel
│   └── login_test_data.xlsx     # File test data + kết quả (PASS/FAIL)
│
└── automation/
    ├── cypress/                 # JavaScript - E2E
    ├── playwright/              # JavaScript - E2E
    ├── selennium/               # Python - WebDriver
    └── testcafe/                # JavaScript - E2E
```

---

## Tài khoản test cần tạo trong DB

| Email | Password | Role | is_active | is_verified |
|---|---|---|---|---|
| user@gmail.com | User@123 | user | 1 | 1 |
| admin@gmail.com | Admin@123 | admin | 1 | 1 |
| disabled@gmail.com | Disabled@123 | user | 0 | 1 |
| unverified@gmail.com | Unverified@123 | user | 1 | 0 |

---

## 1. Selenium (Python)

```bash
cd automation/selennium
pip install -r requirements.txt
pip install pytest-json-report

# Chạy test
pytest tests/test_login.py -v

# Chạy test + ghi kết quả vào Excel
python update_excel.py
```

---

## 2. Cypress (JavaScript)

```bash
cd automation/cypress
npm install

# Chạy headless
npm test

# Chạy có giao diện
npm run test:open

# Ghi kết quả vào Excel (cần cài thêm reporter)
npm install --save-dev mochawesome
npx cypress run --reporter mochawesome --reporter-options reportDir=cypress/reports,inline=true,json=true
node update_excel.js
```

---

## 3. Playwright (JavaScript)

```bash
cd automation/playwright
npm install
npx playwright install chromium

# Chạy test
npm test

# Xem report HTML
npm run report

# Ghi kết quả vào Excel
node update_excel.js
```

---

## 4. TestCafe (JavaScript)

```bash
cd automation/testcafe
npm install

# Chạy test
npm test

# Chạy + xuất JSON report rồi ghi Excel
npx testcafe chrome tests/login.test.js --reporter json:report.json
node update_excel.js
```

---

## File Excel kết quả

`test-data/login_test_data.xlsx` gồm các cột:
- STT, Test Case ID, Mô tả, Email, Password
- Kết quả mong đợi, URL Redirect mong đợi
- **Kết quả thực tế** (tự động điền sau khi chạy)
- **URL Redirect thực tế** (điền thủ công hoặc tự động)
- **Trạng thái: PASS / FAIL** (màu xanh/đỏ)
- Ghi chú
