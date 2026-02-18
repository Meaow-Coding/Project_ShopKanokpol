@echo off
REM Check what HTML Laravel is generating
echo ========================================
echo Checking HTML Output
echo ========================================
echo.

echo Fetching HTML and checking for Vite assets...
docker exec project_kanokpol_apache sh -c "cd /var/www/html && curl -s http://localhost/ | grep -E '(vite|build|assets|5173)' | head -10"

echo.
echo ========================================
echo Analysis:
echo ========================================
echo.
echo If you see "5173" in the output:
echo   - Laravel is still using dev server mode
echo   - Need to remove public/hot file
echo   - Need to clear cache
echo.
echo If you see "/build/assets/":
echo   - Laravel is using production build (CORRECT)
echo   - But browser might be caching old HTML
echo   - Need to hard refresh browser
echo.
pause
