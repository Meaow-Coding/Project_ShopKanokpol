@echo off
REM Install PhpSpreadsheet package via Docker
docker exec project_kanokpol_apache bash -c "cd /var/www/html && composer require phpoffice/phpspreadsheet --no-interaction"
