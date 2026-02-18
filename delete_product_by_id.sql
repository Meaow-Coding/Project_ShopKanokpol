-- คำสั่ง SQL สำหรับลบรายการในตาราง product

-- 1. ลบรายการที่ id เท่ากับค่าที่ระบุ (แทน ? ด้วย id ที่ต้องการลบ)
DELETE FROM `product` WHERE `id` = ?;

-- ตัวอย่าง: ลบรายการที่ id = 1
DELETE FROM `product` WHERE `id` = 1;

-- 2. ลบรายการหลาย id พร้อมกัน (ใช้ IN clause)
DELETE FROM `product` WHERE `id` IN (1, 2, 3, 4, 5);

-- 3. ลบรายการที่ id มากกว่าหรือเท่ากับค่าที่ระบุ
DELETE FROM `product` WHERE `id` >= 10;

-- 4. ลบรายการที่ id น้อยกว่าหรือเท่ากับค่าที่ระบุ
DELETE FROM `product` WHERE `id` <= 5;

-- 5. ลบรายการทั้งหมด (ระวัง! คำสั่งนี้จะลบข้อมูลทั้งหมด)
DELETE FROM `product`;

-- 6. Soft Delete (ถ้าตารางมี soft delete) - จะอัปเดต deleted_at แทนการลบจริง
UPDATE `product` SET `deleted_at` = NOW() WHERE `id` = ?;

-- ตัวอย่าง: Soft delete รายการที่ id = 1
UPDATE `product` SET `deleted_at` = NOW() WHERE `id` = 1;

-- 7. ลบรายการแบบถาวร (ข้าม soft delete)
DELETE FROM `product` WHERE `id` = ? AND `deleted_at` IS NULL;
