@echo off
REM Script to clear all Laravel cache via Docker
REM Usage: docker-clear-cache.bat

echo === Clearing Laravel Cache ===
echo.

docker exec project_kanokpol_apache php artisan optimize:clear

if %ERRORLEVEL% EQU 0 (
    echo.
    echo === Cache cleared successfully! ===
) else (
    echo.
    echo === Error occurred ===
    echo Please check if Docker containers are running:
    echo   docker-compose ps
)

pause
