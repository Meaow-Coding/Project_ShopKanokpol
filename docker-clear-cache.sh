#!/bin/bash
# Script to clear all Laravel cache via Docker
# Usage: ./docker-clear-cache.sh

echo "=== Clearing Laravel Cache ==="
echo ""

docker exec project_kanokpol_apache php artisan optimize:clear

if [ $? -eq 0 ]; then
    echo ""
    echo "=== Cache cleared successfully! ==="
else
    echo ""
    echo "=== Error occurred ==="
    echo "Please check if Docker containers are running:"
    echo "  docker-compose ps"
fi
