"""
Selenium - Register Test Suite
Đọc từ TC_register.xlsx, ghi KQ thực tế cột 7, Trạng thái cột 8
Chạy: pytest tests/test_register.py -v
"""
import re
import time
import pytest
import openpyxl
from openpyxl.styles import PatternFill, Alignment
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

EXCEL_PATH   = r"C:\laragon\www\KiemThu\test-data\TC_register.xlsx"
REGISTER_URL = "https://webmypham-3.onrender.com/account/register"
SLEEP        = 1.2
PASS_FILL    = PatternFill("solid", fgColor="C6EFCE")
FAIL_FILL    = PatternFill("solid", fgColor="FFC7CE")
CENTER       = Alignment(horizontal="center", vertical="center")


def load_data():
    PASS_KW = ["thành công", "success"]
    FAIL_KW = ["lỗi", "không", "thất bại", "trống", "sai", "thiếu"]
    wb = openpyxl.load_workbook(EXCEL_PATH)
    ws = wb["Sheet1"]
    rows = []
    for row in ws.iter_rows(min_row=2, values_only=True):
        tc_id = row[0]
        if not tc_id:
            continue
        raw = str(row[4]).strip() if row[4] else ""
        m = re.match(r'"([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)"', raw)
        kq = str(row[5]).lower().strip() if row[5] else ""
        expected = "FAIL"
        for k in PASS_KW:
            if k in kq:
                expected = "PASS"
                break
        rows.append({
            "id":      tc_id,
            "desc":    str(row[2]) if row[2] else "",
            "name":    m.group(1) if m else "",
            "email":   m.group(2) if m else "",
            "pass":    m.group(3) if m else "",
            "repass":  m.group(4) if m else "",
            "phone":   m.group(5) if m else "",
            "dob":     m.group(6) if m else "",
            "address": m.group(7) if m else "",
            "expected": expected,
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


def convert_dob(dob):
    """DD/MM/YYYY → YYYY-MM-DD"""
    parts = dob.split("/")
    if len(parts) == 3:
        return f"{parts[2]}-{parts[1].zfill(2)}-{parts[0].zfill(2)}"
    return dob


@pytest.mark.parametrize("tc", load_data(), ids=[r["id"] for r in load_data()])
def test_register(driver, tc):
    actual = ""
    status = "FAIL"
    try:
        driver.get(REGISTER_URL)
        WebDriverWait(driver, 60).until(EC.visibility_of_element_located((By.ID, "fullname")))
        time.sleep(SLEEP)

        if tc["name"]:
            driver.find_element(By.ID, "fullname").clear()
            driver.find_element(By.ID, "fullname").send_keys(tc["name"])
            time.sleep(0.5)
        if tc["email"]:
            driver.find_element(By.ID, "email").clear()
            driver.find_element(By.ID, "email").send_keys(tc["email"])
            time.sleep(0.5)
        if tc["pass"]:
            driver.find_element(By.ID, "password").clear()
            driver.find_element(By.ID, "password").send_keys(tc["pass"])
            time.sleep(0.5)
        if tc["repass"]:
            driver.find_element(By.ID, "confirmpassword").clear()
            driver.find_element(By.ID, "confirmpassword").send_keys(tc["repass"])
            time.sleep(0.5)
        if tc["phone"]:
            driver.find_element(By.ID, "phone_number").clear()
            driver.find_element(By.ID, "phone_number").send_keys(tc["phone"])
            time.sleep(0.5)
        if tc["dob"]:
            dob = convert_dob(tc["dob"])
            driver.execute_script(f"document.getElementById('birth_date').value='{dob}'")
            time.sleep(0.5)
        if tc["address"]:
            driver.find_element(By.ID, "address").clear()
            driver.find_element(By.ID, "address").send_keys(tc["address"])
            time.sleep(0.5)

        driver.find_element(By.CSS_SELECTOR, ".btn-register-new").click()
        time.sleep(SLEEP * 2)

        url = driver.current_url.lower()
        if "/account/login" in url or "/product/home" in url:
            actual      = f"Đăng ký thành công. URL: {driver.current_url}"
            actual_status = "PASS"
        else:
            try:
                err = driver.find_element(By.CSS_SELECTOR, ".alert-danger, .text-danger")
                actual = err.text.strip()
            except Exception:
                actual = f"Đăng ký thất bại. URL: {driver.current_url}"
            actual_status = "FAIL"

    except Exception as e:
        actual = f"Lỗi: {str(e)[:200]}"
        actual_status = "FAIL"

    final_status = "PASS" if actual_status == tc["expected"] else "FAIL"
    write_result(tc["id"], actual, final_status)
    assert final_status == "PASS", f"[{tc['id']}] Mong doi: {tc['expected']} | Thuc te: {actual_status} | {actual}"
