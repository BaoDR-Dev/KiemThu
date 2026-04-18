import openpyxl

wb = openpyxl.load_workbook(r"C:\laragon\www\KiemThu\test-data\TC_w_checkout.xlsx")
ws = wb["Sheet1"]

updates = {
    "BUG_CHK03": {
        "data": '"1","500000","TXN_B03","cash","123 HCM","abc123xyz","1","1","500000"',
        "kq":   "Loi: SDT sai dinh dang, controller phai tu choi",
    },
    "BUG_CHK04": {
        "data": '"2","500000","TXN_B04","cash","123 HCM","0901234567","1","1","500000"',
        "kq":   "Loi: account bi khoa, controller phai tu choi",
    },
    "BUG_CHK05": {
        "data": '"1","500000","TXN_B05","cash","A","0901234567","1","1","500000"',
        "kq":   "Loi: dia chi qua ngan, controller phai tu choi",
    },
}

for row in ws.iter_rows(min_row=2):
    tc = row[0].value
    if tc in updates:
        row[4].value = updates[tc]["data"]
        row[5].value = updates[tc]["kq"]
        print(f"  Cap nhat {tc}")

wb.save(r"C:\laragon\www\KiemThu\test-data\TC_w_checkout.xlsx")
print("Xong!")
