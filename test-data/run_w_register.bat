@echo off
echo ================================================
echo  WHITEBOX TEST RUNNER - TC_w_register
echo ================================================
echo Dong file TC_w_register.xlsx truoc khi chay!
pause > nul

echo [1/3] Export Excel to JSON...
python "C:\laragon\www\KiemThu\test-data\excel_to_json_w_register.py"

echo [2/3] Run PHPUnit...
php "C:\laragon\www\KiemThu\WEBBANHANG\vendor\phpunit\phpunit\phpunit" ^
    --no-coverage ^
    --configuration "C:\laragon\www\KiemThu\WEBBANHANG\phpunit.xml" ^
    "C:\laragon\www\KiemThu\WEBBANHANG\tests\RegisterTest.php"

echo [3/3] Write results to Excel...
python "C:\laragon\www\KiemThu\test-data\write_results_w_register.py"

echo Done! Mo TC_w_register.xlsx de xem ket qua.
pause
