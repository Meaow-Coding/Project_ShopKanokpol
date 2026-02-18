@echo off
REM Script สำหรับสร้าง Self-Signed SSL Certificate บน Windows

echo ========================================
echo Generating SSL Certificate for HTTPS
echo ========================================
echo.

REM ตรวจสอบว่า OpenSSL ติดตั้งหรือยัง
where openssl >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] OpenSSL not found!
    echo.
    echo Please install OpenSSL:
    echo Option 1: Install Git for Windows (includes OpenSSL)
    echo Option 2: Download from https://slproweb.com/products/Win32OpenSSL.html
    echo.
    pause
    exit /b 1
)

echo Step 1: Creating ssl directory...
if not exist "nginx\ssl" mkdir nginx\ssl

echo Step 2: Generating private key...
openssl genrsa -out nginx\ssl\key.pem 2048
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to generate private key!
    pause
    exit /b 1
)

echo Step 3: Generating certificate signing request...
openssl req -new -key nginx\ssl\key.pem -out nginx\ssl\cert.csr -subj "/C=TH/ST=Bangkok/L=Bangkok/O=Development/CN=localhost"
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to generate CSR!
    pause
    exit /b 1
)

echo Step 4: Generating self-signed certificate (valid for 365 days)...
openssl x509 -req -days 365 -in nginx\ssl\cert.csr -signkey nginx\ssl\key.pem -out nginx\ssl\cert.pem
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

