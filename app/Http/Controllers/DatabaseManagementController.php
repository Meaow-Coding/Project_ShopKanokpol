<?php

namespace App\Http\Controllers;

use App\Services\ProductImportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class DatabaseManagementController extends Controller
{
    protected $importService;

    public function __construct(ProductImportService $importService)
    {
        $this->importService = $importService;
    }

    /**
     * แสดงหน้าจัดการฐานข้อมูล
     */
    public function index()
    {
        return Inertia::render('Admin/DatabaseManagement');
    }

    /**
     * Preview ข้อมูลจากไฟล์ Excel
     */
    public function previewExcel(Request $request)
    {
        \Log::info('Preview Excel Request', [
            'has_file' => $request->hasFile('file'),
            'all_input_keys' => array_keys($request->all()),
            'files_keys' => array_keys($request->allFiles()),
            'content_type' => $request->header('Content-Type'),
            'method' => $request->method(),
        ]);

        // ตรวจสอบก่อน validation
        if (!$request->hasFile('file')) {
            \Log::warning('No file in request', [
                'all_data' => $request->all(),
                'files' => $request->allFiles(),
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'ไม่พบไฟล์ที่อัพโหลด กรุณาตรวจสอบว่าได้เลือกไฟล์แล้ว',
            ], 422);
        }

        try {
            $request->validate([
                'file' => 'required|file|mimes:xlsx,xls|max:51200', // 50MB max
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            \Log::error('Preview Excel Validation Error', [
                'errors' => $e->errors(),
            ]);

            $errorMessages = [];
            foreach ($e->errors() as $field => $messages) {
                $errorMessages = array_merge($errorMessages, $messages);
            }

            return response()->json([
                'success' => false,
                'message' => 'ข้อมูลไม่ถูกต้อง: ' . implode(', ', $errorMessages),
                'errors' => $e->errors(),
            ], 422);
        }

        try {
            $file = $request->file('file');
            
            \Log::info('File received', [
                'file_exists' => $file !== null,
                'is_valid' => $file ? $file->isValid() : false,
                'error' => $file ? $file->getError() : null,
                'size' => $file ? $file->getSize() : null,
                'mime' => $file ? $file->getMimeType() : null,
            ]);
            
            if (!$file) {
                \Log::error('No file uploaded', [
                    'request_all' => $request->all(),
                    'request_files' => $request->allFiles(),
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'ไม่พบไฟล์ที่อัพโหลด กรุณาตรวจสอบขนาดไฟล์ (สูงสุด 50MB) และรูปแบบไฟล์ (.xlsx หรือ .xls)',
                ], 422);
            }
            
            if (!$file->isValid()) {
                $errorCode = $file->getError();
                $errorMessages = [
                    UPLOAD_ERR_INI_SIZE => 'ไฟล์มีขนาดใหญ่เกินไป (เกิน upload_max_filesize)',
                    UPLOAD_ERR_FORM_SIZE => 'ไฟล์มีขนาดใหญ่เกินไป (เกิน MAX_FILE_SIZE)',
                    UPLOAD_ERR_PARTIAL => 'ไฟล์อัพโหลดไม่สมบูรณ์',
                    UPLOAD_ERR_NO_FILE => 'ไม่พบไฟล์ที่อัพโหลด',
                    UPLOAD_ERR_NO_TMP_DIR => 'ไม่พบ temporary folder',
                    UPLOAD_ERR_CANT_WRITE => 'ไม่สามารถเขียนไฟล์ได้',
                    UPLOAD_ERR_EXTENSION => 'ไฟล์ถูกปฏิเสธโดย extension',
                ];
                
                return response()->json([
                    'success' => false,
                    'message' => $errorMessages[$errorCode] ?? 'ไฟล์ไม่ถูกต้องหรืออัพโหลดไม่สำเร็จ (Error Code: ' . $errorCode . ')',
                ], 422);
            }

            // สร้าง directory temp ถ้ายังไม่มี
            $tempDir = storage_path('app/temp');
            if (!is_dir($tempDir)) {
                \Log::info('Creating temp directory', ['path' => $tempDir]);
                mkdir($tempDir, 0755, true);
            }

            // ใช้ getRealPath() เพื่อใช้ไฟล์ชั่วคราวที่ PHP สร้างไว้แล้ว
            $tempPath = $file->getRealPath();
            
            \Log::info('File upload info', [
                'original_name' => $file->getClientOriginalName(),
                'temp_path' => $tempPath,
                'temp_exists' => file_exists($tempPath),
                'temp_readable' => is_readable($tempPath),
                'temp_size' => file_exists($tempPath) ? filesize($tempPath) : null,
            ]);

            if (!file_exists($tempPath) || !is_readable($tempPath)) {
                \Log::error('Temp file not accessible', [
                    'temp_path' => $tempPath,
                    'exists' => file_exists($tempPath),
                    'readable' => is_readable($tempPath),
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'ไม่สามารถเข้าถึงไฟล์ที่อัพโหลดได้',
                ], 422);
            }

            $preview = $this->importService->previewExcel($tempPath);

            // ไม่ต้องลบไฟล์ temp เพราะ PHP จะลบให้อัตโนมัติเมื่อ request เสร็จ

            return response()->json([
                'success' => true,
                'data' => $preview,
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            \Log::error('Preview Excel Validation Error', [
                'errors' => $e->errors(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'ข้อมูลไม่ถูกต้อง: ' . implode(', ', $e->validator->errors()->all()),
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Preview Excel Error: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาด: ' . $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Import ข้อมูลสินค้าจาก Excel
     */
    public function importProducts(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:xlsx,xls|max:51200', // 50MB max
        ]);

        try {
            $file = $request->file('file');
            
            // ใช้ getRealPath() เพื่อใช้ไฟล์ชั่วคราวที่ PHP สร้างไว้แล้ว
            $tempPath = $file->getRealPath();

            \Log::info('Import file info', [
                'original_name' => $file->getClientOriginalName(),
                'temp_path' => $tempPath,
                'temp_exists' => file_exists($tempPath),
                'temp_readable' => is_readable($tempPath),
            ]);

            if (!file_exists($tempPath) || !is_readable($tempPath)) {
                \Log::error('Temp file not accessible for import', [
                    'temp_path' => $tempPath,
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'ไม่สามารถเข้าถึงไฟล์ที่อัพโหลดได้',
                ], 422);
            }

            // สร้าง backup อัตโนมัติ
            $backupFilename = 'product_auto_backup_' . date('Ymd_His') . '.sql';
            $this->importService->backupProductTable($backupFilename);

            // Import ข้อมูล
            $result = $this->importService->importProducts($tempPath, $backupFilename);

            // ไม่ต้องลบไฟล์ temp เพราะ PHP จะลบให้อัตโนมัติเมื่อ request เสร็จ

            return response()->json([
                'success' => true,
                'message' => 'อัพเดทข้อมูลสำเร็จ',
                'data' => $result,
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            \Log::error('Import Validation Error', [
                'errors' => $e->errors(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'ข้อมูลไม่ถูกต้อง: ' . implode(', ', $e->validator->errors()->all()),
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Import Error: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาด: ' . $e->getMessage(),
            ], 422);
        }
    }

    /**
     * สำรองข้อมูล table product
     */
    public function backupProductTable(Request $request)
    {
        try {
            $filename = $request->input('filename', 'product_backup_' . date('Ymd_His') . '.sql');
            
            $filePath = $this->importService->backupProductTable($filename);
            $relativePath = str_replace(storage_path('app/'), '', $filePath);

            return response()->json([
                'success' => true,
                'message' => 'สำรองข้อมูลสำเร็จ',
                'file_path' => $relativePath,
                'download_url' => route('database-management.download-backup', ['file' => $filename]),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * สำรองฐานข้อมูลทั้งหมด
     */
    public function backupFullDatabase(Request $request)
    {
        \Log::info('Backup full database request', [
            'request_data' => $request->all(),
        ]);

        try {
            $request->validate([
                'database_name' => 'required|string',
            ]);

            $dbName = $request->input('database_name');
            $filename = $request->input('filename', 'full_backup_' . date('Ymd_His') . '.sql');
            
            \Log::info('Starting full database backup', [
                'database' => $dbName,
                'filename' => $filename,
            ]);

            $filePath = $this->importService->backupFullDatabase($dbName, $filename);
            $relativePath = str_replace(storage_path('app/'), '', $filePath);

            \Log::info('Backup completed successfully', [
                'file_path' => $filePath,
                'relative_path' => $relativePath,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'สำรองฐานข้อมูลสำเร็จ',
                'file_path' => $relativePath,
                'download_url' => route('database-management.download-backup', ['file' => $filename]),
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            \Log::error('Backup validation error', [
                'errors' => $e->errors(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'ข้อมูลไม่ถูกต้อง: ' . implode(', ', $e->validator->errors()->all()),
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Backup full database error: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาด: ' . $e->getMessage(),
            ], 422);
        }
    }

    /**
     * ดาวน์โหลดไฟล์ backup
     */
    public function downloadBackup($file)
    {
        $filePath = storage_path('app/backups/' . $file);

        if (!file_exists($filePath)) {
            abort(404, 'ไฟล์ไม่พบ');
        }

        return response()->download($filePath);
    }
}
