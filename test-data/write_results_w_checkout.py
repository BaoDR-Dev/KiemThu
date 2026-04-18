import json, os
import openpyxl
from openpyxl.styles import PatternFill, Alignment

EXCEL_PATH   = r"C:\laragon\www\KiemThu\test-data\TC_w_checkout.xlsx"
RESULTS_PATH = r"C:\laragon\www\KiemThu\test-data\w_checkout_results.json"
PASS_FILL = PatternFill("solid", fgColor="C6EFCE")
FAIL_FILL = PatternFill("solid", fgColor="FFC7CE")
CENTER    = Alignment(horizontal="center", vertical="center")

if not os.path.exists(RESULTS_PATH):
    print(f"Khong tim thay {RESULTS_PATH}. Chay PHPUnit truoc.")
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
    actual = results[tc_id].get("actual", "")
    status = results[tc_id].get("status", "FAIL")
    row[6].value     = actual
    row[7].value     = status
    row[7].fill      = PASS_FILL if status == "PASS" else FAIL_FILL
    row[7].alignment = CENTER
    updated += 1
    print(f"  {tc_id}: {status} | {actual[:60]}")

wb.save(EXCEL_PATH)
print(f"\nDa cap nhat {updated} test case vao {EXCEL_PATH}")
