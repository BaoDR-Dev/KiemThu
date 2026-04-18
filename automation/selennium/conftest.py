"""
Pytest conftest - đọc data từ data_login.xlsx, ghi kết quả sau khi test xong
"""
import os
import pytest
import openpyxl
from openpyxl.styles import PatternFill, Alignment
from selenium import webdriver
from selenium.webdriver.chrome.options import Options

EXCEL_PATH = r"C:\laragon\www\KiemThu\test-data\TC_login.xlsx"
SLEEP      = 0.5  # giây delay giữa các thao tác

PASS_FILL = PatternFill("solid", fgColor="C6EFCE")
FAIL_FILL = PatternFill("solid", fgColor="FFC7CE")
CENTER    = Alignment(horizontal="center", vertical="center")


def load_excel_data():
    """Đọc tất cả test case từ TC_login.xlsx, trả về dict {tc_id: {...}}"""
    import re
    PASS_KW = ["thành công", "success"]
    FAIL_KW = ["lỗi", "không", "thất bại", "trống", "chưa", "vô hiệu", "sai"]

    wb = openpyxl.load_workbook(EXCEL_PATH)
    ws = wb["Sheet1"]
    data = {}
    for row in ws.iter_rows(min_row=2, values_only=True):
        tc_id = row[0]
        if not tc_id:
            continue
        raw = str(row[4]).strip() if row[4] else ""
        m = re.match(r'"([^"]*)","([^"]*)"', raw)
        kq = str(row[5]).lower().strip() if row[5] else ""
        expected = "FAIL"
        for k in PASS_KW:
            if k in kq:
                expected = "PASS"
                break
        data[tc_id] = {
            "email":    m.group(1).strip() if m else "",
            "password": m.group(2).strip() if m else "",
            "expected": expected,
        }
    return data


def write_result(tc_id, actual_result, status):
    """Ghi kết quả thực tế + PASS/FAIL vào cột 7 và 8"""
    wb = openpyxl.load_workbook(EXCEL_PATH)
    ws = wb["Sheet1"]

    for row in ws.iter_rows(min_row=2):
        if row[0].value == tc_id:
            row[6].value = actual_result   # col G - KQ thực tế
            row[7].value = status          # col H - Trạng thái
            row[7].fill  = PASS_FILL if status == "PASS" else FAIL_FILL
            row[7].alignment = CENTER
            break

    wb.save(EXCEL_PATH)


# ---- Fixtures ----

@pytest.fixture(scope="session")
def excel_data():
    return load_excel_data()


@pytest.fixture(scope="function")
def driver():
    options = Options()
    options.add_argument("--start-maximized")
    options.add_argument("--disable-notifications")
    # options.add_argument("--headless=new")
    drv = webdriver.Chrome(options=options)
    drv.implicitly_wait(10)
    yield drv
    drv.quit()
