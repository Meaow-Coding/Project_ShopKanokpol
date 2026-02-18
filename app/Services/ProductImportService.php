<?php

namespace App\Services;

use App\Models\Product;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class ProductImportService
{
    /**
     * อ่านไฟล์ Excel และตรวจสอบข้อมูล
     */
    public function previewExcel($filePath)
    {
        Log::info('ProductImportService::previewExcel', [
            'file_path' => $filePath,
            'file_exists' => file_exists($filePath),
            'is_readable' => is_readable($filePath),
            'file_size' => file_exists($filePath) ? filesize($filePath) : null,
        ]);

        if (!file_exists($filePath)) {
            Log::error('File not found in ProductImportService', [
                'file_path' => $filePath,
                'realpath' => realpath($filePath),
            ]);
            throw new \Exception('ไม่พบไฟล์ที่อัพโหลด: ' . $filePath);
        }

        $spreadsheet = IOFactory::load($filePath);
        $worksheet = $spreadsheet->getActiveSheet();
        $rows = $worksheet->toArray();

        // ตรวจสอบว่าไฟล์มีข้อมูลหรือไม่
        if (empty($rows) || count($rows) < 2) {
            return [
                'total_rows' => 0,
                'valid_rows' => 0,
                'errors' => ['ไฟล์ Excel ไม่มีข้อมูลหรือมีเฉพาะ header row เท่านั้น'],
                'data' => [],
            ];
        }

        // ข้าม header row (row แรก)
        $dataRows = array_slice($rows, 1);
        
        $errors = [];
        $barcodeCounts = [];
        $idCounts = [];
        $validRows = [];
        
        foreach ($dataRows as $rowIndex => $row) {
            $actualRowNumber = $rowIndex + 2; // +2 เพราะข้าม header และ array เริ่มที่ 0
            
            // ข้าม empty rows (rows ที่ทุกคอลัมน์ว่างเปล่า)
            $isEmptyRow = true;
            foreach ($row as $cell) {
                if (!empty(trim((string) ($cell ?? '')))) {
                    $isEmptyRow = false;
                    break;
                }
            }
            if ($isEmptyRow) {
                continue; // ข้าม empty row
            }
            
            // ตรวจสอบคอลัมน์: id, barcode, name, price, unit, updated_date
            // แปลงค่า null เป็น empty string ก่อน trim
            $idRaw = $row[0] ?? null;
            $id = $idRaw !== null ? trim((string) $idRaw) : '';
            $barcode = isset($row[1]) ? trim((string) $row[1]) : '';
            $name = isset($row[2]) ? trim((string) $row[2]) : '';
            $price = isset($row[3]) ? trim((string) $row[3]) : '';
            $unit = isset($row[4]) ? trim((string) $row[4]) : '';
            $updatedDate = isset($row[5]) ? trim((string) $row[5]) : '';

            // Debug: log บาง rows เพื่อตรวจสอบ
            if ($actualRowNumber <= 10 || $actualRowNumber % 1000 == 0) {
                Log::debug("Row {$actualRowNumber} raw data", [
                    'row' => $row,
                    'id_raw' => $idRaw,
                    'id' => $id,
                    'barcode' => $barcode,
                ]);
            }

            // Validation: id ต้องไม่ว่าง
            if (empty($id) || $id === '' || $id === null) {
                $errors[] = "Row {$actualRowNumber}: ID ไม่สามารถว่างได้";
                continue;
            }

            // Validation: id ต้องเป็นตัวเลข (ตรวจสอบก่อน convert)
            // แปลงเป็น string แล้ว trim อีกครั้ง
            $id = trim((string) $id);
            if (!is_numeric($id)) {
                $errors[] = "Row {$actualRowNumber}: ID ต้องเป็นตัวเลข (พบ: '{$id}')";
                continue;
            }
            
            // แปลง ID เป็น integer เพื่อใช้เป็น key
            $idInt = (int) $id;
            
            // ตรวจสอบว่า ID เป็น 0 หรือติดลบ (ไม่ควรเป็น)
            if ($idInt <= 0) {
                $errors[] = "Row {$actualRowNumber}: ID ต้องเป็นตัวเลขบวก (พบ: {$idInt})";
                continue;
            }

            // Validation: price ต้องเป็นตัวเลข (ถ้ามีค่า)
            if (!empty($price) && !is_numeric($price)) {
                $errors[] = "Row {$actualRowNumber}: ราคาต้องเป็นตัวเลข";
                continue;
            }

            // ตรวจสอบ ID ซ้ำในไฟล์ (ใช้ integer key)
            if (!isset($idCounts[$idInt])) {
                $idCounts[$idInt] = [];
            }
            $idCounts[$idInt][] = $actualRowNumber;

            // ตรวจสอบ barcode ซ้ำในไฟล์
            if (!empty($barcode)) {
                if (!isset($barcodeCounts[$barcode])) {
                    $barcodeCounts[$barcode] = [];
                }
                $barcodeCounts[$barcode][] = $actualRowNumber;
            }

            $validRows[] = [
                'row' => $actualRowNumber,
                'id' => $idInt, // ใช้ integer ID
                'barcode' => $barcode,
                'name' => $name,
                'price' => $price ? (float) $price : 0,
                'unit' => $unit,
                'updated_date' => $updatedDate,
            ];
        }

        // ตรวจสอบ ID ซ้ำ
        foreach ($idCounts as $id => $rowNumbers) {
            if (count($rowNumbers) > 1) {
                $rowsStr = implode(', ', $rowNumbers);
                $errors[] = "ID '{$id}' ซ้ำใน Row: {$rowsStr} (ทั้งหมด " . count($rowNumbers) . " รายการ)";
            }
        }

        // ตรวจสอบ barcode ซ้ำ
        foreach ($barcodeCounts as $barcode => $rowNumbers) {
            if (count($rowNumbers) > 1) {
                $rowsStr = implode(', ', $rowNumbers);
                $errors[] = "Barcode '{$barcode}' ซ้ำใน Row: {$rowsStr} (ทั้งหมด " . count($rowNumbers) . " รายการ)";
            }
        }

        return [
            'total_rows' => count($dataRows),
            'valid_rows' => count($validRows),
            'errors' => $errors,
            'data' => $validRows,
        ];
    }

    /**
     * Import ข้อมูลสินค้าจาก Excel
     */
    public function importProducts($filePath, $backupPath = null)
    {
        Log::info('ProductImportService::importProducts started', [
            'file_path' => $filePath,
            'backup_path' => $backupPath,
        ]);

        try {
            $preview = $this->previewExcel($filePath);

            Log::info('Preview completed', [
                'total_rows' => $preview['total_rows'] ?? 0,
                'valid_rows' => $preview['valid_rows'] ?? 0,
                'errors_count' => count($preview['errors'] ?? []),
            ]);

            // ถ้ามี error ให้ throw exception
            if (!empty($preview['errors'])) {
                $errorMessage = 'พบข้อผิดพลาดในการตรวจสอบข้อมูล: ' . implode('; ', $preview['errors']);
                Log::error('Preview errors found', ['errors' => $preview['errors']]);
                throw new \Exception($errorMessage);
            }

            // ตรวจสอบว่ามีข้อมูลหรือไม่
            if (empty($preview['data'])) {
                throw new \Exception('ไม่มีข้อมูลที่จะ import');
            }

            // Backup ก่อนลบ (ถ้ามี path) - ทำนอก transaction เพื่อไม่ให้กระทบ transaction
            if ($backupPath) {
                Log::info('Creating backup', ['backup_path' => $backupPath]);
                try {
                    $this->backupProductTable($backupPath);
                } catch (\Exception $e) {
                    Log::error('Backup failed but continuing import', [
                        'error' => $e->getMessage(),
                    ]);
                    // ไม่ throw exception เพื่อให้ import ต่อได้
                }
            }

            // ลบข้อมูลทั้งหมด (ทำนอก transaction เพราะต้องทำ ALTER TABLE ซึ่งจะ commit transaction อัตโนมัติ)
            Log::info('Deleting all products');
            Product::withTrashed()->forceDelete();
            
            // ALTER TABLE จะ commit transaction อัตโนมัติใน MySQL ดังนั้นต้องทำก่อน transaction
            DB::statement('ALTER TABLE product AUTO_INCREMENT = 1');

            // เริ่ม transaction หลังจาก DDL operations
            DB::beginTransaction();

            try {

                // Import ข้อมูลใหม่
                $uploadDate = Carbon::now()->toDateString();
                $products = [];
                $emptyBarcodeCounter = 0; // ตัวนับสำหรับ barcode ว่างเปล่า

                Log::info('Preparing products data', ['count' => count($preview['data'])]);

                foreach ($preview['data'] as $rowIndex => $row) {
                    // ตรวจสอบว่า barcode ว่างเปล่าหรือไม่
                    $barcode = trim($row['barcode'] ?? '');
                    
                    // ถ้า barcode ว่างเปล่า ให้ generate unique code
                    if (empty($barcode)) {
                        $emptyBarcodeCounter++;
                        // ใช้ format: EMPTY_{TIMESTAMP}_{COUNTER} เพื่อให้ unique
                        // ใช้ microtime เพื่อให้ unique แม้ใน batch เดียวกัน
                        $code = 'EMPTY_' . time() . '_' . $emptyBarcodeCounter . '_' . $rowIndex;
                    } else {
                        $code = $barcode;
                    }
                    
                    $products[] = [
                        'id' => (int) $row['id'],
                        'code' => $code,
                        'name' => $row['name'] ?: '',
                        'price' => $row['price'],
                        'stock' => 0, // default stock
                        'unit' => $row['unit'] ?: 'ชิ้น',
                        'created_date' => $uploadDate,
                        'updated_date' => $uploadDate,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ];
                }

                // Insert ข้อมูลเป็น batch (MySQL มีข้อจำกัดเรื่อง placeholders)
                // แบ่งเป็น batch ละ 100 rows เพื่อหลีกเลี่ยง "too many placeholders" error
                $batchSize = 100;
                $totalBatches = ceil(count($products) / $batchSize);
                
                Log::info('Inserting products in batches', [
                    'total' => count($products),
                    'batch_size' => $batchSize,
                    'total_batches' => $totalBatches,
                ]);

                for ($i = 0; $i < count($products); $i += $batchSize) {
                    $batch = array_slice($products, $i, $batchSize);
                    $batchNumber = ($i / $batchSize) + 1;
                    
                    Log::info("Inserting batch {$batchNumber}/{$totalBatches}", [
                        'batch_size' => count($batch),
                        'start_index' => $i,
                    ]);
                    
                    DB::table('product')->insert($batch);
                }

                // Commit transaction (ตรวจสอบว่ามี transaction active หรือไม่)
                try {
                    DB::commit();
                } catch (\Exception $commitException) {
                    // ถ้า commit ไม่ได้ อาจเป็นเพราะ transaction ไม่มีหรือถูก commit ไปแล้ว
                    Log::warning('Commit failed (may already be committed)', [
                        'commit_error' => $commitException->getMessage(),
                    ]);
                    // ไม่ throw exception เพราะข้อมูลอาจจะถูก commit ไปแล้ว
                }

                Log::info('Import completed successfully', ['total_imported' => count($products)]);

                return [
                    'success' => true,
                    'total_imported' => count($products),
                ];
            } catch (\Exception $e) {
                // Rollback transaction
                try {
                    DB::rollBack();
                } catch (\Exception $rollbackException) {
                    Log::warning('Rollback failed (may already be rolled back)', [
                        'rollback_error' => $rollbackException->getMessage(),
                    ]);
                }
                Log::error('Import failed, transaction rolled back', [
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString(),
                ]);
                throw $e;
            }
        } catch (\Exception $e) {
            Log::error('Import error', [
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
            ]);
            throw $e;
        }
    }

    /**
     * สำรองข้อมูล table product เป็น SQL file
     */
    public function backupProductTable($backupPath = null)
    {
        $backupDir = storage_path('app/backups');
        if (!file_exists($backupDir)) {
            mkdir($backupDir, 0755, true);
        }

        $filename = $backupPath ?: 'product_auto_backup_' . date('Ymd_His') . '.sql';
        $filePath = $backupDir . '/' . $filename;

        $products = Product::withTrashed()->get();
        $dbName = config('database.connections.mysql.database');

        $sql = "-- Product Table Backup\n";
        $sql .= "-- Database: {$dbName}\n";
        $sql .= "-- Date: " . date('Y-m-d H:i:s') . "\n\n";
        $sql .= "DROP TABLE IF EXISTS `product`;\n\n";
        $sql .= "CREATE TABLE `product` (\n";
        $sql .= "  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,\n";
        $sql .= "  `code` varchar(255) DEFAULT NULL,\n";
        $sql .= "  `name` varchar(255) NOT NULL,\n";
        $sql .= "  `price` decimal(10,2) DEFAULT 0.00,\n";
        $sql .= "  `stock` int(11) DEFAULT 0,\n";
        $sql .= "  `unit` varchar(255) DEFAULT 'ชิ้น',\n";
        $sql .= "  `created_at` timestamp NULL DEFAULT NULL,\n";
        $sql .= "  `updated_at` timestamp NULL DEFAULT NULL,\n";
        $sql .= "  `deleted_at` timestamp NULL DEFAULT NULL,\n";
        $sql .= "  `created_date` date DEFAULT NULL,\n";
        $sql .= "  `updated_date` date DEFAULT NULL,\n";
        $sql .= "  PRIMARY KEY (`id`),\n";
        $sql .= "  UNIQUE KEY `product_code_unique` (`code`)\n";
        $sql .= ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;\n\n";

        if ($products->count() > 0) {
            $sql .= "INSERT INTO `product` (`id`, `code`, `name`, `price`, `stock`, `unit`, `created_at`, `updated_at`, `deleted_at`, `created_date`, `updated_date`) VALUES\n";
            
            $values = [];
            foreach ($products as $product) {
                $code = $product->code ? "'" . addslashes($product->code) . "'" : 'NULL';
                $name = "'" . addslashes($product->name) . "'";
                $price = $product->price ?? 0;
                $stock = $product->stock ?? 0;
                $unit = "'" . addslashes($product->unit) . "'";
                $createdAt = $product->created_at ? "'" . $product->created_at->format('Y-m-d H:i:s') . "'" : 'NULL';
                $updatedAt = $product->updated_at ? "'" . $product->updated_at->format('Y-m-d H:i:s') . "'" : 'NULL';
                $deletedAt = $product->deleted_at ? "'" . $product->deleted_at->format('Y-m-d H:i:s') . "'" : 'NULL';
                $createdDate = $product->created_date ? "'" . $product->created_date . "'" : 'NULL';
                $updatedDate = $product->updated_date ? "'" . $product->updated_date . "'" : 'NULL';

                $values[] = "({$product->id}, {$code}, {$name}, {$price}, {$stock}, {$unit}, {$createdAt}, {$updatedAt}, {$deletedAt}, {$createdDate}, {$updatedDate})";
            }
            
            $sql .= implode(",\n", $values) . ";\n";
        }

        file_put_contents($filePath, $sql);

        return $filePath;
    }

    /**
     * สำรองฐานข้อมูลทั้งหมดด้วย mysqldump
     */
    public function backupFullDatabase($dbName, $backupPath = null)
    {
        Log::info('Starting full database backup', [
            'database' => $dbName,
            'backup_path' => $backupPath,
        ]);

        $backupDir = storage_path('app/backups');
        if (!file_exists($backupDir)) {
            mkdir($backupDir, 0755, true);
        }

        $filename = $backupPath ?: 'full_backup_' . date('Ymd_His') . '.sql';
        $filePath = $backupDir . '/' . $filename;

        $dbConfig = config('database.connections.mysql');
        $host = $dbConfig['host'];
        $port = $dbConfig['port'] ?? 3306;
        $username = $dbConfig['username'];
        $password = $dbConfig['password'];

        // ตรวจสอบว่า host เป็น Docker service name หรือไม่
        $isDockerHost = ($host === 'mysql' || $host === 'db' || strpos($host, 'docker') !== false);
        
        $returnVar = 1; // กำหนดค่าเริ่มต้น
        $output = [];
        
        // ลองหลายวิธีตามลำดับ
        
        // วิธีที่ 1: ใช้ mysqldump จาก MySQL container ผ่าน docker exec (ถ้าอยู่ใน host machine)
        if ($isDockerHost) {
            $containerName = 'shop_mariadb';
            
            // สร้าง path ใน container สำหรับเก็บไฟล์ backup ชั่วคราว
            $tempFilePath = '/tmp/backup_' . time() . '.sql';
            
            $command = sprintf(
                'docker exec %s mysqldump -u %s -p%s %s > %s 2>&1',
                escapeshellarg($containerName),
                escapeshellarg($username),
                escapeshellarg($password),
                escapeshellarg($dbName),
                escapeshellarg($tempFilePath)
            );
            
            Log::info('Attempting mysqldump via docker exec', [
                'container' => $containerName,
                'temp_file' => $tempFilePath,
                'command' => str_replace($password, '***', $command),
            ]);
            
            exec($command, $output, $returnVar);
            
            Log::info('Docker exec result', [
                'return_var' => $returnVar,
                'output' => $output,
            ]);
            
            // ถ้าสำเร็จ ให้ copy ไฟล์จาก container มาที่ host
            if ($returnVar === 0) {
                $copyCommand = sprintf(
                    'docker cp %s:%s %s',
                    escapeshellarg($containerName),
                    escapeshellarg($tempFilePath),
                    escapeshellarg($filePath)
                );
                
                Log::info('Copying backup file from container', ['copy_command' => $copyCommand]);
                
                exec($copyCommand, $copyOutput, $copyReturnVar);
                
                // ลบไฟล์ชั่วคราวใน container
                $cleanupCommand = sprintf(
                    'docker exec %s rm -f %s 2>&1',
                    escapeshellarg($containerName),
                    escapeshellarg($tempFilePath)
                );
                exec($cleanupCommand);
                
                Log::info('File copy result', [
                    'copy_return_var' => $copyReturnVar,
                    'copy_output' => $copyOutput,
                    'file_exists' => file_exists($filePath),
                    'file_size' => file_exists($filePath) ? filesize($filePath) : 0,
                ]);
                
                if ($copyReturnVar === 0 && file_exists($filePath) && filesize($filePath) > 0) {
                    Log::info('Backup file copied from container successfully');
                    $returnVar = 0; // สำเร็จ
                } else {
                    Log::warning('Failed to copy backup file from container, trying alternative method');
                    $returnVar = 1; // ล้มเหลว - ลองวิธีอื่น
                }
            }
        }
        
        // วิธีที่ 2: ถ้าวิธีที่ 1 ล้มเหลว หรือไม่ใช่ Docker host ให้ใช้ mysqldump โดยตรง
        // หรือใช้ Laravel DB queries (fallback)
        if ($returnVar !== 0 || !file_exists($filePath) || (file_exists($filePath) && filesize($filePath) == 0)) {
            Log::info('Trying direct mysqldump or Laravel DB queries method');
            
            // ลองใช้ mysqldump โดยตรงก่อน (ถ้ามีในระบบ)
            $command = sprintf(
                'mysqldump -h %s -P %d -u %s -p%s %s > %s 2>&1',
                escapeshellarg($host),
                $port,
                escapeshellarg($username),
                escapeshellarg($password),
                escapeshellarg($dbName),
                escapeshellarg($filePath)
            );
            
            Log::info('Running mysqldump directly', ['command' => str_replace($password, '***', $command)]);
            
            exec($command, $output, $returnVar);
            
            Log::info('Direct mysqldump result', [
                'return_var' => $returnVar,
                'output' => $output,
                'file_exists' => file_exists($filePath),
                'file_size' => file_exists($filePath) ? filesize($filePath) : 0,
            ]);
            
            // ถ้ายังไม่สำเร็จ ให้ใช้ Laravel DB queries (fallback method)
            if ($returnVar !== 0 || !file_exists($filePath) || filesize($filePath) == 0) {
                Log::info('Using Laravel DB queries as fallback method');
                return $this->backupFullDatabaseUsingLaravel($dbName, $filePath);
            }
        }

        // ตรวจสอบผลลัพธ์สุดท้าย
        if (!file_exists($filePath) || filesize($filePath) == 0) {
            $errorMsg = 'ไม่สามารถสำรองฐานข้อมูลได้: ไฟล์ backup ไม่ถูกสร้างหรือว่างเปล่า';
            Log::error('Backup failed - file not created or empty', [
                'file_path' => $filePath,
                'file_exists' => file_exists($filePath),
                'file_size' => file_exists($filePath) ? filesize($filePath) : 0,
            ]);
            throw new \Exception($errorMsg);
        }

        return $filePath;
    }

    /**
     * สำรองฐานข้อมูลทั้งหมดด้วย Laravel DB queries (fallback method)
     */
    private function backupFullDatabaseUsingLaravel($dbName, $filePath)
    {
        Log::info('Starting Laravel-based database backup', [
            'database' => $dbName,
            'file_path' => $filePath,
        ]);

        $sql = "-- Full Database Backup using Laravel\n";
        $sql .= "-- Database: {$dbName}\n";
        $sql .= "-- Date: " . date('Y-m-d H:i:s') . "\n\n";

        // ดึงรายชื่อ tables ทั้งหมด
        $tables = DB::select("SHOW TABLES");
        $tableKey = 'Tables_in_' . $dbName;

        foreach ($tables as $table) {
            $tableName = $table->$tableKey;
            
            Log::info("Backing up table: {$tableName}");
            
            // สร้าง CREATE TABLE statement
            $createTable = DB::select("SHOW CREATE TABLE `{$tableName}`");
            $createTableSql = $createTable[0]->{'Create Table'};
            
            $sql .= "-- Table structure for `{$tableName}`\n";
            $sql .= "DROP TABLE IF EXISTS `{$tableName}`;\n";
            $sql .= $createTableSql . ";\n\n";
            
            // สร้าง INSERT statements
            $rows = DB::table($tableName)->get();
            if ($rows->count() > 0) {
                $sql .= "-- Dumping data for table `{$tableName}`\n";
                
                foreach ($rows->chunk(100) as $chunk) {
                    $values = [];
                    $columns = [];
                    
                    foreach ($chunk as $row) {
                        $rowArray = (array) $row;
                        if (empty($columns)) {
                            $columns = array_keys($rowArray);
                        }
                        
                        $rowValues = [];
                        foreach ($columns as $col) {
                            $value = $rowArray[$col] ?? null;
                            if ($value === null) {
                                $rowValues[] = 'NULL';
                            } elseif (is_numeric($value)) {
                                $rowValues[] = $value;
                            } else {
                                $rowValues[] = "'" . addslashes($value) . "'";
                            }
                        }
                        $values[] = '(' . implode(', ', $rowValues) . ')';
                    }
                    
                    if (!empty($values)) {
                        $sql .= "INSERT INTO `{$tableName}` (`" . implode('`, `', $columns) . "`) VALUES\n";
                        $sql .= implode(",\n", $values) . ";\n\n";
                    }
                }
            } else {
                $sql .= "-- No data in table `{$tableName}`\n\n";
            }
        }

        file_put_contents($filePath, $sql);

        Log::info('Laravel-based backup completed', [
            'file_path' => $filePath,
            'file_size' => filesize($filePath),
        ]);

        return $filePath;
    }
}
