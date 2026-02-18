@echo off
REM Generic script to run Laravel Artisan commands via Docker
REM Usage: docker-artisan.bat [command] [options]
REM Example: docker-artisan.bat migrate
REM Example: docker-artisan.bat user:create-admin

if "%~1"=="" (
    echo Usage: docker-artisan.bat [command] [options]
    echo Example: docker-artisan.bat migrate
    echo Example: docker-artisan.bat user:create-admin
    exit /b 1
)

docker exec project_kanokpol_apache php artisan %*
