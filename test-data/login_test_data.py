"""
Script tạo file Excel test data cho Login
Chạy: python test-data/login_test_data.py
"""
import openpyxl
from openpyxl.styles import PatternFill, Font, Alignment, Border, Side
from openpyxl.utils import get_column_letter

wb = openpyxl.Workbook()
ws = wb.active
ws.title = "Login_Test_Cases"

# ---- Màu sắc ----
header_fill   = PatternFill("solid", fgColor="2F5496")
pass_fill     = PatternFill("solid", fgColor="C6EFCE")
fail_fill     = PatternFill("solid", fgColor="FFC7CE")
pending_fill  = PatternFill("solid", fgColor="FFEB9C")
alt_fill      = PatternFill("solid", fgColor="EEF2FF")

thin = Side(style="thin", color="AAAAAA")
border = Border(left=thin, right=thin, top=thin, bottom=thin)

# ---- Header ----
headers = [
    "STT", "Test Case ID", "Mô tả", "Email", "Password",
    "Kết quả mong đợi", "URL Redirect mong đợi",
    "Kết quả thực tế", "URL Redirect thực tế",
    "Trạng thái", "Ghi chú"
]
ws.append(headers)

for col_idx, _ in enumerate(headers, 1):
    cell = ws.cell(row=1, column=col_idx)
    cell.fill = header_fill
    cell.font = Font(bold=True, color="FFFFFF", size=11)
    cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    cell.border = border

# ---- Test Cases ----
# Format: STT, ID, Mô tả, Email, Password, KQ mong đợi, URL mong đợi, KQ thực tế, URL thực tế, Trạng thái, Ghi chú
test_cases = [
    # --- VALID ---
    (1,  "TC_LOGIN_001", "Đăng nhập thành công - user thường",
     "user@gmail.com",       "User@123",
     "Đăng nhập thành công, chuyển về trang home",
     "/product/home",
     "", "", "PENDING", "Tài khoản user hợp lệ, đã xác thực"),

    (2,  "TC_LOGIN_002", "Đăng nhập thành công - admin",
     "admin@gmail.com",      "Admin@123",
     "Đăng nhập thành công, chuyển về trang dashboard",
     "/admin/dashboard",
     "", "", "PENDING", "Tài khoản admin hợp lệ"),

    # --- INVALID EMAIL ---
    (3,  "TC_LOGIN_003", "Email không tồn tại trong hệ thống",
     "notexist@gmail.com",   "Password@123",
     "Hiển thị lỗi: Không tìm thấy tài khoản!",
     "/account/login",
     "", "", "PENDING", ""),

    (4,  "TC_LOGIN_004", "Email sai định dạng (thiếu @)",
     "invalidemail.com",     "Password@123",
     "Form không submit, browser báo lỗi định dạng email",
     "/account/login",
     "", "", "PENDING", "HTML5 validation"),

    (5,  "TC_LOGIN_005", "Email để trống",
     "",                     "Password@123",
     "Form không submit, báo required",
     "/account/login",
     "", "", "PENDING", "HTML5 required validation"),

    (6,  "TC_LOGIN_006", "Email có khoảng trắng đầu/cuối",
     "  user@gmail.com  ",   "User@123",
     "Đăng nhập thành công (server trim whitespace)",
     "/product/home",
     "", "", "PENDING", "Server dùng trim()"),

    # --- INVALID PASSWORD ---
    (7,  "TC_LOGIN_007", "Mật khẩu sai",
     "user@gmail.com",       "WrongPass@999",
     "Hiển thị lỗi: Mật khẩu không đúng!",
     "/account/login",
     "", "", "PENDING", ""),

    (8,  "TC_LOGIN_008", "Mật khẩu để trống",
     "user@gmail.com",       "",
     "Form không submit, báo required",
     "/account/login",
     "", "", "PENDING", "HTML5 required validation"),

    (9,  "TC_LOGIN_009", "Mật khẩu đúng nhưng email sai chữ hoa/thường",
     "USER@GMAIL.COM",       "User@123",
     "Đăng nhập thành công hoặc lỗi (tùy DB collation)",
     "/product/home hoặc /account/login",
     "", "", "PENDING", "Kiểm tra case-sensitivity"),

    # --- ACCOUNT STATUS ---
    (10, "TC_LOGIN_010", "Tài khoản bị vô hiệu hóa (is_active=0)",
     "disabled@gmail.com",   "Disabled@123",
     "Hiển thị lỗi: Tài khoản của bạn đã bị vô hiệu hóa!",
     "/account/login",
     "", "", "PENDING", "is_active = 0"),

    (11, "TC_LOGIN_011", "Tài khoản chưa xác thực email (is_verified=0)",
     "unverified@gmail.com", "Unverified@123",
     "Hiển thị lỗi: Tài khoản chưa được kích hoạt...",
     "/account/login",
     "", "", "PENDING", "is_verified = 0"),

    # --- SECURITY ---
    (12, "TC_LOGIN_012", "SQL Injection trong email",
     "' OR '1'='1",          "anything",
     "Không đăng nhập được, hiển thị lỗi",
     "/account/login",
     "", "", "PENDING", "Security test"),

    (13, "TC_LOGIN_013", "XSS trong email field",
     "<script>alert(1)</script>@test.com", "Password@123",
     "Không đăng nhập, không thực thi script",
     "/account/login",
     "", "", "PENDING", "Security test"),

    (14, "TC_LOGIN_014", "Cả hai trường đều để trống",
     "",                     "",
     "Form không submit, báo required",
     "/account/login",
     "", "", "PENDING", ""),

    # --- UX ---
    (15, "TC_LOGIN_015", "Nhấn Enter để submit form",
     "user@gmail.com",       "User@123",
     "Đăng nhập thành công",
     "/product/home",
     "", "", "PENDING", "Keyboard navigation"),

    (16, "TC_LOGIN_016", "Kiểm tra link Quên mật khẩu",
     "",                     "",
     "Chuyển đến trang /account/forgotPassword",
     "/account/forgotPassword",
     "", "", "PENDING", "Navigation test"),

    (17, "TC_LOGIN_017", "Kiểm tra link Đăng ký ngay",
     "",                     "",
     "Chuyển đến trang /account/register",
     "/account/register",
     "", "", "PENDING", "Navigation test"),

    (18, "TC_LOGIN_018", "Đăng nhập rồi truy cập lại trang login",
     "user@gmail.com",       "User@123",
     "Redirect về home (đã đăng nhập)",
     "/product/home",
     "", "", "PENDING", "Session check"),

    (19, "TC_LOGIN_019", "Password có ký tự đặc biệt",
     "user@gmail.com",       "P@$$w0rd!#%",
     "Đăng nhập thành công nếu đúng mật khẩu",
     "/product/home",
     "", "", "PENDING", "Special characters"),

    (20, "TC_LOGIN_020", "Email chữ hoa toàn bộ",
     "ADMIN@GMAIL.COM",      "Admin@123",
     "Đăng nhập thành công hoặc lỗi (tùy DB)",
     "/admin/dashboard hoặc /account/login",
     "", "", "PENDING", "Case sensitivity"),
]

for i, row in enumerate(test_cases):
    ws.append(list(row))
    row_idx = i + 2
    fill = alt_fill if i % 2 == 0 else PatternFill("solid", fgColor="FFFFFF")
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=row_idx, column=col_idx)
        cell.border = border
        cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
        if col_idx == 10:  # Cột Trạng thái
            cell.fill = pending_fill
            cell.alignment = Alignment(horizontal="center", vertical="center")
        else:
            cell.fill = fill

# ---- Column widths ----
col_widths = [5, 16, 42, 28, 20, 45, 35, 45, 35, 12, 30]
for i, w in enumerate(col_widths, 1):
    ws.column_dimensions[get_column_letter(i)].width = w

ws.row_dimensions[1].height = 30
ws.freeze_panes = "A2"

# ---- Sheet hướng dẫn ----
ws2 = wb.create_sheet("Hướng dẫn")
guide = [
    ["Hướng dẫn sử dụng file Test Data"],
    [""],
    ["1. Cột 'Kết quả thực tế' và 'URL Redirect thực tế': điền sau khi chạy test"],
    ["2. Cột 'Trạng thái': cập nhật thành PASS / FAIL sau khi test"],
    ["3. Màu sắc:"],
    ["   - Vàng (PENDING): chưa test"],
    ["   - Xanh lá (PASS): test thành công"],
    ["   - Đỏ (FAIL): test thất bại"],
    [""],
    ["Tài khoản test cần tạo sẵn trong DB:"],
    ["Email",                "Password (plain)",  "Role",  "is_active", "is_verified"],
    ["user@gmail.com",       "User@123",           "user",  "1",         "1"],
    ["admin@gmail.com",      "Admin@123",          "admin", "1",         "1"],
    ["disabled@gmail.com",   "Disabled@123",       "user",  "0",         "1"],
    ["unverified@gmail.com", "Unverified@123",     "user",  "1",         "0"],
]
for row in guide:
    ws2.append(row)
ws2.column_dimensions["A"].width = 35
ws2.column_dimensions["B"].width = 20
ws2.column_dimensions["C"].width = 10
ws2.column_dimensions["D"].width = 12
ws2.column_dimensions["E"].width = 12

import os
out_path = os.path.join(os.path.dirname(__file__), "login_test_data.xlsx")
wb.save(out_path)
print(f"✅ Đã tạo: {out_path}")
