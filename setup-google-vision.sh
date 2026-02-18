#!/bin/bash

echo "========================================"
echo "Setup Google Vision API"
echo "========================================"
echo ""

# ตรวจสอบว่า .env มีอยู่หรือไม่
if [ ! -f .env ]; then
    echo "[ERROR] ไม่พบไฟล์ .env"
    echo "กรุณาสร้างไฟล์ .env ก่อน"
    exit 1
fi

# ตรวจสอบว่า GOOGLE_VISION_API_KEY มีอยู่แล้วหรือไม่
if grep -q "GOOGLE_VISION_API_KEY" .env; then
    echo "[INFO] พบ GOOGLE_VISION_API_KEY ใน .env แล้ว"
    echo ""
    echo "ค่าปัจจุบัน:"
    grep "GOOGLE_VISION_API_KEY" .env
    echo ""
    read -p "ต้องการอัพเดท API Key หรือไม่? (y/n): " update
    if [ "$update" != "y" ] && [ "$update" != "Y" ]; then
        echo "ยกเลิกการอัพเดท"
        goto_test=true
    fi
fi

if [ "$goto_test" != "true" ]; then
    # ขอ API Key จากผู้ใช้
    echo ""
    echo "กรุณาใส่ Google Vision API Key:"
    echo "(API Key ควรเริ่มต้นด้วย AIza...)"
    read -p "API Key: " api_key
    
    if [ -z "$api_key" ]; then
        echo "[ERROR] ไม่ได้ใส่ API Key"
        exit 1
    fi
    
    # ตรวจสอบ format
    if [[ ! "$api_key" =~ ^AIza ]]; then
        echo ""
        echo "[WARNING] API Key ไม่ได้เริ่มต้นด้วย 'AIza...'"
        echo "แต่จะดำเนินการต่อ..."
        echo ""
    fi
    
    # เพิ่มหรืออัพเดท GOOGLE_VISION_API_KEY ใน .env
    if grep -q "GOOGLE_VISION_API_KEY" .env; then
        # อัพเดทค่าเดิม
        echo "[INFO] กำลังอัพเดท GOOGLE_VISION_API_KEY..."
        if [[ "$OSTYPE" == "darwin"* ]]; then
            # macOS
            sed -i '' "s|GOOGLE_VISION_API_KEY=.*|GOOGLE_VISION_API_KEY=$api_key|" .env
        else
            # Linux
            sed -i "s|GOOGLE_VISION_API_KEY=.*|GOOGLE_VISION_API_KEY=$api_key|" .env
        fi
    else
        # เพิ่มใหม่
        echo "[INFO] กำลังเพิ่ม GOOGLE_VISION_API_KEY..."
        echo "" >> .env
        echo "# Google Vision API Key" >> .env
        echo "GOOGLE_VISION_API_KEY=$api_key" >> .env
    fi
    
    echo "[OK] อัพเดท .env สำเร็จ"
    echo ""
fi

# ตรวจสอบ Docker container
if docker ps --filter "name=project_kanokpol_apache" --format "{{.Names}}" | grep -q "project_kanokpol_apache"; then
    echo "[INFO] กำลัง clear config cache..."
    if docker exec project_kanokpol_apache php artisan config:clear 2>/dev/null; then
        echo "[OK] Clear cache สำเร็จ"
    else
        echo "[WARNING] ไม่สามารถ clear cache ได้ (อาจเป็นเพราะ container ไม่ทำงาน)"
    fi
else
    echo "[WARNING] Docker container ไม่ทำงาน"
    echo "กรุณา start Docker container ก่อน: docker-compose up -d"
    echo ""
fi

echo ""
echo "========================================"
echo "สรุป"
echo "========================================"
echo ""
echo "✅ การตั้งค่า Google Vision API เสร็จสมบูรณ์!"
echo ""
echo "ขั้นตอนต่อไป:"
echo "1. ตรวจสอบการตั้งค่า: ./check-google-vision-setup.sh"
echo "2. ทดสอบ API: docker exec project_kanokpol_apache php /var/www/html/test-google-vision.php"
echo "3. ดูเอกสารเพิ่มเติม: GOOGLE_VISION_SETUP.md"
echo ""
echo "หมายเหตุ:"
echo "- ถ้า Docker container ไม่ทำงาน ให้ start ก่อน: docker-compose up -d"
echo "- ถ้ายังมีปัญหา ให้ดูเอกสาร: GOOGLE_VISION_SETUP.md"
echo ""

