"""
Selenium - Change Password Test Suite
Đọc từ TC_changepassword.xlsx, ghi KQ thực tế cột 7, Trạng thái cột 8
Chạy: pytest tests/test_changepassword.py -v
"""
import re, time, pytest, openpyxl
from openpyxl.styles import PatternFill, Alignment
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

EXCEL_PATH   = r"C:\laragon\www\KiemThu\test-data\TC_changepassword.xlsx"
BASE         = "https://webmypham-3.onrender.com"
LOGIN_URL    = f"{BASE}/account/login"
PROFILE_URL  = f"{BASE}/product/home"
SLEEP        = 1.2
PASS_FILL    = PatternFill("solid", fgColor="C6EFCE")
FAIL_FILL    = PatternFill("solid", fgColor="FFC7CE")
CENTER       = Alignment(horizontal="center", vertical="center")


def load_data():
    wb = openpyxl.load_workbook(EXCEL_PATH)
    ws = wb["Sheet1"]
    rows = []
    for row in ws.iter_rows(min_row=2, values_only=True):
        if not row[0]: continue
        raw = str(row[4]).strip() if row[4] else ""
        m = re.match(r'"([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)"', raw)
        rows.append({
            "id":           row[0],
            "desc":         str(row[2]) if row[2] else "",
            "email":        m.group(2) if m else "",
            "pass":         m.group(3) if m else "",
            "old_pass":     m.group(4) if m else "",
            "new_pass":     m.group(5) if m else "",
            "confirm_pass": m.group(6) if m else "",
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


def open_change_password_modal(driver):
    driver.get(PROFILE_URL)
    time.sleep(SLEEP)
    # Dùng JS click trực tiếp vào link "Đổi mật khẩu"
    driver.execute_script(
        "document.querySelector(\"a[data-bs-target='#changePasswordModal']\").click();"
    )
    time.sleep(SLEEP)
    WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located((By.ID, "currentPassword"))
    )
    time.sleep(SLEEP)


def get_modal_result(driver):
    time.sleep(2)
    try:
        msg_el = driver.find_element(By.ID, "changePasswordMessage")
        classes = msg_el.get_attribute("class") or ""
        text = msg_el.text.strip()
        if "d-none" not in classes and text:
            success = "text-success" in classes
            return success, text
    except Exception:
        pass
    # Kiểm tra modal đã đóng
    try:
        modal = driver.find_element(By.ID, "changePasswordModal")
        if "show" not in (modal.get_attribute("class") or ""):
            return True, "Modal đã đóng - Cập nhật thành công"
    except Exception:
        pass
    return False, "Không xác định được kết quả"


@pytest.mark.parametrize("tc", load_data(), ids=[r["id"] for r in load_data()])
def test_changepassword(driver, tc):
    actual = ""
    status = "FAIL"
    try:
        do_login(driver, tc["email"], tc["pass"])
        open_change_password_modal(driver)

        driver.find_element(By.ID, "currentPassword").send_keys(tc["old_pass"])
        time.sleep(0.5)
        driver.find_element(By.ID, "newPassword").send_keys(tc["new_pass"])
        time.sleep(0.5)
        driver.find_element(By.ID, "confirmPassword").send_keys(tc["confirm_pass"])
        time.sleep(0.5)

        driver.find_element(By.CSS_SELECTOR, "#changePasswordForm button[type='submit']").click()
        time.sleep(SLEEP * 2)

        success, msg = get_modal_result(driver)
        actual = msg
        # PASS chỉ khi đổi mật khẩu thành công
        status = "PASS" if (success or "thành công" in msg.lower()) else "FAIL"

    except Exception as e:
        actual = f"Lỗi: {str(e)[:200]}"
        status = "FAIL"

    write_result(tc["id"], actual, status)
    assert status == "PASS", f"[{tc['id']}] {actual}"
