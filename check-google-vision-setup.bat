@echo off
echo ========================================
echo ตรวจสอบการตั้งค่า Google Vision API
echo ========================================
echo.

REM ตรวจสอบว่า .env มี GOOGLE_VISION_API_KEY หรือไม่
if exist .env (
    echo [1] ตรวจสอบไฟล์ .env...
    findstr /C:"GOOGLE_VISION_API_KEY" .env >nul 2>&1
    if %errorlevel% equ 0 (
        echo     [OK] พบ GOOGLE_VISION_API_KEY ใน .env
        echo.
        echo     ค่าปัจจุบัน:
        findstr /C:"GOOGLE_VISION_API_KEY" .env
    ) else (
        echo     [ERROR] ไม่พบ GOOGLE_VISION_API_KEY ใน .env
        echo     กรุณาเพิ่ม GOOGLE_VISION_API_KEY=your_api_key_here ในไฟล์ .env
    )
) else (
    echo [ERROR] ไม่พบไฟล์ .env
    echo กรุณาสร้างไฟล์ .env ก่อน
)

echo.
echo ========================================
echo ตรวจสอบ Docker Container
echo ========================================
echo.

REM ตรวจสอบว่า Docker container ทำงานอยู่หรือไม่
docker ps --filter "name=project_kanokpol_apache" --format "{{.Names}}" | findstr /C:"project_kanokpol_apache" >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Docker container ทำงานอยู่
    echo.
    echo [2] ตรวจสอบ GOOGLE_VISION_API_KEY ใน container...
    docker exec project_kanokpol_apache grep GOOGLE_VISION_API_KEY /var/www/html/.env 2>nul
    if %errorlevel% equ 0 (
        echo     [OK] พบ GOOGLE_VISION_API_KEY ใน container
    ) else (
        echo     [ERROR] ไม่พบ GOOGLE_VISION_API_KEY ใน container
        echo     กรุณาเพิ่ม GOOGLE_VISION_API_KEY ในไฟล์ .env และ restart container
    )
) else (
    echo [ERROR] Docker container ไม่ทำงาน
    echo กรุณา start Docker container ก่อน
    echo รัน: docker-compose up -d
)

echo.
echo ========================================
echo ตรวจสอบ Configuration Cache
echo ========================================
echo.

REM ตรวจสอบว่า config cache ถูก clear หรือไม่
if exist "bootstrap\cache\config.php" (
    echo [INFO] พบ config cache
    echo     แนะนำให้ clear cache: docker exec project_kanokpol_apache php artisan config:clear
) else (
    echo [OK] ไม่พบ config cache
)

echo.
echo ========================================
echo สรุป
echo ========================================
echo.
echo ขั้นตอนต่อไป:
echo 1. ไปที่ https://console.cloud.google.com/
echo 2. เปิดใช้งาน Cloud Vision API
echo 3. สร้าง API Key
echo 4. เพิ่ม GOOGLE_VISION_API_KEY=your_api_key_here ในไฟล์ .env
echo 5. รัน: docker exec project_kanokpol_apache php artisan config:clear
echo.
echo ดูเอกสารเพิ่มเติม: GOOGLE_VISION_SETUP.md
echo.

pause

