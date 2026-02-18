@echo off
REM Force Laravel to use production build path instead of dev server
echo ========================================
echo Fixing Vite Asset Path Issue
echo ========================================
echo.

echo Step 1: Removing hot file (CRITICAL!)...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && rm -f public/hot && echo 'Hot file removed'"
if %ERRORLEVEL% EQU 0 (
    echo   [OK] Hot file removed
) else (
    echo   [INFO] Hot file does not exist
)

echo.
echo Step 2: Verifying hot file is gone...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && test -f public/hot && echo 'ERROR: Hot file still exists!' || echo 'OK: No hot file'"

echo.
echo Step 3: Building production assets (if needed)...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && test -f public/build/manifest.json"
if %ERRORLEVEL% NEQ 0 (
    echo   [WARNING] manifest.json missing - building assets...
    docker exec project_kanokpol_apache sh -c "cd /var/www/html && npm run build"
    if %ERRORLEVEL% EQU 0 (
        echo   [OK] Build completed
    ) else (
        echo   [ERROR] Build failed!
        pause
        exit /b 1
    )
) else (
    echo   [OK] manifest.json exists
)

echo.
echo Step 4: Clearing ALL Laravel caches...
docker exec project_kanokpol_apache php artisan view:clear
docker exec project_kanokpol_apache php artisan config:clear
docker exec project_kanokpol_apache php artisan route:clear
docker exec project_kanokpol_apache php artisan cache:clear
echo   [OK] All caches cleared

echo.
echo Step 5: Final verification...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && test -f public/hot && echo 'ERROR: Hot file exists!' || echo 'OK: Production mode confirmed'"
docker exec project_kanokpol_apache sh -c "cd /var/www/html && test -f public/build/manifest.json && echo 'OK: manifest.json exists' || echo 'ERROR: manifest.json missing'"

echo.
echo ========================================
echo IMPORTANT: Next Steps
echo ========================================
echo.
echo 1. Hard refresh your browser:
echo    - Windows/Linux: Ctrl + Shift + R
echo    - Mac: Cmd + Shift + R
echo    - Or: Open DevTools (F12) ^> Right-click Refresh ^> Empty Cache and Hard Reload
echo.
echo 2. Check HTML source (Ctrl+U):
echo    - Should see: /build/assets/app-[hash].js
echo    - Should NOT see: http://192.168.1.222:5173/...
echo.
echo 3. If still using port 5173:
echo    - Clear browser cache completely
echo    - Try incognito/private mode
echo    - Check if other browser tabs are open with old cache
echo.
echo ========================================
pause
