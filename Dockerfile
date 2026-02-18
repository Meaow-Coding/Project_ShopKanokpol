# ใช้ Base Image ที่มี PHP และ Apache
FROM php:8.2-apache 

# ติดตั้ง Extensions ที่จำเป็นสำหรับ PHP
# - mysqli, pdo, pdo_mysql: สำหรับเชื่อมต่อ MariaDB
# - zip: สำหรับ PhpSpreadsheet (อ่านไฟล์ Excel .xlsx)
RUN apt-get update && apt-get install -y libzip-dev \
    && docker-php-ext-install mysqli pdo pdo_mysql zip \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# เพิ่ม PHP configuration สำหรับอัพโหลดไฟล์ขนาดใหญ่
RUN echo "upload_max_filesize = 50M" >> /usr/local/etc/php/conf.d/uploads.ini && \
    echo "post_max_size = 50M" >> /usr/local/etc/php/conf.d/uploads.ini && \
    echo "max_execution_time = 300" >> /usr/local/etc/php/conf.d/uploads.ini && \
    echo "max_input_time = 300" >> /usr/local/etc/php/conf.d/uploads.ini && \
    echo "memory_limit = 256M" >> /usr/local/etc/php/conf.d/uploads.ini 

# ติดตั้ง Node.js และ npm (สำหรับ build frontend assets)
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# เปิดใช้งาน Apache Rewrite Module (สำคัญสำหรับ Laravel/Routing)
RUN a2enmod rewrite

# ตั้งค่า DocumentRoot ให้ชี้ไปที่ public directory
RUN sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf
RUN sed -ri -e 's!/var/www/!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf

# ตั้งค่า environment variable สำหรับ DocumentRoot
ENV APACHE_DOCUMENT_ROOT=/var/www/html/public