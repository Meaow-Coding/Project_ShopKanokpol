@echo off
REM Laravel Optimization Script
REM ใช้สำหรับ optimize Laravel หลังการแก้ไข config, routes, views
REM Usage: docker-optimize.bat

echo ========================================
echo Laravel Optimization
echo ========================================
echo.
echo กำลัง optimize Laravel สำหรับเพิ่มความเร็ว...
echo.

echo Step 1: Optimize Laravel (config, route, view cache)...
docker-compose exec web php artisan optimize
if %ERRORLEVEL% NEQ 0 (
    echo   [ERROR] Laravel optimization failed!
    pause
    exit /b 1
)
echo   [OK] Laravel optimization completed

echo.
echo Step 2: Optimize Composer autoload...
docker-compose exec web php composer.phar dump-autoload --optimize --classmap-authoritative
if %ERRORLEVEL% NEQ 0 (
    echo   [ERROR] Composer autoload optimization failed!
    pause
    exit /b 1
)
echo   [OK] Composer autoload optimization completed

echo.
echo ========================================
echo IMPORTANT: เมื่อไหร่ที่ควรรัน optimize นี้
echo ========================================
echo.
echo - หลังจากแก้ไข config files (config/*.php)
echo - หลังจากแก้ไข routes (routes/*.php)
echo - หลังจากแก้ไข views (resources/views/*.blade.php)
echo - หลังจาก install/update Composer packages
echo - ก่อน deploy ไป production
echo.
echo ========================================
echo Optimization completed successfully!
echo ========================================
echo.
pause
