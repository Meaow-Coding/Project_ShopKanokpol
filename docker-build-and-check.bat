@echo off
REM Script to build assets and verify
REM Usage: docker-build-and-check.bat

echo ========================================
echo Building Production Assets
echo ========================================
echo.

docker exec project_kanokpol_apache sh -c "cd /var/www/html && npm run build"

echo.
echo ========================================
echo Checking Build Results
echo ========================================
echo.

echo Checking manifest.json...
docker exec project_kanokpol_apache test -f /var/www/html/public/build/manifest.json
if %ERRORLEVEL% EQU 0 (
    echo [OK] manifest.json exists
    echo.
    echo Manifest content:
    docker exec project_kanokpol_apache cat /var/www/html/public/build/manifest.json
) else (
    echo [ERROR] manifest.json does not exist!
)

echo.
echo Listing build directory:
docker exec project_kanokpol_apache ls -la /var/www/html/public/build/

echo.
echo ========================================
echo Done!
echo ========================================
pause
