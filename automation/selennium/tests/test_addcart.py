"""
Selenium - Add Cart Test Suite
Đọc từ TC_addcart.xlsx, ghi KQ thực tế cột 7, Trạng thái cột 8
Chạy: pytest tests/test_addcart.py -v
"""
import re, time, pytest, openpyxl
from openpyxl.styles import PatternFill, Alignment
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

EXCEL_PATH = r"C:\laragon\www\KiemThu\test-data\TC_addcart.xlsx"
BASE       = "https://webmypham-3.onrender.com"
LOGIN_URL  = f"{BASE}/account/login"
CART_URL   = f"{BASE}/Cart/index"
SLEEP      = 1.5
PASS_FILL  = PatternFill("solid", fgColor="C6EFCE")
FAIL_FILL  = PatternFill("solid", fgColor="FFC7CE")
CENTER     = Alignment(horizontal="center", vertical="center")


def load_data():
    wb = openpyxl.load_workbook(EXCEL_PATH)
    ws = wb["Sheet1"]
    rows = []
    for row in ws.iter_rows(min_row=2, values_only=True):
        if not row[0]: continue
        raw = str(row[4]).strip() if row[4] else ""
        m = re.match(r'"([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)"', raw)
        rows.append({
            "id":     row[0],
            "desc":   str(row[2]) if row[2] else "",
            "login":  m.group(1) if m else "0",
            "email":  m.group(2) if m else "",
            "pass":   m.group(3) if m else "",
            "pro_id": m.group(4) if m else "",
            "action": m.group(5) if m else "0",
            "plus":   int(m.group(6)) if m else 0,
            "minus":  int(m.group(7)) if m else 0,
            "nav":    m.group(8) if m else "1",
        })
    return rows


def write_result(tc_id, actual, status):
    wb = openpyxl.load_workbook(EXCEL_PATH)
    ws = wb["Sheet1"]
    for row in ws.iter_rows(min_row=2):
        if row[0].value == tc_id:
            row[6].value = actual
            row[7].value = status
            row[7].fill  = PASS_FILL if status == "PASS" else FAIL_FILL
            row[7].alignment = CENTER
            break
    wb.save(EXCEL_PATH)


def do_login(driver, email, password):
    driver.get(LOGIN_URL)
    WebDriverWait(driver, 60).until(EC.visibility_of_element_located((By.ID, "email")))
    driver.find_element(By.ID, "email").send_keys(email)
    time.sleep(0.5)
    driver.find_element(By.ID, "password").send_keys(password)
    time.sleep(0.5)
    driver.find_element(By.CSS_SELECTOR, ".btn-login-new").click()
    time.sleep(SLEEP * 2)


@pytest.mark.parametrize("tc", load_data(), ids=[r["id"] for r in load_data()])
def test_addcart(driver, tc):
    actual = ""
    status = "FAIL"
    try:
        # Login nếu cần
        if tc["login"] == "1":
            do_login(driver, tc["email"], tc["pass"])

        pro_id = tc["pro_id"]
        action = tc["action"]

        # Action 1: Thêm nhanh qua Cart/add/{id}
        if action == "1":
            driver.get(f"{BASE}/Cart/add/{pro_id}")
            time.sleep(SLEEP)

        # Action 2: Vào trang chi tiết rồi thêm
        elif action == "2":
            driver.get(f"{BASE}/Product/view/{pro_id}")
            WebDriverWait(driver, 30).until(EC.visibility_of_element_located((By.ID, "quantity")))
            time.sleep(SLEEP)
            for _ in range(tc["plus"]):
                driver.find_element(By.ID, "increase").click(); time.sleep(0.4)
            for _ in range(tc["minus"]):
                driver.find_element(By.ID, "decrease").click(); time.sleep(0.4)
            driver.find_element(By.CSS_SELECTOR, ".btn-add-to-cart").click()
            time.sleep(SLEEP * 2)

        # Action 3: Tăng/giảm qty trong giỏ
        elif action == "3":
            driver.get(f"{BASE}/Cart/add/{pro_id}"); time.sleep(SLEEP)
            driver.get(CART_URL); time.sleep(SLEEP)
            for _ in range(tc["plus"]):
                driver.find_element(By.CSS_SELECTOR, f".quantity-increase[data-product-id='{pro_id}']").click(); time.sleep(0.6)
            for _ in range(tc["minus"]):
                btn = driver.find_element(By.CSS_SELECTOR, f".quantity-decrease[data-product-id='{pro_id}']")
                if btn.is_enabled(): btn.click(); time.sleep(0.6)

        # Action 4: Xóa sản phẩm
        elif action == "4":
            driver.get(f"{BASE}/Cart/add/{pro_id}"); time.sleep(SLEEP)
            driver.get(CART_URL); time.sleep(SLEEP)
            driver.find_element(By.CSS_SELECTOR, f"a[href*='/Cart/remove/{pro_id}']").click()
            time.sleep(SLEEP)

        # Action 5: Toggle checkbox
        elif action == "5":
            driver.get(f"{BASE}/Cart/add/{pro_id}"); time.sleep(SLEEP)
            driver.get(CART_URL); time.sleep(SLEEP)
            driver.find_element(By.CSS_SELECTOR, f".toggle-checkbox[data-url*='/Cart/toggle/{pro_id}']").click()
            time.sleep(SLEEP)

        # Action 6: Checkout
        elif action == "6":
            driver.get(CART_URL); time.sleep(SLEEP)
            driver.find_element(By.CSS_SELECTOR, "a[href*='/Order/checkout']").click()
            time.sleep(SLEEP)

        actual = f"Thực hiện xong. URL: {driver.current_url}"
        status = "PASS"

    except Exception as e:
        actual = f"Lỗi: {str(e)[:200]}"
        status = "FAIL"

    write_result(tc["id"], actual, status)
    assert status == "PASS", f"[{tc['id']}] {actual}"
