<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\Console\Command\Command;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('db:backup', function () {
    $connectionName = config('database.default');
    $connectionConfig = config("database.connections.{$connectionName}");

    if (!$connectionConfig) {
        $this->error('ไม่พบการตั้งค่าการเชื่อมต่อฐานข้อมูล');
        return Command::FAILURE;
    }

    if (!in_array($connectionConfig['driver'], ['mysql', 'mariadb'], true)) {
        $this->error('คำสั่งนี้รองรับเฉพาะ MySQL/MariaDB');
        return Command::FAILURE;
    }

    $database = $connectionConfig['database'] ?? null;

    if (empty($database)) {
        $this->error('ยังไม่ได้ตั้งค่าชื่อฐานข้อมูล');
        return Command::FAILURE;
    }

    $disk = Storage::disk('local');
    $directory = 'backups';

    if (!$disk->exists($directory)) {
        $disk->makeDirectory($directory);
    }

    $timestamp = now()->format('Ymd_His');
    $relativePath = "{$directory}/backup_{$database}_{$timestamp}.sql";
    $fullPath = $disk->path($relativePath);

    $handle = fopen($fullPath, 'w');

    if ($handle === false) {
        $this->error('ไม่สามารถสร้างไฟล์สำรองได้');
        return Command::FAILURE;
    }

    $connection = DB::connection($connectionName);
    $pdo = $connection->getPdo();

    $formatValue = function ($value) use ($pdo) {
        if ($value === null) {
            return 'NULL';
        }

        if ($value instanceof DateTimeInterface) {
            return "'" . $value->format('Y-m-d H:i:s') . "'";
        }

        if (is_bool($value)) {
            return $value ? '1' : '0';
        }

        if (is_int($value) || is_float($value)) {
            return (string) $value;
        }

        return $pdo->quote((string) $value);
    };

    fwrite($handle, "-- Database backup for {$database}\n");
    fwrite($handle, "-- Generated at " . now()->toDateTimeString() . "\n\n");
    fwrite($handle, "SET FOREIGN_KEY_CHECKS=0;\n\n");

    $tables = $connection->select('SHOW TABLES');
    $tablesColumn = "Tables_in_{$database}";

    foreach ($tables as $tableInfo) {
        $tableArray = (array) $tableInfo;
        $tableName = $tableArray[$tablesColumn] ?? reset($tableArray);

        if (!$tableName) {
            continue;
        }

        $createStatementResult = $connection->select("SHOW CREATE TABLE `{$tableName}`");

        if (empty($createStatementResult)) {
            continue;
        }

        $createStatement = $createStatementResult[0]->{'Create Table'} ?? null;

        if (!$createStatement) {
            continue;
        }

        fwrite($handle, "--\n-- Table structure for `{$tableName}`\n--\n");
        fwrite($handle, "DROP TABLE IF EXISTS `{$tableName}`;\n");
        fwrite($handle, $createStatement . ";\n\n");

        $columnsResult = $connection->select("SHOW COLUMNS FROM `{$tableName}`");
        $columnNames = array_values(array_filter(array_map(
            fn ($column) => $column->Field ?? null,
            $columnsResult
        )));

        if (empty($columnNames)) {
            continue;
        }

        $orderColumn = $columnNames[0];

        $escapedColumns = array_map(
            fn ($column) => '`' . str_replace('`', '``', $column) . '`',
            $columnNames
        );

        $connection->table($tableName)
            ->select('*')
            ->orderBy($orderColumn)
            ->chunk(500, function ($rows) use ($handle, $tableName, $formatValue, $columnNames, $escapedColumns) {
                if ($rows->isEmpty()) {
                    return;
                }

                $insertPrefix = "INSERT INTO `{$tableName}` (" . implode(', ', $escapedColumns) . ") VALUES\n";
                $valueLines = [];

                foreach ($rows as $row) {
                    $rowArray = (array) $row;
                    $rowValues = array_map(
                        fn ($column) => $formatValue($rowArray[$column] ?? null),
                        $columnNames
                    );
                    $valueLines[] = '(' . implode(', ', $rowValues) . ')';
                }

                fwrite($handle, $insertPrefix . implode(",\n", $valueLines) . ";\n\n");
            });
    }

    fwrite($handle, "SET FOREIGN_KEY_CHECKS=1;\n");
    fclose($handle);

    $this->info("สำเร็จ: storage/app/{$relativePath}");

    return Command::SUCCESS;
})->purpose('สำรองข้อมูลฐานข้อมูลเป็นไฟล์ .sql');
