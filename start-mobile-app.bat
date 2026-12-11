@echo off
chcp 65001 >nul
echo ===================================================
echo   RelicGym Trainer — by relicsoftware.com
echo ===================================================
echo.
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do set IP=%%a
set IP=%IP: =%
echo পিসি ব্রাউজারে খুলুন:  http://localhost:8080/index.html
if not "%IP%"=="" echo মোবাইল ব্রাউজারে খুলুন (একই Wi-Fi): http://%IP%:8080/index.html
echo.
echo (বন্ধ করতে Ctrl+C চাপুন বা এই উইন্ডো ক্লোজ করুন)
echo.
python -m http.server 8080 --bind 0.0.0.0
pause
