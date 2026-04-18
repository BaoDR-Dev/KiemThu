"""
Đọc TC_w_register.xlsx → xuất w_register_data.json cho PHPUnit whitebox test.
Format: "POST","fullname","email","password","confirmpass","phone","dob","address"

Chạy: python test-data/excel_to_json_w_register.py
"""
import json, re
import openpyxl

EXCEL_PATH = r"C:\laragon\www\KiemThu\test-data\TC_w_register.xlsx"
JSON_PATH  = r"C:\laragon\www\KiemThu\test-data\w_register_data.json"

PASS_KW = ["thành công", "lưu db", "nhánh true"]
FAIL_KW = ["lỗi", "không", "sai", "trống", "thiếu", "nhánh empty", "nhánh else", "nhánh if"]

def infer_expected(kq: str) -> str:
    t = kq.lower().strip()
    for k in PASS_KW:
        if k in t: return "PASS"
    for k in FAIL_KW:
        if k in t: return "FAIL"
    return "PASS"

wb = openpyxl.load_workbook(EXCEL_PATH)
ws = wb["Sheet1"]

data  = {}
seeds = {}  # email đã tồn tại cần seed vào DB

for row in ws.iter_rows(min_row=2, values_only=True):
    tc_id = row[0]
    if not tc_id:
        continue

    raw    = str(row[4]).strip() if row[4] else ""
    parts  = re.findall(r'"([^"]*)"', raw)

    method   = parts[0].upper() if parts else "POST"
    fullname = parts[1].strip() if len(parts) > 1 else ""
    email    = parts[2].strip() if len(parts) > 2 else ""
    password = parts[3].strip() if len(parts) > 3 else ""
    confirm  = parts[4].strip() if len(parts) > 4 else ""
    phone    = parts[5].strip() if len(parts) > 5 else ""
    dob      = parts[6].strip() if len(parts) > 6 else ""
    address  = parts[7].strip() if len(parts) > 7 else ""

    kq_mong_doi = str(row[5]).strip() if row[5] else ""
    mo_ta       = str(row[2]).lower() if row[2] else ""

    if method == "GET":
        expected = "FAIL"
    else:
        expected = infer_expected(kq_mong_doi)

    data[tc_id] = {
        "method": method, "fullname": fullname, "email": email,
        "password": password, "confirm": confirm, "phone": phone,
        "dob": dob, "address": address,
        "kq_mong_doi": kq_mong_doi, "expected": expected,
    }

    # DK_TC03: email đã tồn tại → cần seed vào DB
    if "đã tồn tại" in mo_ta and email:
        seeds[email] = {"password": password, "role": "user", "is_active": 1, "is_verified": 1}

    # DK_TC01 chạy lần 2 → seed email để test trùng lặp
    # Không seed ở đây vì mỗi test dùng DB in-memory mới → không thể test trùng lặp giữa các lần chạy
    # Để test trùng lặp, dùng DK_TC03 (email đã tồn tại được seed sẵn)

output = {"testcases": data, "seeds": seeds}

with open(JSON_PATH, "w", encoding="utf-8") as f:
    json.dump(output, f, ensure_ascii=False, indent=2)

print(f"Đã xuất {len(data)} test case, {len(seeds)} seed → {JSON_PATH}")
for tc, d in data.items():
    print(f"  {tc}: expected={d['expected']}  email={d['email']}  ({d['kq_mong_doi'][:40]})")
