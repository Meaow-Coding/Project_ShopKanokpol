@echo off
REM Stop Vite dev server and force production build
echo ========================================
echo Stopping Vite Dev Server and Fixing Path
echo ========================================
echo.

echo Step 1: Checking for running Vite processes...
docker exec project_kanokpol_apache sh -c "ps aux | grep -E '(vite|npm.*dev)' | grep -v grep || echo 'No Vite processes found'"

echo.
echo Step 2: Removing hot file (CRITICAL!)...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && rm -f public/hot && echo 'Hot file removed'"

echo.
echo Step 3: Verifying hot file is gone...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && test -f public/hot && echo 'ERROR: Hot file still exists!' || echo 'OK: No hot file'"

echo.
echo Step 4: Waiting 2 seconds to check if hot file is recreated...
timeout /t 2 /nobreak >nul
docker exec project_kanokpol_apache sh -c "cd /var/www/html && test -f public/hot && echo 'WARNING: Hot file was recreated! Vite dev server might be running.' || echo 'OK: Hot file stays removed'"

echo.
echo Step 5: Building production assets...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && npm run build"
if %ERRORLEVEL% NEQ 0 (
    echo   [ERROR] Build failed!
    pause
    exit /b 1
)
echo   [OK] Build completed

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
docker exec project_kanokpol_apache sh -c "cd /var/www/html && test -f public/build/manifest.json && echo 'OK: manifest.json exists' || echo 'ERROR: manifest.json missing'"

echo.
echo ========================================
echo IMPORTANT: Next Steps
echo ========================================
echo.
echo 1. If hot file was recreated:
echo    - Vite dev server might be running
echo    - Stop it: docker exec project_kanokpol_apache pkill -f vite
echo    - Or: Close the terminal running 'npm run dev'
echo.
echo 2. Hard refresh your browser:
echo    - Windows/Linux: Ctrl + Shift + R
echo    - Mac: Cmd + Shift + R
echo    - Or: DevTools (F12) ^> Right-click Refresh ^> Empty Cache and Hard Reload
echo.
echo 3. Check HTML source (Ctrl+U):
echo    - Should see: /build/assets/app-[hash].js
echo    - Should NOT see: http://192.168.1.222:5173/...
echo.
echo ========================================
pause
