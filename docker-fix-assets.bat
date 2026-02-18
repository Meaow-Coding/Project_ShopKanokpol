@echo off
REM Complete script to fix assets for production
echo ========================================
echo Fixing Assets for Production
echo ========================================
echo.

echo Step 0: Checking Node.js and npm...
docker exec project_kanokpol_apache node --version >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo   [ERROR] Node.js not found! Please rebuild container:
    echo   docker-compose build web
    echo   docker-compose up -d --build web
    pause
    exit /b 1
)
docker exec project_kanokpol_apache node --version
docker exec project_kanokpol_apache npm --version
echo   [OK] Node.js and npm are available

echo.
echo Step 1: Installing dependencies (if needed)...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && npm install"
echo   [OK] Dependencies installed

echo.
echo Step 2: Removing hot file (if exists)...
docker exec project_kanokpol_apache rm -f /var/www/html/public/hot
echo   [OK] Hot file removed

echo.
echo Step 3: Building production assets...
echo   This may take a few minutes...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && npm run build 2>&1"
if %ERRORLEVEL% NEQ 0 (
    echo   [ERROR] Build failed!
    pause
    exit /b 1
)
echo   [OK] Build completed

echo.
echo Step 4: Verifying build...
docker exec project_kanokpol_apache test -f /var/www/html/public/build/manifest.json
if %ERRORLEVEL% EQU 0 (
    echo   [OK] manifest.json exists
    echo.
    echo   Build directory contents:
    docker exec project_kanokpol_apache ls -lh /var/www/html/public/build/assets/ 2>&1 | findstr /V "^total"
) else (
    echo   [ERROR] manifest.json missing - build may have failed
)

echo.
echo Step 5: Clearing Laravel cache...
docker exec project_kanokpol_apache php artisan optimize:clear
echo   [OK] Cache cleared

echo.
echo ========================================
echo Done! Please refresh your browser.
echo ========================================
pause
