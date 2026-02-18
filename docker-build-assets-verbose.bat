@echo off
REM Build assets with verbose output
echo Building assets...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && npm run build" > build-output.txt 2>&1
type build-output.txt
echo.
echo Build output saved to build-output.txt
pause
