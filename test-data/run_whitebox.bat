@echo off
echo ================================================
echo  WHITEBOX TEST RUNNER - TC_w_login
echo ================================================
echo.
echo Luu y: Dong file TC_w_login.xlsx truoc khi chay!
echo Nhan phim bat ky de tiep tuc...
pause > nul

echo.
echo [1/3] Export Excel to JSON...
python "C:\laragon\www\KiemThu\test-data\excel_to_json_whitebox.py"
if errorlevel 1 ( echo FAILED: excel_to_json_whitebox.py & pause & exit /b 1 )

echo.
echo [2/3] Run PHPUnit...
php "C:\laragon\www\KiemThu\WEBBANHANG\vendor\phpunit\phpunit\phpunit" ^
    --no-coverage ^
    --configuration "C:\laragon\www\KiemThu\WEBBANHANG\phpunit.xml" ^
    "C:\laragon\www\KiemThu\WEBBANHANG\tests\LoginTest.php"

echo.
echo [3/3] Write results to Excel...
python "C:\laragon\www\KiemThu\test-data\write_results_whitebox.py"
if errorlevel 1 ( echo FAILED: Dong file Excel truoc khi chay lai! & pause & exit /b 1 )

echo.
echo Done! Mo TC_w_login.xlsx de xem ket qua.
pause
