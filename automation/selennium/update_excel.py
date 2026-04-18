"""
Chạy toàn bộ Selenium test và ghi kết quả vào Excel
Chạy: python update_excel.py
"""
import subprocess
import json
import os
import openpyxl
from openpyxl.styles import PatternFill, Font, Alignment
from datetime import datetime

EXCEL_PATH = "../../test-data/login_test_data.xlsx"
PASS_FILL  = PatternFill("solid", fgColor="C6EFCE")
FAIL_FILL  = PatternFill("solid", fgColor="FFC7CE")
CENTER     = Alignment(horizontal="center", vertical="center")

# Map test id → row số trong Excel (row 2 = TC_LOGIN_001)
TC_ROW_MAP = {
    "test_login_valid_user":        2,
    "test_login_admin":             3,
    "test_login_email_not_exist":   4,
    "test_login_invalid_email_format": 5,
    "test_login_empty_email":       6,
    "test_login_email_with_whitespace": 7,
    "test_login_wrong_password":    8,
    "test_login_empty_password":    9,
    "test_login_disabled_account":  11,
    "test_login_unverified_account":12,
    "test_login_sql_injection":     13,
    "test_login_xss_email":         14,
    "test_login_both_empty":        15,
    "test_login_enter_key":         16,
    "test_forgot_password_link":    17,
    "test_register_link":           18,
}

def run_tests():
    result = subprocess.run(
        ["pytest", "tests/test_login.py", "-v", "--tb=short",
         "--json-report", "--json-report-file=report.json"],
        capture_output=True, text=True, encoding="utf-8"
    )
    print(result.stdout)
    return result.returncode

def update_excel():
    if not os.path.exists("report.json"):
        print("❌ Không tìm thấy report.json. Cài pytest-json-report: pip install pytest-json-report")
        return

    with open("report.json", encoding="utf-8") as f:
        report = json.load(f)

    wb = openpyxl.load_workbook(EXCEL_PATH)
    ws = wb["Login_Test_Cases"]

    for test in report.get("tests", []):
        node_id  = test["nodeid"]          # e.g. tests/test_login.py::TestLogin::test_login_valid_user
        func_name = node_id.split("::")[-1]
        outcome  = test["outcome"]         # passed / failed / error
        row = TC_ROW_MAP.get(func_name)
        if not row:
            continue

        status = "PASS" if outcome == "passed" else "FAIL"
        fill   = PASS_FILL if status == "PASS" else FAIL_FILL

        # Cột 8 = Kết quả thực tế, Cột 10 = Trạng thái
        actual_msg = "Đúng như mong đợi" if status == "PASS" else test.get("call", {}).get("longrepr", "Xem log")
        if isinstance(actual_msg, str) and len(actual_msg) > 200:
            actual_msg = actual_msg[:200] + "..."

        ws.cell(row=row, column=8).value = actual_msg
        ws.cell(row=row, column=10).value = status
        ws.cell(row=row, column=10).fill  = fill
        ws.cell(row=row, column=10).alignment = CENTER

    # Ghi timestamp vào sheet
    ws.cell(row=1, column=11).value = f"Cập nhật: {datetime.now().strftime('%d/%m/%Y %H:%M')}"

    wb.save(EXCEL_PATH)
    print(f"✅ Đã cập nhật kết quả vào {EXCEL_PATH}")

if __name__ == "__main__":
    run_tests()
    update_excel()
