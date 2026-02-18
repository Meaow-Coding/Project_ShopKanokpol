@echo off
REM Script to check and build assets if needed
REM Usage: docker-check-build.bat

echo === Checking Build Assets ===
echo.

echo Checking if build directory exists...
docker exec project_kanokpol_apache test -d /var/www/html/public/build
if %ERRORLEVEL% EQU 0 (
    echo Build directory exists
) else (
    echo Build directory does not exist - will create it
)

echo.
echo Checking if manifest.json exists...
docker exec project_kanokpol_apache test -f /var/www/html/public/build/manifest.json
if %ERRORLEVEL% EQU 0 (
    echo Manifest.json exists
) else (
    echo Manifest.json does not exist - will build assets
    echo.
    echo === Building Assets ===
    docker exec project_kanokpol_apache npm run build
)

echo.
echo Listing build directory...
docker exec project_kanokpol_apache ls -la /var/www/html/public/build/

pause
