"""
Đọc TC_w_login.xlsx → xuất w_login_data.json cho PHPUnit whitebox test đọc.
Format dữ liệu vào: "POST","email","password" hoặc "GET","email","password"

Chạy: python test-data/excel_to_json_whitebox.py
"""
import json, re
import openpyxl

EXCEL_PATH = r"C:\laragon\www\KiemThu\test-data\TC_w_login.xlsx"
JSON_PATH  = r"C:\laragon\www\KiemThu\test-data\w_login_data.json"

PASS_KW = ["thành công", "success"]
FAIL_KW = ["lỗi", "không", "thất bại", "trống", "fail", "chưa", "vô hiệu", "sai"]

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
seeds = {}

for row in ws.iter_rows(min_row=2, values_only=True):
    tc_id = row[0]
    if not tc_id:
        continue

    raw    = str(row[4]).strip() if row[4] else ""
    parts  = re.findall(r'"([^"]*)"', raw)
    method = parts[0].upper() if parts else "POST"
    email    = parts[1].strip() if len(parts) > 1 else ""
    password = parts[2].strip() if len(parts) > 2 else ""

    kq_mong_doi = str(row[5]).strip() if row[5] else ""
    mo_ta       = str(row[2]).lower() if row[2] else ""

    # TC GET → controller không xử lý → expected FAIL
    if method == "GET":
        expected = "FAIL"
    else:
        expected = infer_expected(kq_mong_doi)

    data[tc_id] = {
        "method":      method,
        "email":       email,
        "password":    password,
        "kq_mong_doi": kq_mong_doi,
        "expected":    expected,
    }

    # Seed tài khoản vào DB test theo từng trường hợp
    if email:
        if "vô hiệu" in mo_ta or "is_active=0" in mo_ta:
            seeds[email] = {"password": password, "role": "user", "is_active": 0, "is_verified": 1}
        elif "chưa xác thực" in mo_ta or "is_verified=0" in mo_ta:
            seeds[email] = {"password": password, "role": "user", "is_active": 1, "is_verified": 0}
        elif "mật khẩu không đúng" in mo_ta:
            seeds[email] = {"password": "correct_password_xyz", "role": "user", "is_active": 1, "is_verified": 1}
        elif expected == "PASS":
            role = "admin" if "admin" in kq_mong_doi.lower() else "user"
            seeds[email] = {"password": password, "role": role, "is_active": 1, "is_verified": 1}

output = {"testcases": data, "seeds": seeds}

with open(JSON_PATH, "w", encoding="utf-8") as f:
    json.dump(output, f, ensure_ascii=False, indent=2)

print(f"Đã xuất {len(data)} test case, {len(seeds)} seed account → {JSON_PATH}")
for tc, d in data.items():
    print(f"  {tc}: method={d['method']} expected={d['expected']}  email={d['email']}")
