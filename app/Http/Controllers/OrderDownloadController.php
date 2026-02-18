<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Illuminate\Http\Response;

class OrderDownloadController extends Controller
{
    /**
     * จัดการการดาวน์โหลดรายละเอียดคำสั่งซื้อในรูปแบบไฟล์ข้อความล้วน (.txt)
     * รายการสินค้าจะถูกจัดเรียงตามรหัสสินค้า โดยใช้กฎการเรียงลำดับแบบกำหนดเองสำหรับขนาดท่อ
     * ที่เป็นเศษส่วนหรือจำนวนคละ และใช้หมายเลขบรรทัดเป็นลำดับรองเพื่อความเสถียร
     *
     * @param Order $order
     * @return Response
     */
    public function __invoke(Order $order): Response
    {
        $order->loadMissing(['items.product']);

        // 1. แผนผังลำดับขนาดแบบกำหนดเอง (Custom Size Order Map) (น้ำหนักที่สูงกว่าจะอยู่ท้ายรายการ)
        // กำหนดลำดับขนาดที่ต้องการให้เรียงตาม: 3/8" < 1/2" < 3/4" < 1" < 1-1/4" < 1-1/2" < 2"
        static $customSizeOrder = [
            '3/8"' => 1, '3/8' => 1, // น้ำหนักต่ำสุด (มาเป็นอันดับแรก)
            '1/2"' => 2, '1/2' => 2,
            '3/4"' => 3, '3/4' => 3,
            '1"' => 4, '1' => 4,
            '1-1/4"' => 5, '1-1/4' => 5,
            '1-1/2"' => 6, '1-1/2' => 6,
            '2"' => 7, '2' => 7,     // น้ำหนักสูงสุด (มาเป็นอันดับสุดท้าย)
        ];

        // 2. การจัดเรียงแบบกำหนดเอง (Custom Sorting): เรียงตามรหัสสินค้าด้วยวิธีการแบบผสม
        $items = $order->items->sort(function ($itemA, $itemB) use ($customSizeOrder) {
            $codeA = (string) $itemA->product?->code;
            $codeB = (string) $itemB->product?->code;

            $weightA = 0;
            $weightB = 0;
            
            // ฟังก์ชันตัวช่วยในการหาน้ำหนักแบบกำหนดเอง (ให้ความสำคัญกับการจับคู่ที่ยาวกว่า เช่น '1-1/2"' ก่อน '1/2"')
            $getWeight = function (string $code) use ($customSizeOrder) {
                $bestMatch = '';
                $weight = 0;
                // วนลูปผ่านขนาดทั้งหมดที่กำหนดไว้เพื่อค้นหาการจับคู่ที่ยาวที่สุดภายในรหัส
                foreach (array_keys($customSizeOrder) as $size) {
                    if (str_contains($code, $size) && strlen($size) > strlen($bestMatch)) {
                        $bestMatch = $size;
                        $weight = $customSizeOrder[$size];
                    }
                }
                return $weight;
            };

            $weightA = $getWeight($codeA);
            $weightB = $getWeight($codeB);

            // กรณีที่ 1: รหัสทั้งสองมีขนาดแบบกำหนดเอง ให้ใช้การเปรียบเทียบน้ำหนัก
            if ($weightA > 0 && $weightB > 0) {
                if ($weightA !== $weightB) {
                    // หากน้ำหนักไม่เท่ากัน ให้ใช้การเรียงตามลำดับขนาดที่กำหนดเอง
                    return $weightA <=> $weightB;
                }
                // ถ้าน้ำหนักเท่ากัน (เช่น ทั้งคู่เป็น 1/2") ให้เรียงตามลำดับตัวอักษร/ตัวเลขปกติ (Fallback to strnatcmp ด้านล่าง)
            }
            
            // กรณีที่ 2: การสำรอง (Fallback): ใช้ strnatcmp สำหรับรายการอื่นๆ ทั้งหมด (คำนำหน้า, ขนาดที่ไม่กำหนดเอง, น้ำหนักที่เท่ากัน)
            // strnatcmp จัดการการเรียงตามตัวอักษรไทย/อังกฤษ และตัวเลขที่ฝังในสตริงได้ดี
            $comparison = strnatcmp($codeA, $codeB);
            
            // การตัดสินขั้นสุดท้าย: หากรหัสสินค้าเหมือนกัน ให้ใช้หมายเลขบรรทัด (line_no)
            if ($comparison === 0) {
                return $itemA->line_no <=> $itemB->line_no;
            }

            return $comparison;
        })->values();

        // 3. สร้างเนื้อหา (ไม่มีการเปลี่ยนแปลง)
        $content = $items->map(function ($item) {
            $product = $item->product;
            // ใช้ตรรกะการปรับรหัสสินค้าให้เป็นมาตรฐานสำหรับสัญกรณ์วิทยาศาสตร์
            $code = $this->normalizeProductCode($product?->code);

            $quantity = $item->quantity;
            $price = $product?->price ?? 0;

            // รูปแบบเอาต์พุต: [รหัสสินค้า]\t[ปริมาณ]\t[ราคา]
            return implode("\t", [
                $code,
                $quantity,
                number_format($price, 2, '.', ''),
            ]);
        })->implode(PHP_EOL);

        $filename = 'order_' . $order->id . '.txt';

        // 4. ส่งกลับ Response การดาวน์โหลด (ไม่มีการเปลี่ยนแปลง)
        return response($content, 200, [
            'Content-Type' => 'text/plain; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
        ]);
    }

    /**
     * ปรับรหัสสินค้าที่อาจอยู่ในรูปแบบสัญกรณ์วิทยาศาสตร์ (เช่น '1.5e3')
     * ให้กลับเป็นรูปแบบทศนิยมมาตรฐาน (เช่น '1500') เพื่อป้องกันการตีความผิดพลาด
     * โดยระบบอื่นที่นำเข้าข้อมูลนี้
     *
     * @param mixed $code
     * @return string
     */
    private function normalizeProductCode($code): string
    {
        if ($code === null) {
            return '-';
        }

        $code = trim((string) $code);

        if ($code === '') {
            return '-';
        }

        // ตรวจสอบอย่างรวดเร็วว่ามีตัวอักษร 'e' หรือ 'E' ที่บ่งชี้ถึงสัญกรณ์วิทยาศาสตร์หรือไม่
        if (stripos($code, 'e') === false) {
            return $code;
        }

        // Regular expression เพื่อแยกส่วนสัญกรณ์วิทยาศาสตร์: [เครื่องหมาย?][จำนวนเต็ม][.เศษส่วน?][eE][เลขชี้กำลัง]
        if (!preg_match('/^([+-]?)(\d+)(?:\.(\d+))?[eE]([+-]?\d+)$/', $code, $matches)) {
            // ไม่ใช่สัญกรณ์วิทยาศาสตร์มาตรฐาน ให้ส่งกลับรหัสเดิม
            return $code;
        }

        $sign = $matches[1] === '-' ? '-' : '';
        $integerPart = $matches[2];
        $fractionPart = $matches[3] ?? '';
        $exponent = (int) $matches[4];

        $digits = $integerPart . $fractionPart;

        if ($exponent >= 0) {
            // เลขชี้กำลังเป็นบวก: เลื่อนจุดทศนิยมไปทางขวา
            if ($exponent >= strlen($fractionPart)) {
                // เพิ่มเลขศูนย์ต่อท้าย
                $zeros = $exponent - strlen($fractionPart);
                $result = $integerPart . $fractionPart . str_repeat('0', $zeros);
            } else {
                // แทรกจุดทศนิยมภายในชุดตัวเลข
                $splitPos = strlen($integerPart) + $exponent;
                $result = substr($digits, 0, $splitPos) . '.' . substr($digits, $splitPos);
            }
        } else {
            // เลขชี้กำลังเป็นลบ: เลื่อนจุดทศนิยมไปทางซ้าย
            $absExp = abs($exponent);

            if ($absExp < strlen($integerPart)) {
                // แทรกจุดทศนิยมภายในส่วนจำนวนเต็ม
                $splitPos = strlen($integerPart) - $absExp;
                $result = substr($integerPart, 0, $splitPos) . '.' . substr($integerPart, $splitPos) . $fractionPart;
            } else {
                // เพิ่มเลขศูนย์นำหน้าหลัง '0.'
                $zeros = str_repeat('0', $absExp - strlen($integerPart));
                $result = '0.' . $zeros . $integerPart . $fractionPart;
            }
        }

        // ล้างเลขศูนย์ต่อท้ายและจุดทศนิยมหากเป็นอักขระตัวสุดท้าย
        if (str_contains($result, '.')) {
            $result = rtrim(rtrim($result, '0'), '.');
        }

        // ล้างเครื่องหมายบวกนำหน้าหากมี
        $result = ltrim($result, '+');

        // ส่งกลับผลลัพธ์พร้อมเครื่องหมาย (ถ้ามี)
        return $sign . ($result === '' ? '0' : $result);
    }
}