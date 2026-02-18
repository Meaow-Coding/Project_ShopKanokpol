@echo off
REM Script to create admin user via Docker
REM Usage: docker-create-admin.bat

echo === Creating Admin User via Docker ===
echo.

docker exec project_kanokpol_apache php artisan user:create-admin

if %ERRORLEVEL% EQU 0 (
    echo.
    echo === Success! ===
    echo Admin user created/updated:
    echo   Username: admin
    echo   Password: 1234
) else (
    echo.
    echo === Error occurred ===
    echo Please check if Docker containers are running:
    echo   docker-compose ps
    echo.
    echo To start containers:
    echo   docker-compose up -d
)

pause
