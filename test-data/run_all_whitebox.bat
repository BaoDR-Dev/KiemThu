@echo off
echo ================================================
echo  WHITEBOX TEST RUNNER - ALL
echo ================================================
echo Dong tat ca file Excel truoc khi chay!
pause > nul

echo.
echo === LOGIN ===
python "C:\laragon\www\KiemThu\test-data\excel_to_json_whitebox.py"
php "C:\laragon\www\KiemThu\WEBBANHANG\vendor\phpunit\phpunit\phpunit" --no-coverage --configuration "C:\laragon\www\KiemThu\WEBBANHANG\phpunit.xml" "C:\laragon\www\KiemThu\WEBBANHANG\tests\LoginTest.php"
python "C:\laragon\www\KiemThu\test-data\write_results_whitebox.py"

echo.
echo === REGISTER ===
python "C:\laragon\www\KiemThu\test-data\excel_to_json_w_register.py"
php "C:\laragon\www\KiemThu\WEBBANHANG\vendor\phpunit\phpunit\phpunit" --no-coverage --configuration "C:\laragon\www\KiemThu\WEBBANHANG\phpunit.xml" "C:\laragon\www\KiemThu\WEBBANHANG\tests\RegisterTest.php"
python "C:\laragon\www\KiemThu\test-data\write_results_w_register.py"

echo.
echo Done! Mo file Excel de xem ket qua.
pause
