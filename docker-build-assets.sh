#!/bin/bash
# Script to build production assets via Docker
# Usage: ./docker-build-assets.sh

echo "=== Building Production Assets ==="
echo ""

docker exec project_kanokpol_apache npm run build

if [ $? -eq 0 ]; then
    echo ""
    echo "=== Build successful! ==="
    echo "Assets are now available in public/build/"
else
    echo ""
    echo "=== Build failed ==="
    echo "Please check the error messages above"
fi
