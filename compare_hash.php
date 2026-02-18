<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

echo "=== Compare Hash from Database vs New Hash ===\n\n";

// 1. ดึง hash จาก database
echo "1. ดึง hash จาก database...\n";
$user = DB::table('users')->where('username', 'admin')->first();

if (!$user) {
    echo "❌ User not found!\n";
    exit(1);
}

$dbHash = $user->password;
echo "   User ID: {$user->id}\n";
echo "   Username: {$user->username}\n";
echo "   Hash from DB: {$dbHash}\n";
echo "   Hash length: " . strlen($dbHash) . " characters\n";
echo "   Hash bytes: " . strlen($dbHash) . " bytes\n\n";

// 2. สร้าง hash ใหม่จาก '1234'
echo "2. สร้าง hash ใหม่จาก '1234'...\n";
$newHash = Hash::make('1234');
echo "   New hash: {$newHash}\n";
echo "   New hash length: " . strlen($newHash) . " characters\n";
echo "   New hash bytes: " . strlen($newHash) . " bytes\n\n";

// 3. เปรียบเทียบ hash ทั้งสอง
echo "3. เปรียบเทียบ hash ทั้งสอง...\n";
$same = ($dbHash === $newHash);
echo "   Hash ตรงกันหรือไม่: " . ($same ? '✅ YES (ตรงกัน)' : '❌ NO (ไม่ตรงกัน)') . "\n\n";

if (!$same) {
    echo "   ⚠️ Hash ไม่ตรงกัน (นี่เป็นเรื่องปกติ - bcrypt สร้าง hash ใหม่ทุกครั้ง)\n";
    echo "   แต่ทั้งสองควร verify ด้วย '1234' ได้\n\n";
}

// 4. ทดสอบ hash จาก database
echo "4. ทดสอบ hash จาก database...\n";
$testDbHash = Hash::check('1234', $dbHash);
echo "   Hash::check('1234', hash from DB): " . ($testDbHash ? '✅ PASS' : '❌ FAIL') . "\n";

// ทดสอบด้วย password_verify โดยตรง
$testDbHashDirect = password_verify('1234', $dbHash);
echo "   password_verify('1234', hash from DB): " . ($testDbHashDirect ? '✅ PASS' : '❌ FAIL') . "\n\n";

// 5. ทดสอบ hash ใหม่
echo "5. ทดสอบ hash ใหม่...\n";
$testNewHash = Hash::check('1234', $newHash);
echo "   Hash::check('1234', new hash): " . ($testNewHash ? '✅ PASS' : '❌ FAIL') . "\n";

// ทดสอบด้วย password_verify โดยตรง
$testNewHashDirect = password_verify('1234', $newHash);
echo "   password_verify('1234', new hash): " . ($testNewHashDirect ? '✅ PASS' : '❌ FAIL') . "\n\n";

// 6. เปรียบเทียบ byte-by-byte
echo "6. เปรียบเทียบ byte-by-byte...\n";
$minLen = min(strlen($dbHash), strlen($newHash));
$maxLen = max(strlen($dbHash), strlen($newHash));

echo "   DB hash length: " . strlen($dbHash) . "\n";
echo "   New hash length: " . strlen($newHash) . "\n";

if (strlen($dbHash) !== strlen($newHash)) {
    echo "   ⚠️ ความยาวไม่เท่ากัน!\n";
}

// ตรวจสอบ character-by-character
$diffCount = 0;
$firstDiff = null;
for ($i = 0; $i < $minLen; $i++) {
    if ($dbHash[$i] !== $newHash[$i]) {
        $diffCount++;
        if ($firstDiff === null) {
            $firstDiff = $i;
        }
    }
}

echo "   จำนวนตำแหน่งที่แตกต่าง: {$diffCount} / {$minLen}\n";
if ($firstDiff !== null) {
    echo "   ตำแหน่งแรกที่แตกต่าง: position {$firstDiff}\n";
    echo "   DB hash char at {$firstDiff}: '{$dbHash[$firstDiff]}' (ord: " . ord($dbHash[$firstDiff]) . ")\n";
    echo "   New hash char at {$firstDiff}: '{$newHash[$firstDiff]}' (ord: " . ord($newHash[$firstDiff]) . ")\n";
}
echo "\n";

// 7. ตรวจสอบ format
echo "7. ตรวจสอบ format...\n";
$dbHashFormat = preg_match('/^\$2[ay]\$\d{2}\$/', $dbHash);
$newHashFormat = preg_match('/^\$2[ay]\$\d{2}\$/', $newHash);

echo "   DB hash format valid: " . ($dbHashFormat ? '✅ YES' : '❌ NO') . "\n";
echo "   New hash format valid: " . ($newHashFormat ? '✅ YES' : '❌ NO') . "\n";

if ($dbHashFormat) {
    preg_match('/^\$2[ay]\$(\d{2})\$/', $dbHash, $dbMatches);
    echo "   DB hash rounds: {$dbMatches[1]}\n";
}

if ($newHashFormat) {
    preg_match('/^\$2[ay]\$(\d{2})\$/', $newHash, $newMatches);
    echo "   New hash rounds: {$newMatches[1]}\n";
}
echo "\n";

// 8. ทดสอบ password อื่นๆ
echo "8. ทดสอบ password อื่นๆ (ควร fail ทั้งหมด)...\n";
$wrongPasswords = ['12345', 'admin', 'password', '123', '1234 '];
foreach ($wrongPasswords as $wrong) {
    $test = Hash::check($wrong, $dbHash);
    echo "   Hash::check('{$wrong}', DB hash): " . ($test ? '❌ PASS (unexpected!)' : '✅ FAIL (expected)') . "\n";
}
echo "\n";

// 9. สรุป
echo "=== สรุป ===\n";
if ($testDbHash || $testDbHashDirect) {
    echo "✅ Hash จาก database ถูกต้อง! Login ควรทำงานได้\n";
    echo "   แต่ถ้ายัง login ไม่ได้ อาจเป็นปัญหาที่ LoginController\n";
} else {
    echo "❌ Hash จาก database ไม่ถูกต้อง!\n";
    echo "   Hash นี้ไม่ได้สร้างจาก '1234'\n";
    echo "   ต้องสร้าง hash ใหม่\n";
}

if ($testNewHash || $testNewHashDirect) {
    echo "✅ Hash ใหม่ถูกต้อง! สามารถใช้แทน hash เดิมได้\n";
} else {
    echo "❌ Hash ใหม่ไม่ถูกต้อง! มีปัญหากับ Hash::make()\n";
}

echo "\n";

// 10. แนะนำการแก้ไข
if (!$testDbHash && !$testDbHashDirect) {
    echo "=== แนะนำการแก้ไข ===\n";
    echo "Hash จาก database ไม่ถูกต้อง ต้องสร้างใหม่:\n\n";
    echo "คำสั่ง:\n";
    echo "  DB::table('users')->where('id', {$user->id})->update(['password' => \$newHash]);\n\n";
    echo "หรือรัน:\n";
    echo "  php recreate_admin_user.php\n";
}
