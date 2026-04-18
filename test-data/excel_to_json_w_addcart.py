"""
Đọc TC_w_addcart.xlsx → xuất w_addcart_data.json cho PHPUnit whitebox test.
Format dữ liệu vào: "account_id","product_id","quantity","action"

Chạy: python test-data/excel_to_json_w_addcart.py
"""
import json, re
import openpyxl

EXCEL_PATH = r"C:\laragon\www\KiemThu\test-data\TC_w_addcart.xlsx"
JSON_PATH  = r"C:\laragon\www\KiemThu\test-data\w_addcart_data.json"

PASS_KW = ["thành công", "tổng", "toggle", "rỗng"]
FAIL_KW = ["không", "lỗi", "hết", "âm"]

def infer_expected(kq: str) -> str:
    t = kq.lower().strip()
    for k in PASS_KW:
        if k in t: return "PASS"
    for k in FAIL_KW:
        if k in t: return "FAIL"
    return "PASS"

wb = openpyxl.load_workbook(EXCEL_PATH)
ws = wb["Sheet1"]

data = {}
for row in ws.iter_rows(min_row=2, values_only=True):
    tc_id = row[0]
    if not tc_id:
        continue

    raw    = str(row[4]).strip() if row[4] else ""
    parts  = re.findall(r'"([^"]*)"', raw)
    account_id = parts[0].strip() if len(parts) > 0 else ""
    product_id = parts[1].strip() if len(parts) > 1 else ""
    quantity   = parts[2].strip() if len(parts) > 2 else "0"
    action     = parts[3].strip() if len(parts) > 3 else "add"

    kq_mong_doi = str(row[5]).strip() if row[5] else ""
    expected    = infer_expected(kq_mong_doi)

    data[tc_id] = {
        "account_id": account_id,
        "product_id": product_id,
        "quantity":   quantity,
        "action":     action,
        "kq_mong_doi": kq_mong_doi,
        "expected":   expected,
    }

with open(JSON_PATH, "w", encoding="utf-8") as f:
    json.dump({"testcases": data}, f, ensure_ascii=False, indent=2)

print(f"Đã xuất {len(data)} test case → {JSON_PATH}")
for tc, d in data.items():
    print(f"  {tc}: action={d['action']} expected={d['expected']}  ({d['kq_mong_doi'][:40]})")
