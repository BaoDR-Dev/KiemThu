"""
Selenium - Login Test Suite
Tự động đọc TẤT CẢ test cases từ data_login.xlsx
Thêm row vào Excel → tự chạy thêm, không cần sửa code
Chạy: pytest tests/test_login.py -v
"""
import time
import pytest
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from conftest import write_result, load_excel_data, SLEEP

LOGIN_URL = "https://webmypham-3.onrender.com/account/login"


# ─── Helper ───────────────────────────────────────────────────────────────────

def open_login(driver):
    driver.get(LOGIN_URL)
    WebDriverWait(driver, 60).until(
        EC.visibility_of_element_located((By.ID, "email"))
    )
    time.sleep(SLEEP)

def fill_email(driver, email):
    field = driver.find_element(By.ID, "email")
    field.clear()
    time.sleep(SLEEP)
    if email:
        field.send_keys(email)
    time.sleep(SLEEP)

def fill_password(driver, password):
    field = driver.find_element(By.ID, "password")
    field.clear()
    time.sleep(SLEEP)
    if password:
        field.send_keys(password)
    time.sleep(SLEEP)

def click_submit(driver):
    driver.find_element(By.CSS_SELECTOR, ".btn-login-new").click()
    time.sleep(SLEEP)

def get_result(driver):
    """Chờ URL đổi HOẶC alert lỗi xuất hiện, trả về (logged_in, error_msg)"""
    try:
        WebDriverWait(driver, 20).until(lambda d:
            "/account/login" not in d.current_url.lower()
            or len(d.find_elements(By.CSS_SELECTOR, ".alert-danger")) > 0
        )
    except Exception:
        pass

    if "/account/login" not in driver.current_url.lower():
        return True, ""
    try:
        el = driver.find_element(By.CSS_SELECTOR, ".alert-danger div:last-child")
        return False, el.text.strip()
    except Exception:
        return False, ""


# ─── Tự động tạo test từ Excel ────────────────────────────────────────────────

def run_login_test(driver, tc):
    """Chạy 1 test case, ghi kết quả vào Excel"""
    email    = tc["email"]
    password = tc["password"]

    open_login(driver)

    # Bypass HTML5 email validation nếu email không có @
    if email and "@" not in email:
        driver.execute_script("document.getElementById('email').type='text';")
        time.sleep(0.3)

    fill_email(driver, email)
    fill_password(driver, password)
    click_submit(driver)

    logged_in, error_msg = get_result(driver)

    actual      = f"Đăng nhập thành công. URL: {driver.current_url}" if logged_in \
                  else (error_msg or "Đăng nhập thất bại")

    # Xác định actual status
    actual_status = "PASS" if logged_in else "FAIL"

    # So sánh với expected từ Excel
    expected = tc.get("expected", "PASS")
    final_status = "PASS" if actual_status == expected else "FAIL"

    write_result(tc["id"], actual, final_status)
    assert final_status == "PASS", \
        f"[{tc['id']}] Mong doi: {expected} | Thuc te: {actual_status} | {actual}"


# ─── Pytest parametrize: tự động từ Excel ────────────────────────────────────

def get_all_test_cases():
    """Đọc tất cả TC từ Excel để parametrize"""
    data = load_excel_data()
    return [{"id": k, **v} for k, v in data.items()]


@pytest.mark.parametrize(
    "tc",
    get_all_test_cases(),
    ids=[tc["id"] for tc in get_all_test_cases()]
)
def test_login(driver, tc):
    run_login_test(driver, tc)
