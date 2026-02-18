# คำสั่ง Laravel Tinker ที่ถูกต้อง

## วิธีใช้

เปิด terminal แล้วรัน:
```bash
php artisan tinker
```

แล้วพิมพ์คำสั่งทีละบรรทัด:

## คำสั่งที่ถูกต้อง:

```php
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
```

```php
DB::table('users')->where('username', 'admin')->delete();
```

```php
$hash = Hash::make('1234');
```

```php
$userId = DB::table('users')->insertGetId(['username' => 'admin', 'password' => $hash, 'name' => 'Admin', 'role' => 'admin', 'is_active' => 1, 'created_at' => now(), 'updated_at' => now()]);
```

```php
$user = DB::table('users')->where('id', $userId)->first();
```

```php
echo "User: " . $user->username . "\n";
```

```php
echo "Test: " . (Hash::check('1234', $user->password) ? 'PASS' : 'FAIL') . "\n";
```

## หรือพิมพ์ทั้งหมดในครั้งเดียว:

```php
use Illuminate\Support\Facades\Hash; use Illuminate\Support\Facades\DB; DB::table('users')->where('username', 'admin')->delete(); $hash = Hash::make('1234'); $userId = DB::table('users')->insertGetId(['username' => 'admin', 'password' => $hash, 'name' => 'Admin', 'role' => 'admin', 'is_active' => 1, 'created_at' => now(), 'updated_at' => now()]); $user = DB::table('users')->where('id', $userId)->first(); echo "User: " . $user->username . "\n"; echo "Test: " . (Hash::check('1234', $user->password) ? 'PASS' : 'FAIL') . "\n";
```

## หมายเหตุสำคัญ:

1. ต้องมี backslash (`\`) ในการเรียกใช้ Facades: `DB::` ไม่ใช่ `DB`
2. ต้องมี quotes รอบ string: `'admin'` ไม่ใช่ `admin`
3. ต้องมี arrow (`->`) ในการเรียก method: `->where()` ไม่ใช่ `-where()`
4. ต้องมี semicolon (`;`) ท้ายคำสั่ง
5. ต้องมี dollar sign (`$`) หน้าตัวแปร: `$hash` ไม่ใช่ `hash`
