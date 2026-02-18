#!/bin/bash
# Generic script to run Laravel Artisan commands via Docker
# Usage: ./docker-artisan.sh [command] [options]
# Example: ./docker-artisan.sh migrate
# Example: ./docker-artisan.sh user:create-admin

if [ -z "$1" ]; then
    echo "Usage: ./docker-artisan.sh [command] [options]"
    echo "Example: ./docker-artisan.sh migrate"
    echo "Example: ./docker-artisan.sh user:create-admin"
    exit 1
fi

docker exec project_kanokpol_apache php artisan "$@"
