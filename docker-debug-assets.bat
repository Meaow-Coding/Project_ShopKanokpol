@echo off
REM Debug script for assets
echo === Debugging Assets ===
echo.

echo 1. Checking if node_modules exists...
docker exec project_kanokpol_apache test -d /var/www/html/node_modules && echo   [OK] node_modules exists || echo   [ERROR] node_modules missing

echo.
echo 2. Checking package.json...
docker exec project_kanokpol_apache test -f /var/www/html/package.json && echo   [OK] package.json exists || echo   [ERROR] package.json missing

echo.
echo 3. Building assets (this may take a while)...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && npm run build 2>&1"

echo.
echo 4. Checking build results...
docker exec project_kanokpol_apache test -f /var/www/html/public/build/manifest.json && (
    echo   [OK] manifest.json exists
    echo.
    echo   Manifest preview:
    docker exec project_kanokpol_apache head -20 /var/www/html/public/build/manifest.json
) || echo   [ERROR] manifest.json missing

echo.
echo 5. Listing assets...
docker exec project_kanokpol_apache ls -lh /var/www/html/public/build/assets/ 2>&1 | head -10

echo.
echo === Done ===
pause
