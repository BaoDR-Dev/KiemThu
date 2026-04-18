"""
Đọc phpunit_results.json → ghi KQ thực tế + Trạng thái vào TC_login.xlsx
Trạng thái = so sánh KQ thực tế với KQ mong đợi (col[5]) trong Excel

Chạy: python test-data/write_results.py
"""
import json, os
import openpyxl
from openpyxl.styles import PatternFill, Alignment

EXCEL_PATH   = r"C:\laragon\www\KiemThu\test-data\TC_login.xlsx"
RESULTS_PATH = r"C:\laragon\www\KiemThu\test-data\phpunit_results.json"

PASS_FILL = PatternFill("solid", fgColor="C6EFCE")  # xanh lá
FAIL_FILL = PatternFill("solid", fgColor="FFC7CE")  # đỏ hồng
CENTER    = Alignment(horizontal="center", vertical="center")

PASS_KEYWORDS = ["thành công", "success"]
FAIL_KEYWORDS = ["lỗi", "không", "thất bại", "trống", "fail", "error", "invalid"]

def infer_expected(kq_mong_doi: str) -> str:
    text = kq_mong_doi.lower().strip()
    for kw in PASS_KEYWORDS:
        if kw in text:
            return "PASS"
    for kw in FAIL_KEYWORDS:
        if kw in text:
            return "FAIL"
    return "PASS"

def infer_actual(actual: str) -> str:
    text = actual.lower().strip()
    for kw in PASS_KEYWORDS:
        if kw in text:
            return "PASS"
    return "FAIL"

if not os.path.exists(RESULTS_PATH):
    print(f"Không tìm thấy {RESULTS_PATH}. Chạy PHPUnit trước.")
    exit(1)

with open(RESULTS_PATH, encoding="utf-8") as f:
    results = json.load(f)

wb = openpyxl.load_workbook(EXCEL_PATH)
ws = wb["Sheet1"]

updated = 0
for row in ws.iter_rows(min_row=2):
    tc_id = row[0].value
    if not tc_id or tc_id not in results:
        continue

    actual_text  = results[tc_id].get("actual", "")
    kq_mong_doi  = str(row[5].value).strip() if row[5].value else ""

    expected_status = infer_expected(kq_mong_doi)   # suy ra từ KQ mong đợi
    actual_status   = infer_actual(actual_text)      # suy ra từ KQ thực tế

    # Trạng thái = PASS nếu thực tế khớp mong đợi, ngược lại FAIL
    trang_thai = "PASS" if actual_status == expected_status else "FAIL"

    row[6].value     = actual_text                   # col G - KQ thực tế
    row[7].value     = trang_thai                    # col H - Trạng thái
    row[7].fill      = PASS_FILL if trang_thai == "PASS" else FAIL_FILL
    row[7].alignment = CENTER
    updated += 1

    print(f"  {tc_id}: KQ mong đợi={expected_status} | KQ thực tế={actual_status} | Trạng thái={trang_thai}")

wb.save(EXCEL_PATH)
print(f"\nĐã cập nhật {updated} test case vào Excel")
