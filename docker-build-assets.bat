@echo off
REM Script to build production assets via Docker
REM Usage: docker-build-assets.bat

echo === Building Production Assets ===
echo.

docker exec project_kanokpol_apache npm run build

if %ERRORLEVEL% EQU 0 (
    echo.
    echo === Build successful! ===
    echo Assets are now available in public/build/
) else (
    echo.
    echo === Build failed ===
    echo Please check the error messages above
)

pause
