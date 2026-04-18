"""
Đọc TC_login.xlsx → xuất test_data.json cho PHPUnit đọc.

- expected PASS/FAIL được suy ra từ cột "KQ mong đợi" (col[5]):
    + Nếu chứa "thành công" → PASS
    + Nếu chứa "lỗi" / "không" / "thất bại" / "trống" → FAIL
- Không cần điền cột Trạng thái trước khi chạy test.
- Sau khi chạy test, write_results.py sẽ ghi KQ thực tế + Trạng thái vào Excel.

Chạy: python test-data/excel_to_json.py
"""
import json, re
import openpyxl

EXCEL_PATH = r"C:\laragon\www\KiemThu\test-data\TC_login.xlsx"
JSON_PATH  = r"C:\laragon\www\KiemThu\test-data\test_data.json"

PASS_KEYWORDS = ["thành công", "success", "pass"]
FAIL_KEYWORDS = ["lỗi", "không", "thất bại", "trống", "fail", "error", "invalid"]

def infer_expected(kq_mong_doi: str) -> str:
    """Suy ra PASS/FAIL từ text KQ mong đợi."""
    text = kq_mong_doi.lower().strip()
    for kw in PASS_KEYWORDS:
        if kw in text:
            return "PASS"
    for kw in FAIL_KEYWORDS:
        if kw in text:
            return "FAIL"
    return "PASS"  # mặc định nếu không xác định được

wb = openpyxl.load_workbook(EXCEL_PATH)
ws = wb["Sheet1"]

data  = {}
seeds = {}

for row in ws.iter_rows(min_row=2, values_only=True):
    tc_id = row[0]
    if not tc_id:
        continue

    # Đọc email + password từ cột Dữ liệu vào (col[4])
    raw      = str(row[4]).strip() if row[4] else ""
    m        = re.match(r'"([^"]*)","([^"]*)"', raw)
    email    = m.group(1).strip() if m else ""
    password = m.group(2).strip() if m else ""

    # Suy ra expected từ KQ mong đợi (col[5])
    kq_mong_doi = str(row[5]).strip() if row[5] else ""
    expected    = infer_expected(kq_mong_doi)

    data[tc_id] = {
        "email":       email,
        "password":    password,
        "kq_mong_doi": kq_mong_doi,
        "expected":    expected,
    }

    # Tất cả TC có email đều cần seed – nhưng is_active/is_verified tùy theo mô tả
    if email:
        role       = "admin" if "admin" in kq_mong_doi.lower() else "user"
        mo_ta      = str(row[2]).lower() if row[2] else ""
        is_active  = 0 if any(k in mo_ta for k in ["vô hiệu", "disabled", "khóa", "bị khóa"]) else 1
        is_verified = 0 if any(k in mo_ta for k in ["chưa xác thực", "chưa kích hoạt", "unverified"]) else 1
        seeds[email] = {
            "password":    password,
            "role":        role,
            "is_active":   is_active,
            "is_verified": is_verified,
        }

output = {"testcases": data, "seeds": seeds}

with open(JSON_PATH, "w", encoding="utf-8") as f:
    json.dump(output, f, ensure_ascii=False, indent=2)

print(f"Đã xuất {len(data)} test case, {len(seeds)} seed account → {JSON_PATH}")
for tc, d in data.items():
    print(f"  {tc}: expected={d['expected']}  ({d['kq_mong_doi'][:50]})")
