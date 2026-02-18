@echo off
REM Script to start Vite dev server via Docker
REM Usage: docker-dev-server.bat

echo === Starting Vite Dev Server ===
echo.
echo Note: This will run in the foreground. Press Ctrl+C to stop.
echo.

docker exec -it project_kanokpol_apache npm run dev
