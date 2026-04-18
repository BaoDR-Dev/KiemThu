"""
Đọc TC_w_checkout.xlsx → xuất w_checkout_data.json
Format: "account_id","total_amount","transaction_id","payment_method","address","phone"

Chạy: python test-data/excel_to_json_w_checkout.py
"""
import json, re
import openpyxl

EXCEL_PATH = r"C:\laragon\www\KiemThu\test-data\TC_w_checkout.xlsx"
JSON_PATH  = r"C:\laragon\www\KiemThu\test-data\w_checkout_data.json"

PASS_KW = ["thành công", "hợp lệ", "đúng", "giảm"]
FAIL_KW = ["không", "lỗi", "trống", "thiếu", "rỗng", "không hợp lệ"]

def infer_expected(kq: str) -> str:
    t = kq.lower().strip()
    # Check FAIL trước vì "Lỗi:..." phải là FAIL dù có chứa từ khác
    for k in FAIL_KW:
        if k in t: return "FAIL"
    for k in PASS_KW:
        if k in t: return "PASS"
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

    # Bỏ qua dòng không có dữ liệu vào (BUG TC không có format chuẩn)
    if not parts or len(parts) < 4:
        continue
    account_id     = parts[0] if len(parts) > 0 else ""
    total_amount   = parts[1] if len(parts) > 1 else "0"
    transaction_id = parts[2] if len(parts) > 2 else ""
    payment_method = parts[3] if len(parts) > 3 else "cash"
    address        = parts[4] if len(parts) > 4 else ""
    phone          = parts[5] if len(parts) > 5 else ""
    product_id     = parts[6] if len(parts) > 6 else "1"
    quantity       = parts[7] if len(parts) > 7 else "1"
    price          = parts[8] if len(parts) > 8 else total_amount

    kq_mong_doi = str(row[5]).strip() if row[5] else ""
    expected    = infer_expected(kq_mong_doi)

    data[tc_id] = {
        "account_id": account_id, "total_amount": total_amount,
        "transaction_id": transaction_id, "payment_method": payment_method,
        "address": address, "phone": phone,
        "product_id": product_id, "quantity": quantity, "price": price,
        "kq_mong_doi": kq_mong_doi, "expected": expected,
    }

with open(JSON_PATH, "w", encoding="utf-8") as f:
    json.dump({"testcases": data}, f, ensure_ascii=False, indent=2)

print(f"Đã xuất {len(data)} test case → {JSON_PATH}")
for tc, d in data.items():
    print(f"  {tc}: expected={d['expected']}  ({d['kq_mong_doi'][:50]})")
