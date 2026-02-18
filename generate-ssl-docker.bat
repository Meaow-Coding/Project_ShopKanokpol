@echo off
REM Script สำหรับสร้าง Self-Signed SSL Certificate โดยใช้ Docker

echo ========================================
echo Generating SSL Certificate for HTTPS
echo Using Docker (no OpenSSL required)
echo ========================================
echo.

echo Step 1: Creating ssl directory...
if not exist "nginx\ssl" mkdir nginx\ssl

echo Step 2: Generating private key using Docker...
docker run --rm -v "%CD%\nginx\ssl:/ssl" alpine/openssl genrsa -out /ssl/key.pem 2048
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to generate private key!
    echo.
    echo Make sure Docker is running.
    pause
    exit /b 1
)

echo Step 3: Generating certificate signing request...
docker run --rm -v "%CD%\nginx\ssl:/ssl" alpine/openssl req -new -key /ssl/key.pem -out /ssl/cert.csr -subj "/C=TH/ST=Bangkok/L=Bangkok/O=Development/CN=localhost"
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to generate CSR!
    pause
    exit /b 1
)

echo Step 4: Generating self-signed certificate (valid for 365 days)...
docker run --rm -v "%CD%\nginx\ssl:/ssl" alpine/openssl x509 -req -days 365 -in /ssl/cert.csr -signkey /ssl/key.pem -out /ssl/cert.pem
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to generate certificate!
    pause
    exit /b 1
)

echo Step 5: Cleaning up...
del nginx\ssl\cert.csr

echo.
echo ========================================
echo SSL Certificate Generated Successfully!
echo ========================================
echo.
echo Files created:
echo   - nginx\ssl\cert.pem (Certificate)
echo   - nginx\ssl\key.pem (Private Key)
echo.
echo Next steps:
echo   1. Run: docker-compose up -d
echo   2. Access: https://localhost
echo   3. Accept the security warning (self-signed certificate)
echo.
pause

