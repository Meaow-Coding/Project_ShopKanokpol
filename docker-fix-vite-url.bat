@echo off
REM Fix Vite URL issue - Force production build
echo ========================================
echo Fixing Vite URL Issue
echo ========================================
echo.
echo Problem: HTML still uses http://192.168.1.222:5173/build/assets/...
echo Solution: Remove hot file and use production build
echo.

echo Step 1: Stopping any running Vite dev server...
docker exec project_kanokpol_apache sh -c "pkill -f vite 2>&1 || echo 'No Vite process found'"

echo.
echo Step 2: Removing hot file (CRITICAL!)...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && rm -f public/hot && echo 'Hot file removed'"

echo.
echo Step 3: Verifying hot file is gone...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && test -f public/hot && echo 'ERROR: Hot file still exists!' || echo 'OK: No hot file'"

echo.
echo Step 4: Building production assets...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && npm run build"
if %ERRORLEVEL% NEQ 0 (
    echo   [ERROR] Build failed!
    pause
    exit /b 1
)
echo   [OK] Build completed

echo.
echo Step 5: Verifying build...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && test -f public/build/manifest.json && echo 'OK: manifest.json exists' || echo 'ERROR: manifest.json missing'"

echo.
echo Step 6: Clearing ALL Laravel caches...
docker exec project_kanokpol_apache php artisan view:clear
docker exec project_kanokpol_apache php artisan config:clear
docker exec project_kanokpol_apache php artisan route:clear
docker exec project_kanokpol_apache php artisan cache:clear
echo   [OK] All caches cleared

echo.
echo Step 7: Final verification...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && test -f public/hot && echo 'ERROR: Hot file exists!' || echo 'OK: Production mode confirmed'"

echo.
echo ========================================
echo IMPORTANT: Next Steps
echo ========================================
echo.
echo 1. Hard refresh your browser:
echo    - Windows/Linux: Ctrl + Shift + R
echo    - Mac: Cmd + Shift + R
echo    - Or: DevTools (F12) ^> Right-click Refresh ^> Empty Cache and Hard Reload
echo.
echo 2. Check HTML source (Ctrl+U):
echo    - Should see: /build/assets/app-[hash].js
echo    - Should NOT see: http://192.168.1.222:5173/...
echo.
echo 3. If still using port 5173:
echo    - Clear browser cache completely
echo    - Try incognito/private mode
echo    - Check if Vite dev server is running (stop it if running)
echo.
echo ========================================
pause
