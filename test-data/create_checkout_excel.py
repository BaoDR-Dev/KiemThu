import openpyxl

wb = openpyxl.Workbook()
ws = wb.active
ws.title = "Sheet1"

headers = ["TC ID","Chuc nang","Mo ta","Buoc thuc hien","Du lieu vao","KQ mong doi","KQ thuc te","Trang thai"]
ws.append(headers)

tcs = [
    ["CHK_TC01","Checkout","Don hang hop le COD","Tao don hang voi du lieu hop le",
     '"1","500000","TXN001","cash","123 HCM","0901234567","1","2","250000"',
     "Tao don thanh cong, tra ve order_id","",""],

    ["CHK_TC02","Checkout","Don > 3tr mien phi ship","Tao don hang tong > 3.000.000",
     '"1","3500000","TXN002","cash","123 HCM","0901234567","1","1","3500000"',
     "Tao don thanh cong, phi ship = 0","",""],

    ["CHK_TC03","Checkout","Gio hang trong total=0","Tao don hang voi total=0",
     '"1","0","TXN003","cash","123 HCM","0901234567","1","1","0"',
     "Khong tao duoc don hang","",""],

    ["CHK_TC04","Checkout","Thieu dia chi","Tao don hang khong co dia chi",
     '"1","500000","TXN004","cash","","0901234567","1","1","500000"',
     "Khong tao duoc don hang, thieu dia chi","",""],

    ["CHK_TC05","Checkout","Thieu so dien thoai","Tao don hang khong co SDT",
     '"1","500000","TXN005","cash","123 HCM","","1","1","500000"',
     "Khong tao duoc don hang, thieu SDT","",""],

    ["CHK_TC06","Checkout","Thanh toan MoMo QR","Tao don hang voi momo_qr",
     '"1","200000","TXN006","momo_qr","123 HCM","0901234567","2","1","200000"',
     "Tao don thanh cong, payment=momo_qr","",""],

    ["CHK_TC07","Checkout","Thanh toan VNPay","Tao don hang voi vnpay",
     '"1","200000","TXN007","vnpay","123 HCM","0901234567","2","1","200000"',
     "Tao don thanh cong, payment=vnpay","",""],

    ["CHK_TC08","Checkout","Phuong thuc khong hop le","Tao don hang voi bitcoin",
     '"1","200000","TXN008","bitcoin","123 HCM","0901234567","1","1","200000"',
     "Phuong thuc thanh toan khong hop le","",""],

    ["CHK_TC09","Checkout","Kiem tra order detail","Tao don va kiem tra chi tiet SP",
     '"1","600000","TXN009","cash","456 HN","0912345678","1","3","200000"',
     "Order detail duoc luu dung product_id, quantity, price","",""],

    ["CHK_TC10","Checkout","Don hang trang thai pending","Tao don hang moi",
     '"1","300000","TXN010","momo_atm","789 DN","0987654321","2","2","150000"',
     "Tao don thanh cong, status=pending","",""],
]

for tc in tcs:
    ws.append(tc)

wb.save(r"C:\laragon\www\KiemThu\test-data\TC_w_checkout.xlsx")
print("Da tao TC_w_checkout.xlsx voi 10 TC")
print("TC FAIL: CHK_TC03, CHK_TC04, CHK_TC05, CHK_TC08")
