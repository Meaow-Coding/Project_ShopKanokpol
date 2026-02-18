@echo off
REM Force Laravel to use production build instead of dev server
echo ========================================
echo Forcing Production Build Mode
echo ========================================
echo.

echo Step 1: Removing hot file (forces production mode)...
docker exec project_kanokpol_apache rm -f /var/www/html/public/hot
if %ERRORLEVEL% EQU 0 (
    echo   [OK] Hot file removed
) else (
    echo   [INFO] Hot file does not exist (already in production mode)
)

echo.
echo Step 2: Verifying build directory exists...
docker exec project_kanokpol_apache test -d /var/www/html/public/build
if %ERRORLEVEL% EQU 0 (
    echo   [OK] Build directory exists
) else (
    echo   [WARNING] Build directory does not exist - will create it
    docker exec project_kanokpol_apache mkdir -p /var/www/html/public/build
)

echo.
echo Step 3: Checking manifest.json...
docker exec project_kanokpol_apache test -f /var/www/html/public/build/manifest.json
if %ERRORLEVEL% EQU 0 (
    echo   [OK] manifest.json exists
    echo.
    echo   Manifest preview:
    docker exec project_kanokpol_apache sh -c "head -5 /var/www/html/public/build/manifest.json"
) else (
    echo   [ERROR] manifest.json missing!
    echo   Building assets now...
    docker exec project_kanokpol_apache sh -c "cd /var/www/html && npm run build"
    if %ERRORLEVEL% EQU 0 (
        echo   [OK] Build completed
    ) else (
        echo   [ERROR] Build failed!
        pause
        exit /b 1
    )
)

echo.
echo Step 4: Listing build assets...
docker exec project_kanokpol_apache sh -c "ls -lh /var/www/html/public/build/assets/ 2>&1 | head -10"
if %ERRORLEVEL% NEQ 0 (
    echo   [INFO] Using alternative listing method...
    docker exec project_kanokpol_apache sh -c "ls -lh /var/www/html/public/build/assets/ 2>&1"
)

echo.
echo Step 5: Clearing Laravel cache...
docker exec project_kanokpol_apache php artisan optimize:clear
echo   [OK] Cache cleared

echo.
echo Step 6: Verifying production mode...
docker exec project_kanokpol_apache test -f /var/www/html/public/hot
if %ERRORLEVEL% EQU 0 (
    echo   [WARNING] Hot file still exists - removing again...
    docker exec project_kanokpol_apache rm -f /var/www/html/public/hot
) else (
    echo   [OK] Production mode confirmed (no hot file)
)

echo.
echo ========================================
echo Done! Laravel should now use production build.
echo.
echo Please:
echo 1. Hard refresh your browser (Ctrl+Shift+R or Cmd+Shift+R)
echo 2. Clear browser cache if needed
echo 3. Test on mobile device
echo ========================================
pause
