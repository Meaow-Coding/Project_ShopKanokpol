@echo off
echo ========================================
echo Setup Google Vision API
echo ========================================
echo.

REM ตรวจสอบว่า .env มีอยู่หรือไม่
if not exist .env (
    echo [ERROR] ไม่พบไฟล์ .env
    echo กรุณาสร้างไฟล์ .env ก่อน
    pause
    exit /b 1
)

REM ตรวจสอบว่า GOOGLE_VISION_API_KEY มีอยู่แล้วหรือไม่
findstr /C:"GOOGLE_VISION_API_KEY" .env >nul 2>&1
if %errorlevel% equ 0 (
    echo [INFO] พบ GOOGLE_VISION_API_KEY ใน .env แล้ว
    echo.
    echo ค่าปัจจุบัน:
    findstr /C:"GOOGLE_VISION_API_KEY" .env
    echo.
    set /p update="ต้องการอัพเดท API Key หรือไม่? (y/n): "
    if /i "%update%" neq "y" (
        echo ยกเลิกการอัพเดท
        goto :test
    )
    echo.
)

REM ขอ API Key จากผู้ใช้
echo กรุณาใส่ Google Vision API Key:
echo (API Key ควรเริ่มต้นด้วย AIza...)
set /p api_key="API Key: "

if "%api_key%"=="" (
    echo [ERROR] ไม่ได้ใส่ API Key
    pause
    exit /b 1
)

REM ตรวจสอบ format
echo %api_key% | findstr /R "^AIza" >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo [WARNING] API Key ไม่ได้เริ่มต้นด้วย 'AIza...'
    echo แต่จะดำเนินการต่อ...
    echo.
)

REM เพิ่มหรืออัพเดท GOOGLE_VISION_API_KEY ใน .env
findstr /C:"GOOGLE_VISION_API_KEY" .env >nul 2>&1
if %errorlevel% equ 0 (
    REM อัพเดทค่าเดิม
    echo [INFO] กำลังอัพเดท GOOGLE_VISION_API_KEY...
    powershell -Command "(Get-Content .env) -replace 'GOOGLE_VISION_API_KEY=.*', 'GOOGLE_VISION_API_KEY=%api_key%' | Set-Content .env"
) else (
    REM เพิ่มใหม่
    echo [INFO] กำลังเพิ่ม GOOGLE_VISION_API_KEY...
    echo. >> .env
    echo # Google Vision API Key >> .env
    echo GOOGLE_VISION_API_KEY=%api_key% >> .env
)

echo [OK] อัพเดท .env สำเร็จ
echo.

:test
REM ตรวจสอบ Docker container
docker ps --filter "name=project_kanokpol_apache" --format "{{.Names}}" | findstr /C:"project_kanokpol_apache" >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARNING] Docker container ไม่ทำงาน
    echo กรุณา start Docker container ก่อน: docker-compose up -d
    echo.
    goto :clear_cache
)

echo [INFO] กำลัง clear config cache...
docker exec project_kanokpol_apache php artisan config:clear 2>nul
if %errorlevel% equ 0 (
    echo [OK] Clear cache สำเร็จ
) else (
    echo [WARNING] ไม่สามารถ clear cache ได้ (อาจเป็นเพราะ container ไม่ทำงาน)
)

:clear_cache
echo.
echo ========================================
echo สรุป
echo ========================================
echo.
echo ✅ การตั้งค่า Google Vision API เสร็จสมบูรณ์!
echo.
echo ขั้นตอนต่อไป:
echo 1. ตรวจสอบการตั้งค่า: .\check-google-vision-setup.bat
echo 2. ทดสอบ API: docker exec project_kanokpol_apache php /var/www/html/test-google-vision.php
echo 3. ดูเอกสารเพิ่มเติม: GOOGLE_VISION_SETUP.md
echo.
echo หมายเหตุ:
echo - ถ้า Docker container ไม่ทำงาน ให้ start ก่อน: docker-compose up -d
echo - ถ้ายังมีปัญหา ให้ดูเอกสาร: GOOGLE_VISION_SETUP.md
echo.

pause

