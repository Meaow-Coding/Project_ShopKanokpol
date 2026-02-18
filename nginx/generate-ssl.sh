#!/bin/bash
# Script สำหรับสร้าง Self-Signed SSL Certificate

mkdir -p ssl

# สร้าง Private Key
openssl genrsa -out ssl/key.pem 2048

# สร้าง Certificate Signing Request (CSR)
openssl req -new -key ssl/key.pem -out ssl/cert.csr -subj "/C=TH/ST=Bangkok/L=Bangkok/O=Development/CN=localhost"

# สร้าง Self-Signed Certificate (ใช้ได้ 365 วัน)
openssl x509 -req -days 365 -in ssl/cert.csr -signkey ssl/key.pem -out ssl/cert.pem

# ลบ CSR file (ไม่จำเป็น)
rm ssl/cert.csr

echo "SSL Certificate created successfully!"
echo "Files:"
echo "  - ssl/cert.pem (Certificate)"
echo "  - ssl/key.pem (Private Key)"

