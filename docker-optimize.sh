#!/bin/bash
# Laravel Optimization Script
# ใช้สำหรับ optimize Laravel หลังการแก้ไข config, routes, views
# Usage: ./docker-optimize.sh

echo "========================================"
echo "Laravel Optimization"
echo "========================================"
echo ""
echo "กำลัง optimize Laravel สำหรับเพิ่มความเร็ว..."
echo ""

echo "Step 1: Optimize Laravel (config, route, view cache)..."
docker-compose exec web php artisan optimize
if [ $? -ne 0 ]; then
    echo "  [ERROR] Laravel optimization failed!"
    exit 1
fi
echo "  [OK] Laravel optimization completed"

echo ""
echo "Step 2: Optimize Composer autoload..."
docker-compose exec web php composer.phar dump-autoload --optimize --classmap-authoritative
if [ $? -ne 0 ]; then
    echo "  [ERROR] Composer autoload optimization failed!"
    exit 1
fi
echo "  [OK] Composer autoload optimization completed"

echo ""
echo "========================================"
echo "IMPORTANT: เมื่อไหร่ที่ควรรัน optimize นี้"
echo "========================================"
echo ""
echo "- หลังจากแก้ไข config files (config/*.php)"
echo "- หลังจากแก้ไข routes (routes/*.php)"
echo "- หลังจากแก้ไข views (resources/views/*.blade.php)"
echo "- หลังจาก install/update Composer packages"
echo "- ก่อน deploy ไป production"
echo ""
echo "========================================"
echo "Optimization completed successfully!"
echo "========================================"
echo ""
