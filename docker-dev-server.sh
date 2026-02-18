#!/bin/bash
# Script to start Vite dev server via Docker
# Usage: ./docker-dev-server.sh

echo "=== Starting Vite Dev Server ==="
echo ""
echo "Note: This will run in the foreground. Press Ctrl+C to stop."
echo ""

docker exec -it project_kanokpol_apache npm run dev
