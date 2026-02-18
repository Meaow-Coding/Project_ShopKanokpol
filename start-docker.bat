@echo off
REM Script สำหรับเริ่ม Docker Services

echo ========================================
echo Starting Docker Services
echo ========================================
echo.

REM ตรวจสอบว่า Docker ทำงานหรือไม่
docker info >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Docker is not running!
    echo.
    echo Please start Docker Desktop first.
    echo.
    pause
    exit /b 1
)

echo Step 1: Starting Docker services...
docker-compose up -d

if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to start services!
    pause
    exit /b 1
)

echo.
echo Step 2: Waiting for services to be ready...
timeout /t 3 /nobreak >nul

echo.
echo ========================================
echo Docker Services Started Successfully!
echo ========================================
echo.
echo Services Status:
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
echo.
echo URLs:
echo   - HTTPS: https://localhost
echo   - HTTP:  http://localhost (redirects to HTTPS)
echo   - phpMyAdmin: http://localhost:8080
echo.
pause

