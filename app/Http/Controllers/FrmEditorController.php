<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use App\Models\FrmObjectConditionalAttribute;

class FrmEditorController extends Controller
{
    public function index()
    {
        return Inertia::render('Admin/FrmEditor');
    }

    public function parse(Request $request)
    {
        Log::info('FRM Parse: Request received');
        
        try {
            $request->validate([
                'file' => [
                    'required',
                    'file',
                    'max:10240', // 10MB max
                    function ($attribute, $value, $fail) {
                        $extension = strtolower($value->getClientOriginalExtension());
                        if ($extension !== 'frm') {
                            $fail('กรุณาเลือกไฟล์ .FRM เท่านั้น');
                        }
                    },
                ],
            ]);

            $file = $request->file('file');
            
            if (!$file || !$file->isValid()) {
                return response()->json(['success' => false, 'message' => 'ไฟล์ไม่ถูกต้อง'], 400);
            }

            $content = file_get_contents($file->getRealPath());
            
            if ($content === false) {
                return response()->json(['success' => false, 'message' => 'ไม่สามารถอ่านไฟล์ได้'], 400);
            }

            // บันทึกไฟล์ไปที่ storage/app/frm_exports/ เพื่อใช้ในการบันทึกทับภายหลัง
            $originalFileName = $file->getClientOriginalName();
            $outputPath = storage_path('app/frm_exports');
            if (!file_exists($outputPath)) {
                mkdir($outputPath, 0755, true);
            }
            
            $originalFilePath = $outputPath . '/' . $originalFileName;
            file_put_contents($originalFilePath, $content);
            
            Log::info('FRM Parse: File saved', ['path' => $originalFilePath]);

            // Parse FRM file with new logic
            $parsed = $this->parseFrmFile($content);

            return response()->json([
                'success' => true,
                'data' => $parsed,
                'originalFilePath' => $originalFilePath, // ส่ง path กลับไปให้ frontend
                'originalFileName' => $originalFileName
            ]);
        } catch (\Exception $e) {
            Log::error('FRM Parse Error: ' . $e->getMessage(), ['trace' => $e->getTraceAsString()]);
            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาดในการอ่านไฟล์: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function saveAs(Request $request)
    {
        Log::info('FRM Save As: Request received');
        
        try {
            $request->validate([
                'fileName' => 'required|string|max:255',
                'langth' => 'required|string|max:255',
                'langen' => 'required|string|max:255',
                'comment' => 'nullable|string',
                'frmData' => 'required|array',
                'bandHeights' => 'required|array',
                'detailRowHeight' => 'required|numeric'
            ]);

            $fileName = $request->input('fileName');
            $langth = $request->input('langth');
            $langen = $request->input('langen');
            $comment = $request->input('comment', '');
            $frmData = $request->input('frmData');
            $bandHeights = $request->input('bandHeights');
            $detailRowHeight = $request->input('detailRowHeight');

            // Generate FRM content
            // ถ้ามี originalFileName ใน request ให้ส่งไปด้วย เพื่อ query conditional attributes
            $originalFileName = $request->input('originalFileName');
            $frmContent = $this->generateFrmContent([
                'fileName' => $fileName,
                'langth' => $langth,
                'langen' => $langen,
                'comment' => $comment,
                'frmData' => $frmData,
                'bandHeights' => $bandHeights,
                'detailRowHeight' => $detailRowHeight,
                'originalFileName' => $originalFileName // ส่งชื่อไฟล์เดิมไปเพื่อ query conditional attributes (ถ้ามี)
            ]);

            // Save to file
            $outputPath = storage_path('app/frm_exports');
            if (!file_exists($outputPath)) {
                mkdir($outputPath, 0755, true);
            }

            $filePath = $outputPath . '/' . $fileName . '.FRM';
            file_put_contents($filePath, $frmContent);

            Log::info('FRM Save As: File saved successfully', ['path' => $filePath]);

            $response = [
                'success' => true,
                'filePath' => $filePath,
                'message' => 'บันทึกไฟล์สำเร็จ',
            ];
            if ($request->boolean('return_content')) {
                $response['content_base64'] = base64_encode($frmContent);
                $response['downloadFileName'] = $fileName . '.FRM';
            }
            return response()->json($response);
        } catch (\Exception $e) {
            Log::error('FRM Save As Error: ' . $e->getMessage(), ['trace' => $e->getTraceAsString()]);
            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาดในการบันทึกไฟล์: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function saveOverOriginal(Request $request)
    {
        Log::info('FRM Save Over Original: Request received');
        
        try {
            $request->validate([
                'originalFilePath' => 'required|string',
                'frmData' => 'required|array',
                'bandHeights' => 'required|array',
                'detailRowHeight' => 'required|numeric'
            ]);

            $originalFilePath = $request->input('originalFilePath');
            $frmData = $request->input('frmData');
            $bandHeights = $request->input('bandHeights');
            $detailRowHeight = $request->input('detailRowHeight');

            // Debug: Log received data
            Log::info('FRM Save Over Original: Received data', [
                'originalFilePath' => $originalFilePath,
                'frmData_keys' => isset($frmData['bands']) ? array_keys($frmData['bands']) : [],
                'frmData_bands' => isset($frmData['bands']) ? array_map(function($band) {
                    return [
                        'height' => $band['height'] ?? 0,
                        'objects_count' => isset($band['objects']) ? count($band['objects']) : 0
                    ];
                }, $frmData['bands']) : [],
                'bandHeights' => $bandHeights,
                'detailRowHeight' => $detailRowHeight
            ]);

            // ตรวจสอบว่าไฟล์เดิมมีอยู่จริง
            if (!file_exists($originalFilePath)) {
                return response()->json([
                    'success' => false,
                    'message' => 'ไม่พบไฟล์เดิม: ' . $originalFilePath
                ], 404);
            }

            // อ่านไฟล์เดิมเพื่อเก็บ metadata
            $originalContent = file_get_contents($originalFilePath);
            if ($originalContent === false) {
                return response()->json([
                    'success' => false,
                    'message' => 'ไม่สามารถอ่านไฟล์เดิมได้'
                ], 400);
            }

            // Parse ไฟล์เดิมเพื่อเก็บ metadata และ sections
            $originalParsed = $this->parseFrmFile($originalContent);
            $originalSections = $originalParsed['metadata']['originalSections'] ?? [];
            
            // ใช้ metadata จากไฟล์เดิม
            $metadata = $originalParsed['metadata'];
            $fileName = basename($originalFilePath, '.FRM');
            $langth = $metadata['name'] ?? $fileName;
            $langen = $metadata['name'] ?? $fileName;
            $comment = $metadata['comment'] ?? '';

            // สร้าง backup ก่อน
            $backupPath = $this->createBackup($originalFilePath);
            if (!$backupPath) {
                return response()->json([
                    'success' => false,
                    'message' => 'ไม่สามารถสร้าง backup ได้'
                ], 500);
            }

            // ดึง conditional attributes จากฐานข้อมูล (ใช้ชื่อไฟล์ที่ถูกต้อง)
            $originalFileName = basename($originalFilePath, '.FRM');
            $originalFileNameWithExt = $originalFileName . '.FRM';
            
            // Generate FRM content ใหม่ (ใช้ metadata จากไฟล์เดิม แต่ objects จากโปรแกรม)
            $frmContent = $this->generateFrmContent([
                'fileName' => $fileName,
                'langth' => $langth,
                'langen' => $langen,
                'comment' => $comment,
                'frmData' => $frmData,
                'bandHeights' => $bandHeights,
                'detailRowHeight' => $detailRowHeight,
                'originalFileName' => $originalFileNameWithExt // ส่งชื่อไฟล์ไปเพื่อ query conditional attributes
            ]);

            // บันทึกทับไฟล์เดิม
            file_put_contents($originalFilePath, $frmContent);

            Log::info('FRM Save Over Original: File saved successfully', [
                'originalPath' => $originalFilePath,
                'backupPath' => $backupPath
            ]);

            return response()->json([
                'success' => true,
                'filePath' => $originalFilePath,
                'backupPath' => $backupPath,
                'message' => 'บันทึกไฟล์สำเร็จ (Backup: ' . basename($backupPath) . ')'
            ]);
        } catch (\Exception $e) {
            Log::error('FRM Save Over Original Error: ' . $e->getMessage(), ['trace' => $e->getTraceAsString()]);
            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาดในการบันทึกไฟล์: ' . $e->getMessage(),
            ], 500);
        }
    }

    private function createBackup($filePath)
    {
        try {
            $backupBasePath = storage_path('app/frm_backups');
            if (!file_exists($backupBasePath)) {
                mkdir($backupBasePath, 0755, true);
            }

            // สร้างโฟลเดอร์ตามวันที่/เวลา
            $timestamp = date('Y-m-d_H-i-s');
            $backupDir = $backupBasePath . '/' . $timestamp;
            if (!file_exists($backupDir)) {
                mkdir($backupDir, 0755, true);
            }

            // คัดลอกไฟล์ไป backup
            $fileName = basename($filePath);
            $backupPath = $backupDir . '/' . $fileName;
            
            if (!copy($filePath, $backupPath)) {
                Log::error('Failed to create backup', ['source' => $filePath, 'dest' => $backupPath]);
                return false;
            }

            Log::info('Backup created successfully', ['backupPath' => $backupPath]);
            return $backupPath;
        } catch (\Exception $e) {
            Log::error('Backup creation error: ' . $e->getMessage());
            return false;
        }
    }

    private function generateFrmContent($data)
    {
        $fileName = $data['fileName'];
        $langth = $data['langth'];
        $langen = $data['langen'];
        $comment = $data['comment'] ?? '';
        $frmData = $data['frmData'];
        $bandHeights = $data['bandHeights'];
        $detailRowHeight = $data['detailRowHeight'];
        $originalFileName = $data['originalFileName'] ?? null; // ชื่อไฟล์เดิมสำหรับ query conditional attributes
        
        $originalSections = $frmData['metadata']['originalSections'] ?? [];
        $metadata = $frmData['metadata'] ?? [];
        
        // ดึง conditional attributes จากฐานข้อมูล (ถ้ามีชื่อไฟล์)
        // ลองหาชื่อไฟล์หลายรูปแบบ เพราะฐานข้อมูลอาจเก็บชื่อไฟล์ที่ต่างกันเล็กน้อย
        $conditionalAttributesMap = [];
        if ($originalFileName) {
            // ลองค้นหาด้วยชื่อไฟล์ที่ส่งมา (มี .FRM)
            $conditionalAttributes = FrmObjectConditionalAttribute::where('frm_file_name', $originalFileName)->get();
            
            // ถ้าไม่เจอ ลองค้นหาด้วยชื่อไฟล์ที่ไม่มี .FRM
            if ($conditionalAttributes->isEmpty()) {
                $fileNameWithoutExt = pathinfo($originalFileName, PATHINFO_FILENAME);
                $conditionalAttributes = FrmObjectConditionalAttribute::where('frm_file_name', 'like', $fileNameWithoutExt . '%')->get();
            }
            
            // ถ้ายังไม่เจอ ลองค้นหาด้วยชื่อไฟล์ที่ตรงกับชื่อไฟล์ที่ parse ได้ (จาก metadata)
            if ($conditionalAttributes->isEmpty() && isset($metadata['originalFileName'])) {
                $conditionalAttributes = FrmObjectConditionalAttribute::where('frm_file_name', $metadata['originalFileName'])->get();
            }
            
            // Group by: band_name_object_name เพื่อง่ายต่อการค้นหา
            $groupedAttributes = $conditionalAttributes->groupBy(function ($item) {
                return strtolower($item->band_name) . '_' . $item->object_name;
            });
            
            // แปลงเป็น map: ['band_name_object_name' => ['attribute_name' => 'attribute_value', ...]]
            foreach ($groupedAttributes as $key => $items) {
                $conditionalAttributesMap[$key] = [];
                foreach ($items as $item) {
                    $conditionalAttributesMap[$key][$item->attribute_name] = $item->attribute_value;
                }
            }
            
            Log::info('Loaded conditional attributes', [
                'originalFileName' => $originalFileName,
                'found_records' => $conditionalAttributes->count(),
                'total_groups' => count($conditionalAttributesMap),
                'map_keys' => array_keys($conditionalAttributesMap)
            ]);
        }
        
        // ใช้ค่า band heights เดิมจาก metadata ถ้าค่าที่ส่งมาเหมือนกับค่าเดิม (ไม่ได้แก้ไขจริงๆ)
        // หรือถ้าไม่ได้ส่งค่ามา ให้ใช้ค่าจาก metadata
        $originalHeaderHeight = $metadata['originalHeaderHeight'] ?? $metadata['headerHeight'] ?? 0;
        $originalFooterHeight = $metadata['originalFooterHeight'] ?? $metadata['footerHeight'] ?? 0;
        $originalDetailHeight = $metadata['originalDetailHeight'] ?? $metadata['detailHeight'] ?? 500;
        
        // ตรวจสอบว่าค่าที่ส่งมาแตกต่างจากค่าเดิมหรือไม่ (ถ้าไม่แตกต่าง ให้ใช้ค่าเดิม)
        // ใช้ tolerance เล็กน้อย (5 units) เพื่อหลีกเลี่ยงปัญหา floating point
        $headerHeight = (abs($bandHeights['header'] - $originalHeaderHeight) < 5) 
            ? $originalHeaderHeight 
            : $bandHeights['header'];
        $footerHeight = (abs($bandHeights['footer'] - $originalFooterHeight) < 5) 
            ? $originalFooterHeight 
            : $bandHeights['footer'];
        // detailHeight = band height (ใช้จาก bandHeights['detail'] ไม่ใช่ detailRowHeight)
        // detailRowHeight = spacing between rows (เก็บไว้ใน metadata แต่ไม่ใช้ใน detail(height=...))
        $detailHeight = (abs($bandHeights['detail'] - $originalDetailHeight) < 5) 
            ? $originalDetailHeight 
            : $bandHeights['detail'];
        
        // ===== 1. Header Section =====
        $content = "<SYNTAX>\n";
        $content .= "<Header>\n";
        $content .= "<Vertion>9</Vertion>\n";
        $content .= "</Header>\n";
        $content .= "<fconfig>\n";
        $content .= "<type>FORM</type><formtype>Y</formtype><group>\n";
        $content .= "<langth>Exclude VAT</langth>\n";
        $content .= "<langen>Exclude VAT</langen>\n";
        $content .= "<langch>CHExclude VAT</langch>\n";
        $content .= "</group><name>\n";
        $content .= "<langth>{$langth}</langth>\n";
        $content .= "<langen>{$langen}</langen>\n";
        $content .= "<langch>CH{$fileName}</langch>\n";
        $content .= "<originalform>{$fileName}.FRM</originalform>\n";
        // ใช้ชื่อ datawindow จากไฟล์เดิม หรือ fallback เป็น dw_{fileName}
        $dwName = $originalSections['datawindowName'] ?? $frmData['metadata']['datawindowName'] ?? "dw_{$fileName}";
        // ⚠️ สำคัญ: ทุกอย่างต้องอยู่ในบรรทัดเดียวกัน (ตามต้นฉบับ)
        $content .= "</name><datawindow>{$dwName}</datawindow><comment>{$comment}</comment><top>500</top><bottom>500</bottom><left>500</left><right>300</right><zoom>100</zoom>\n";
        
        // ===== 2. Using Section (เก็บเดิม รวม spacing) =====
        $content .= "<using>\n"; // ต้องมี newline หลัง <using>
        if (!empty($originalSections['using'])) {
            $content .= $originalSections['using']; // Already includes newlines
        }
        // ใช้ format ของ </using> จากไฟล์เดิม (มี newline หรือไม่)
        $usingSuffix = $originalSections['usingSuffix'] ?? "\n";
        $content .= "</using>" . $usingSuffix;
        $content .= "</fconfig>\n";
        
        // ===== 3. DataWindow Section =====
        // ใช้ชื่อ datawindow จากไฟล์เดิม หรือ fallback เป็น dw_{fileName}
        $dwName = $originalSections['datawindowName'] ?? $frmData['metadata']['datawindowName'] ?? "dw_{$fileName}";
        $content .= "<dw>\$PBExportHeader\${$dwName}.srd\n";
        
        // Release
        $release = $originalSections['release'] ?? '12.5';
        $content .= "release {$release};\n";
        
        // DataWindow attributes
        $dwAttrs = $originalSections['datawindowAttrs'] ?? 'units=3 timer_interval=0 color=12632256 processing=0 HTMLDW=no print.orientation=0';
        $content .= "datawindow({$dwAttrs} )\n";
        
        // ===== 4. Band Definitions =====
        // ใช้ค่าที่คำนวณแล้ว (ใช้ค่าเดิมถ้าไม่ได้แก้ไขจริงๆ)
        $content .= "header(height={$headerHeight} color=\"536870912\" transparency=\"0\" gradient.color=\"8421504\" gradient.transparency=\"0\" gradient.angle=\"0\" brushmode=\"0\" gradient.repetition.mode=\"0\" gradient.repetition.count=\"0\" gradient.repetition.length=\"100\" gradient.focus=\"0\" gradient.scale=\"100\" gradient.spread=\"100\" )\n";
        
        $content .= "summary(height=0 color=\"536870912\" transparency=\"0\" gradient.color=\"8421504\" gradient.transparency=\"0\" gradient.angle=\"0\" brushmode=\"0\" gradient.repetition.mode=\"0\" gradient.repetition.count=\"0\" gradient.repetition.length=\"100\" gradient.focus=\"0\" gradient.scale=\"100\" gradient.spread=\"100\" )\n";
        
        $content .= "footer(height={$footerHeight} color=\"536870912\" transparency=\"0\" gradient.color=\"8421504\" gradient.transparency=\"0\" gradient.angle=\"0\" brushmode=\"0\" gradient.repetition.mode=\"0\" gradient.repetition.count=\"0\" gradient.repetition.length=\"100\" gradient.focus=\"0\" gradient.scale=\"100\" gradient.spread=\"100\" )\n";
        
        $content .= "detail(height={$detailHeight} color=\"536870912\" transparency=\"0\" gradient.color=\"8421504\" gradient.transparency=\"0\" gradient.angle=\"0\" brushmode=\"0\" gradient.repetition.mode=\"0\" gradient.repetition.count=\"0\" gradient.repetition.length=\"100\" gradient.focus=\"0\" gradient.scale=\"100\" gradient.spread=\"100\" height.autosize=yes )\n";
        
        // ===== 5. Table Section (เก็บเดิม รวม spacing) =====
        if (!empty($originalSections['tableColumns'])) {
            $content .= "table(" . $originalSections['tableColumns'];
            
            if (!empty($originalSections['retrieve'])) {
                // เพิ่ม space หลัง ) และหลัง retrieve=" ตามต้นฉบับ
                $content .= " retrieve=\"" . $originalSections['retrieve'] . "\"";
                
                // ใช้ whitespace หลัง " ของ retrieve จากไฟล์เดิม (ถ้ามี)
                $retrieveSuffix = $originalSections['retrieveSuffix'] ?? '';
                $content .= $retrieveSuffix;
                
                if (!empty($originalSections['filter'])) {
                    // ใช้ space หน้า filter= จากไฟล์เดิม (ถ้ามี) หรือไม่มี space
                    $filterPrefix = $originalSections['filterPrefix'] ?? '';
                    $content .= $filterPrefix . "filter=\"" . $originalSections['filter'] . "\"";
                    // ใช้ space หลัง " ของ filter value จากไฟล์เดิม (ถ้ามี)
                    $filterSuffix = $originalSections['filterSuffix'] ?? '';
                    $content .= $filterSuffix;
                }
                if (!empty($originalSections['arguments'])) {
                    $content .= "arguments=(" . $originalSections['arguments'] . ")";
                }
                if (!empty($originalSections['sort'])) {
                    $content .= "  sort=\"" . $originalSections['sort'] . " \"";
                }
            }
            $content .= " )\n";
        }
        
        // ===== 6. Objects (สร้างใหม่จาก frmData) =====
        $bands = $frmData['bands'] ?? [];
        $bandOrder = ['header', 'detail', 'summary', 'footer', 'foreground'];
        
        // Debug: Log bands data
        Log::info('Generating Objects', [
            'bands_keys' => array_keys($bands),
            'bands_data' => array_map(function($band) {
                return [
                    'height' => $band['height'] ?? 0,
                    'objects_count' => isset($band['objects']) ? count($band['objects']) : 0
                ];
            }, $bands)
        ]);
        
        $totalObjects = 0;
        foreach ($bandOrder as $bandName) {
            if (!isset($bands[$bandName]) || empty($bands[$bandName]['objects'])) {
                continue;
            }
            
            $bandObjects = $bands[$bandName]['objects'];
            Log::info("Processing band: {$bandName}", ['objects_count' => count($bandObjects)]);
            
            foreach ($bandObjects as $obj) {
                // หา conditional attributes สำหรับ object นี้ (ถ้ามี)
                // เปรียบเทียบ object name กับต้นฉบับ (ในฐานข้อมูล)
                $objectName = $obj['name'] ?? '';
                $conditionalKey = strtolower($bandName) . '_' . $objectName;
                $conditionalAttrs = $conditionalAttributesMap[$conditionalKey] ?? [];
                
                // Log สำหรับ debug
                if (!empty($conditionalAttrs)) {
                    Log::debug("Found conditional attributes for object", [
                        'band' => $bandName,
                        'object_name' => $objectName,
                        'conditional_key' => $conditionalKey,
                        'attributes' => array_keys($conditionalAttrs),
                        'current_fontSize' => $obj['fontSize'] ?? null
                    ]);
                }
                
                // ส่ง conditional attributes (แต่ไม่รวม font.height เพราะ font.height ไม่เกี่ยวกับ conditional attributes)
                $filteredConditionalAttrs = $conditionalAttrs;
                unset($filteredConditionalAttrs['font.height']); // ลบ font.height ออกจาก conditional attributes
                
                $objString = $this->generateObjectString($obj, $bandName, $filteredConditionalAttrs);
                if ($objString) {
                    $content .= $objString;
                    $totalObjects++;
                } else {
                    Log::warning("Failed to generate object string", ['obj' => $obj, 'band' => $bandName]);
                }
            }
        }
        
        Log::info("Total objects generated: {$totalObjects}");
        
        // ===== 7. Footer Declarations =====
        if (!empty($originalSections['footerDeclarations'])) {
            foreach ($originalSections['footerDeclarations'] as $declaration) {
                // ตรวจสอบว่าเป็น xhtmlgen() cssgen(...) ที่อยู่ในบรรทัดเดียวกันหรือไม่
                if (preg_match('/xhtmlgen\s*\([^)]*\)\s+cssgen\s*\([^)]*\)/', $declaration)) {
                    $content .= $declaration . "\n";
                } else {
                    $content .= $declaration . "\n";
                }
            }
        } else {
            // Default footer declarations
            $content .= "htmltable(border=\"1\" )\n";
            $content .= "htmlgen(clientevents=\"1\" clientvalidation=\"1\" clientcomputedfields=\"1\" clientformatting=\"0\" clientscriptable=\"0\" generatejavascript=\"1\" encodeselflinkargs=\"1\" netscapelayers=\"0\" pagingmethod=0 generatedddwframes=\"1\" )\n";
            $content .= "xhtmlgen() cssgen(sessionspecific=\"0\" )\n";
            $content .= "xmlgen(inline=\"0\" )\n";
            $content .= "xsltgen()\n";
            $content .= "jsgen()\n";
            $content .= "export.xml(headgroups=\"1\" includewhitespace=\"0\" metadatatype=0 savemetadata=0 )\n";
            $content .= "import.xml()\n";
            $content .= "export.pdf(method=0 distill.custompostscript=\"0\" xslfop.print=\"0\" )\n";
            $content .= "export.xhtml()\n";
        }
        
        $content .= "</dw>\n";
        $content .= "</SYNTAX>\n";
        $content .= "<byitem>FALSE</byitem>\n";
        
        return $content;
    }

    private function generateObjectString($obj, $band, $conditionalAttrs = [])
    {
        $type = $obj['type'] ?? 'text';
        $name = $obj['name'] ?? ($type . '_1');
        
        // Debug: Log object type and conditional attributes
        Log::debug("Generating object string", [
            'type' => $type,
            'band' => $band,
            'name' => $name,
            'has_conditional_attrs' => !empty($conditionalAttrs),
            'conditional_attrs' => array_keys($conditionalAttrs),
            'current_fontSize' => $obj['fontSize'] ?? null
        ]);
        
        if ($type === 'text') {
            $text = $obj['text'] ?? '';
            // Escape for FRM format
            $text = str_replace('"', '~"', $text); // Escape quotes
            $text = str_replace("\r", "", $text); // Remove carriage returns
            // Keep actual newlines - DON'T replace with ~n
            
            $x = round($obj['x'] ?? 0);
            $y = round($obj['y'] ?? 0);
            $width = round($obj['width'] ?? 100);
            $height = round($obj['height'] ?? 50);
            // fontSize เก็บเป็นค่าบวก (เช่น 12) แปลงเป็นค่าติดลบเมื่อ generate FRM file
            $fontSize = abs(round($obj['fontSize'] ?? 10));
            $alignment = $obj['alignment'] ?? 0;
            $visible = $obj['visible'] ?? '1';
            $fontFace = $obj['fontFace'] ?? 'CordiaUPC';
            $fontWeight = $obj['fontWeight'] ?? '400';
            
            // Use original values or fallback to default values from real FRM files
            $gradientColor = $obj['gradientColor'] ?? '0';
            $tooltipBackcolor = $obj['tooltipBackcolor'] ?? '16777215';
            $tooltipTextcolor = $obj['tooltipTextcolor'] ?? '0';
            
            // ตรวจสอบ conditional attributes (font.height ไม่เกี่ยวกับ conditional attributes)
            $alignment = $conditionalAttrs['alignment'] ?? $alignment;
            $text = $conditionalAttrs['text'] ?? $text;
            $visible = $conditionalAttrs['visible'] ?? $visible;
            $fontFace = $conditionalAttrs['font.face'] ?? $conditionalAttrs['fontFace'] ?? $fontFace;
            $fontWeight = $conditionalAttrs['font.weight'] ?? $conditionalAttrs['fontWeight'] ?? $fontWeight;
            
            // font.height ไม่เกี่ยวกับ conditional attributes - ใช้ค่าจาก fontSize ที่แก้ไข (แปลงเป็นค่าติดลบ)
            $fontSizeStr = "-{$fontSize}";
            
            // Build attribute string - ต้อง escape quotes ในค่า conditional attributes ด้วย
            $textEscaped = str_replace('"', '~"', $text);
            $fontFaceEscaped = str_replace('"', '~"', $fontFace);
            
            // ตรวจสอบว่ามี conditional attributes ที่ต้องเพิ่มนอกเหนือจาก attribute หลักหรือไม่
            $additionalConditionalAttrs = [];
            foreach ($conditionalAttrs as $attrName => $attrValue) {
                // Skip attributes ที่แก้ไขไปแล้ว
                if (in_array($attrName, ['alignment', 'text', 'visible', 'font.face', 'fontFace', 'font.height', 'font.weight', 'fontWeight'])) {
                    continue;
                }
                // เพิ่ม conditional attribute อื่นๆ (เช่น font.strikethrough)
                $additionalConditionalAttrs[$attrName] = $attrValue;
            }
            
            // Build object string - ใส่ conditional attributes เพิ่มเติมก่อน font.family
            $objString = "text(band={$band} alignment=\"{$alignment}\" text=\"{$textEscaped}\" border=\"0\" color=\"0\" x=\"{$x}\" y=\"{$y}\" height=\"{$height}\" width=\"{$width}\" html.valueishtml=\"0\"  name={$name} visible=\"{$visible}\"  font.face=\"{$fontFaceEscaped}\" font.height=\"{$fontSizeStr}\" font.weight=\"{$fontWeight}\"";
            
            // เพิ่ม conditional attributes อื่นๆ ก่อน font.family
            if (!empty($additionalConditionalAttrs)) {
                foreach ($additionalConditionalAttrs as $attrName => $attrValue) {
                    // Escape quotes ในค่า attribute
                    $attrValueEscaped = str_replace('"', '~"', $attrValue);
                    $objString .= " {$attrName}=\"{$attrValueEscaped}\"";
                }
            }
            
            // เพิ่ม attributes ที่เหลือ
            $objString .= "  font.family=\"2\" font.pitch=\"2\" font.charset=\"0\" background.mode=\"1\" background.color=\"536870912\" background.transparency=\"0\" background.gradient.color=\"{$gradientColor}\" background.gradient.transparency=\"0\" background.gradient.angle=\"0\" background.brushmode=\"0\" background.gradient.repetition.mode=\"0\" background.gradient.repetition.count=\"0\" background.gradient.repetition.length=\"100\" background.gradient.focus=\"0\" background.gradient.scale=\"100\" background.gradient.spread=\"100\" tooltip.backcolor=\"{$tooltipBackcolor}\" tooltip.delay.initial=\"0\" tooltip.delay.visible=\"32000\" tooltip.enabled=\"0\" tooltip.hasclosebutton=\"0\" tooltip.icon=\"0\" tooltip.isbubble=\"0\" tooltip.maxwidth=\"0\" tooltip.textcolor=\"{$tooltipTextcolor}\" tooltip.transparency=\"0\" transparency=\"0\" )\n";
            
            return $objString;
            
        } elseif ($type === 'line') {
            $x1 = round($obj['x1'] ?? 0);
            $y1 = round($obj['y1'] ?? 0);
            $x2 = round($obj['x2'] ?? 100);
            $y2 = round($obj['y2'] ?? 0);
            $penWidth = round($obj['strokeWidth'] ?? 26);
            $visible = $obj['visible'] ?? '1';
            
            // Use original values or fallback to default values from real FRM files
            $gradientColor = $obj['gradientColor'] ?? '0';
            $tooltipBackcolor = $obj['tooltipBackcolor'] ?? '16777215';
            $tooltipTextcolor = $obj['tooltipTextcolor'] ?? '0';
            
            // ตรวจสอบ conditional attributes
            $visible = $conditionalAttrs['visible'] ?? $visible;
            $penWidth = isset($conditionalAttrs['pen.width']) ? round($conditionalAttrs['pen.width']) : $penWidth;
            
            $objString = "line(band={$band} x1=\"{$x1}\" y1=\"{$y1}\" x2=\"{$x2}\" y2=\"{$y2}\"  name={$name} visible=\"{$visible}\" pen.style=\"0\" pen.width=\"{$penWidth}\" pen.color=\"0\"  background.mode=\"2\" background.color=\"0\" background.transparency=\"0\" background.gradient.color=\"{$gradientColor}\" background.gradient.transparency=\"0\" background.gradient.angle=\"0\" background.brushmode=\"0\" background.gradient.repetition.mode=\"0\" background.gradient.repetition.count=\"0\" background.gradient.repetition.length=\"100\" background.gradient.focus=\"0\" background.gradient.scale=\"100\" background.gradient.spread=\"100\" tooltip.backcolor=\"{$tooltipBackcolor}\" tooltip.delay.initial=\"0\" tooltip.delay.visible=\"32000\" tooltip.enabled=\"0\" tooltip.hasclosebutton=\"0\" tooltip.icon=\"0\" tooltip.isbubble=\"0\" tooltip.maxwidth=\"0\" tooltip.textcolor=\"{$tooltipTextcolor}\" tooltip.transparency=\"0\" )\n";
            
            // เพิ่ม conditional attributes อื่นๆ
            $additionalConditionalAttrs = [];
            foreach ($conditionalAttrs as $attrName => $attrValue) {
                if (!in_array($attrName, ['visible', 'pen.width'])) {
                    $additionalConditionalAttrs[$attrName] = $attrValue;
                }
            }
            
            if (!empty($additionalConditionalAttrs)) {
                $conditionalAttrsString = '';
                foreach ($additionalConditionalAttrs as $attrName => $attrValue) {
                    $attrValueEscaped = str_replace('"', '~"', $attrValue);
                    $conditionalAttrsString .= " {$attrName}=\"{$attrValueEscaped}\"";
                }
                $objString = str_replace('tooltip.backcolor=', $conditionalAttrsString . ' tooltip.backcolor=', $objString);
            }
            
            return $objString;
            
        } elseif ($type === 'compute') {
            $expression = $obj['expression'] ?? '';
            // Escape for FRM format
            $expression = str_replace('"', '~"', $expression);
            $x = round($obj['x'] ?? 0);
            $y = round($obj['y'] ?? 0);
            $width = round($obj['width'] ?? 100);
            $height = round($obj['height'] ?? 50);
            // fontSize เก็บเป็นค่าบวก (เช่น 12) แปลงเป็นค่าติดลบเมื่อ generate FRM file
            $fontSize = abs(round($obj['fontSize'] ?? 10));
            $alignment = $obj['alignment'] ?? 0;
            $visible = $obj['visible'] ?? '1';
            $fontFace = $obj['fontFace'] ?? 'CordiaUPC';
            $fontWeight = $obj['fontWeight'] ?? '400';
            $format = $obj['format'] ?? '[GENERAL]';
            
            // Use original values or fallback to default values from real FRM files
            $gradientColor = $obj['gradientColor'] ?? '0';
            $tooltipBackcolor = $obj['tooltipBackcolor'] ?? '16777215';
            $tooltipTextcolor = $obj['tooltipTextcolor'] ?? '0';
            
            // ตรวจสอบ conditional attributes (font.height ไม่เกี่ยวกับ conditional attributes)
            $expression = $conditionalAttrs['expression'] ?? $expression;
            $alignment = $conditionalAttrs['alignment'] ?? $alignment;
            $visible = $conditionalAttrs['visible'] ?? $visible;
            $fontFace = $conditionalAttrs['font.face'] ?? $conditionalAttrs['fontFace'] ?? $fontFace;
            $fontWeight = $conditionalAttrs['font.weight'] ?? $conditionalAttrs['fontWeight'] ?? $fontWeight;
            $format = $conditionalAttrs['format'] ?? $format;
            
            // font.height ไม่เกี่ยวกับ conditional attributes - ใช้ค่าจาก fontSize ที่แก้ไข (แปลงเป็นค่าติดลบ)
            $fontSizeStr = "-{$fontSize}";
            
            // Escape values
            $expressionEscaped = str_replace('"', '~"', $expression);
            $fontFaceEscaped = str_replace('"', '~"', $fontFace);
            $formatEscaped = str_replace('"', '~"', $format);
            
            // ตรวจสอบ conditional attributes เพิ่มเติม (font.height ไม่เกี่ยวกับ conditional attributes)
            $additionalConditionalAttrs = [];
            foreach ($conditionalAttrs as $attrName => $attrValue) {
                if (!in_array($attrName, ['expression', 'alignment', 'visible', 'font.face', 'fontFace', 'font.weight', 'fontWeight', 'format'])) {
                    $additionalConditionalAttrs[$attrName] = $attrValue;
                }
            }
            
            // Build object string
            $objString = "compute(band={$band} alignment=\"{$alignment}\" expression=\" {$expressionEscaped} \"border=\"0\" color=\"33554432\" x=\"{$x}\" y=\"{$y}\" height=\"{$height}\" width=\"{$width}\" format=\"{$formatEscaped}\" html.valueishtml=\"0\"  name={$name} visible=\"{$visible}\"  font.face=\"{$fontFaceEscaped}\" font.height=\"{$fontSizeStr}\" font.weight=\"{$fontWeight}\"";
            
            // เพิ่ม conditional attributes อื่นๆ ก่อน font.family
            if (!empty($additionalConditionalAttrs)) {
                foreach ($additionalConditionalAttrs as $attrName => $attrValue) {
                    $attrValueEscaped = str_replace('"', '~"', $attrValue);
                    $objString .= " {$attrName}=\"{$attrValueEscaped}\"";
                }
            }
            
            // เพิ่ม attributes ที่เหลือ
            $objString .= "  font.family=\"2\" font.pitch=\"2\" font.charset=\"0\" background.mode=\"1\" background.color=\"536870912\" background.transparency=\"0\" background.gradient.color=\"{$gradientColor}\" background.gradient.transparency=\"0\" background.gradient.angle=\"0\" background.brushmode=\"0\" background.gradient.repetition.mode=\"0\" background.gradient.repetition.count=\"0\" background.gradient.repetition.length=\"100\" background.gradient.focus=\"0\" background.gradient.scale=\"100\" background.gradient.spread=\"100\" tooltip.backcolor=\"{$tooltipBackcolor}\" tooltip.delay.initial=\"0\" tooltip.delay.visible=\"32000\" tooltip.enabled=\"0\" tooltip.hasclosebutton=\"0\" tooltip.icon=\"0\" tooltip.isbubble=\"0\" tooltip.maxwidth=\"0\" tooltip.textcolor=\"{$tooltipTextcolor}\" tooltip.transparency=\"0\" transparency=\"0\" )\n";
            
            return $objString;
            
        } elseif ($type === 'rectangle') {
            $x = round($obj['x'] ?? 0);
            $y = round($obj['y'] ?? 0);
            $width = round($obj['width'] ?? 100);
            $height = round($obj['height'] ?? 50);
            $penWidth = round($obj['penWidth'] ?? 26);
            $penColor = $obj['penColor'] ?? '15793151';
            $brushColor = $obj['brushColor'] ?? '15793151';
            $brushHatch = $obj['brushHatch'] ?? '6';
            $visible = $obj['visible'] ?? '1';
            
            // Use original values or fallback to default values from real FRM files
            $gradientColor = $obj['gradientColor'] ?? '0';
            $tooltipBackcolor = $obj['tooltipBackcolor'] ?? '16777215';
            $tooltipTextcolor = $obj['tooltipTextcolor'] ?? '0';
            
            // ตรวจสอบ conditional attributes
            $visible = $conditionalAttrs['visible'] ?? $visible;
            $penWidth = isset($conditionalAttrs['pen.width']) ? round($conditionalAttrs['pen.width']) : $penWidth;
            $penColor = $conditionalAttrs['pen.color'] ?? $penColor;
            $brushColor = $conditionalAttrs['brush.color'] ?? $brushColor;
            $brushHatch = $conditionalAttrs['brush.hatch'] ?? $brushHatch;
            
            $objString = "rectangle(band={$band} x=\"{$x}\" y=\"{$y}\" height=\"{$height}\" width=\"{$width}\"  name={$name} visible=\"{$visible}\" brush.hatch=\"{$brushHatch}\" brush.color=\"{$brushColor}\" pen.style=\"0\" pen.width=\"{$penWidth}\" pen.color=\"{$penColor}\"  background.mode=\"2\" background.color=\"0\" background.transparency=\"0\" background.gradient.color=\"{$gradientColor}\" background.gradient.transparency=\"0\" background.gradient.angle=\"0\" background.brushmode=\"0\" background.gradient.repetition.mode=\"0\" background.gradient.repetition.count=\"0\" background.gradient.repetition.length=\"100\" background.gradient.focus=\"0\" background.gradient.scale=\"100\" background.gradient.spread=\"100\" tooltip.backcolor=\"{$tooltipBackcolor}\" tooltip.delay.initial=\"0\" tooltip.delay.visible=\"32000\" tooltip.enabled=\"0\" tooltip.hasclosebutton=\"0\" tooltip.icon=\"0\" tooltip.isbubble=\"0\" tooltip.maxwidth=\"0\" tooltip.textcolor=\"{$tooltipTextcolor}\" tooltip.transparency=\"0\" )\n";
            
            // เพิ่ม conditional attributes อื่นๆ
            $additionalConditionalAttrs = [];
            foreach ($conditionalAttrs as $attrName => $attrValue) {
                if (!in_array($attrName, ['visible', 'pen.width', 'pen.color', 'brush.color', 'brush.hatch'])) {
                    $additionalConditionalAttrs[$attrName] = $attrValue;
                }
            }
            
            if (!empty($additionalConditionalAttrs)) {
                $conditionalAttrsString = '';
                foreach ($additionalConditionalAttrs as $attrName => $attrValue) {
                    $attrValueEscaped = str_replace('"', '~"', $attrValue);
                    $conditionalAttrsString .= " {$attrName}=\"{$attrValueEscaped}\"";
                }
                $objString = str_replace('tooltip.backcolor=', $conditionalAttrsString . ' tooltip.backcolor=', $objString);
            }
            
            return $objString;
        }
        
        return "";
    }

    private function parseFrmFile($content)
    {
        // 1. Extract Metadata & Band Heights
        $metadata = $this->extractMetadata($content);
        
        // 1.1 Extract sections ที่ต้องเก็บไว้ (for Save As)
        $metadata['originalSections'] = $this->extractOriginalSections($content);
        
        // 2. Initialize Bands Structure
        $bands = [
            'header' => ['height' => $metadata['headerHeight'] ?? 0, 'objects' => []],
            'detail' => ['height' => $metadata['detailHeight'] ?? 0, 'objects' => []],
            'summary' => ['height' => $metadata['summaryHeight'] ?? 0, 'objects' => []], // บางฟอร์มมี summary
            'footer' => ['height' => $metadata['footerHeight'] ?? 0, 'objects' => []],
            'foreground' => ['height' => 0, 'objects' => []], // Foreground band (overlays on detail rows)
        ];

        // 3. Extract All Objects (Line, Text, Compute)
        // ใช้เทคนิคเดิมในการหา block (...) แต่นำมา process ด้วย logic ใหม่
        
        // Regex เพื่อหาจุดเริ่มต้นของ object: type(band=...
        // แต่ต้องระวัง nested parentheses เราจึงใช้วิธีวนลูปหาทีละตัว
        
        $offset = 0;
        $length = strlen($content);
        
        while ($offset < $length) {
            // ค้นหา object ถัดไป (line, text, หรือ compute)
            $nextObj = $this->findNextObject($content, $offset);
            
            if (!$nextObj) {
                break; // ไม่เจอแล้ว จบการทำงาน
            }
            
            $type = $nextObj['type'];
            $startPos = $nextObj['start'];
            $bandName = $nextObj['band'];
            
            // หาจุดจบของ object (วงเล็บปิดที่ pair กัน)
            $endPos = $this->findClosingParenthesis($content, $nextObj['attrStart']);
            
            if ($endPos !== false) {
                // Extract attributes string
                $attrString = substr($content, $nextObj['attrStart'], $endPos - $nextObj['attrStart']);
                
                // Parse attributes
                $attributes = $this->parseAttributes($attrString);
                
                // Construct object data
                $objectData = $this->buildObjectData($type, $bandName, $attributes);
                
                if ($objectData) {
                    // Map band name to our structure (handle foreground/background etc.)
                    $targetBand = $this->mapBandName($bandName);
                    
                    if (isset($bands[$targetBand])) {
                        $bands[$targetBand]['objects'][] = $objectData;
                        } else {
                        // ถ้าเป็น band แปลกๆ ให้ใส่ header ไปก่อน หรือสร้าง band ใหม่
                        // ใส่ header ไว้ก่อนเพื่อความปลอดภัยในการแสดงผล
                        $bands['header']['objects'][] = $objectData;
                    }
                }
                
                $offset = $endPos + 1;
            } else {
                // ถ้าหาปิดไม่เจอ ให้ข้ามไปนิดนึงแล้วหาใหม่ (กัน infinite loop)
                $offset = $nextObj['attrStart'] + 1;
            }
        }

        return [
            'metadata' => $metadata,
            'bands' => $bands
        ];
    }

    private function extractMetadata($content)
    {
        $metadata = [];
        
        // Name (ชื่อเดิม/ชื่อฟอร์ม) - ดูใน <name> tag
        // Pattern: ดึงจาก <langth> tag ภายใน <name>
        if (preg_match('/<name>.*?<langth>(.*?)<\/langth>/s', $content, $m)) {
            $metadata['name'] = trim($m[1]);
        } 
        // Fallback: ดึงจาก <langen> tag
        elseif (preg_match('/<name>.*?<langen>(.*?)<\/langen>/s', $content, $m)) {
            $metadata['name'] = trim($m[1]);
        }
        // Fallback 2: ดูในส่วน <name> ทั้งหมด
        elseif (preg_match('/<name>(.*?)<\/name>/s', $content, $m)) {
            // ลบ tags ทั้งหมดออก
            $nameContent = preg_replace('/<[^>]+>/', '', $m[1]);
            $metadata['name'] = trim($nameContent);
        }
        
        // Form Name (ชื่อฟอร์ม) - ใช้ name จาก metadata หรือจาก name tag
        if (isset($metadata['name']) && !empty($metadata['name'])) {
            $metadata['formName'] = $metadata['name'];
        }
        // Pattern: ใน datawindow(... name="..." ...) - ลองหาแบบไม่ต้องมี quotes
        if (!isset($metadata['formName']) && preg_match('/datawindow\s*\([^)]*name\s*=\s*"?([^")\s]+)"?[^)]*\)/i', $content, $m)) {
            $metadata['formName'] = trim($m[1]);
        }
        // Pattern: ใน datawindow(... name=... ...) - ไม่มี quotes
        if (!isset($metadata['formName']) && preg_match('/datawindow\s*\([^)]*name\s*=\s*([^\s\)]+)[^)]*\)/i', $content, $m)) {
            $metadata['formName'] = trim($m[1], '"\'');
        }
        
        // Extract DataWindow Name จาก <datawindow>...</datawindow> ใน <fconfig>
        // Pattern: </name><datawindow>ชื่อ</datawindow><comment>...
        if (preg_match('/<\/name><datawindow>([^<]+)<\/datawindow>/s', $content, $m)) {
            $metadata['datawindowName'] = trim($m[1]);
        }
        
        // Form Type (ประเภทฟอร์ม) - ดูใน datawindow
        // Pattern 1: datawindow(... type="..." ...)
        if (preg_match('/datawindow\s*\([^)]*type\s*=\s*"([^"]+)"[^)]*\)/i', $content, $m)) {
            $metadata['formType'] = trim($m[1]);
        }
        // Pattern 2: datawindow(... type=... ...) - ไม่มี quotes
        elseif (preg_match('/datawindow\s*\([^)]*type\s*=\s*([^\s\)]+)[^)]*\)/i', $content, $m)) {
            $metadata['formType'] = trim($m[1], '"\'');
        } else {
            // Default to 'datawindow' if not found
            $metadata['formType'] = 'datawindow';
        }
        
        // Comment (หมายเหตุ) - ดูใน comment tag
        // Pattern 1: <comment>...<langth>...<value>...</comment>
        if (preg_match('/<comment>.*?<langth>(\d+).*?<\/langth>.*?<value>(.*?)<\/value>.*?<\/comment>/s', $content, $m)) {
            $length = (int)$m[1];
            $value = isset($m[2]) ? substr($m[2], 0, $length) : '';
            $metadata['comment'] = trim($value);
        }
        // Pattern 2: <comment>...</comment> แบบง่าย (ไม่มี langth/value)
        elseif (preg_match('/<comment>(.*?)<\/comment>/s', $content, $m)) {
            $comment = trim($m[1]);
            // ลบ tag langth และ value ออกถ้ามี
            $comment = preg_replace('/<langth>.*?<\/langth>/s', '', $comment);
            $comment = preg_replace('/<value>(.*?)<\/value>/s', '$1', $comment);
            $metadata['comment'] = trim($comment);
        }
        // Pattern 3: comment="..." ใน datawindow
        elseif (preg_match('/datawindow\s*\([^)]*comment\s*=\s*"([^"]+)"[^)]*\)/i', $content, $m)) {
            $metadata['comment'] = trim($m[1]);
        }
        // Pattern 4: comment=... ใน datawindow (ไม่มี quotes)
        elseif (preg_match('/datawindow\s*\([^)]*comment\s*=\s*([^\s\)]+)[^)]*\)/i', $content, $m)) {
            $metadata['comment'] = trim($m[1], '"\'');
        }
        
        // Band Heights
        // Pattern: header(height=8016 ...)
        if (preg_match('/header\s*\(.*?height\s*=\s*"?(\d+)"?/i', $content, $m)) {
            $metadata['headerHeight'] = (int)$m[1];
            $metadata['originalHeaderHeight'] = (int)$m[1]; // เก็บค่าเดิมไว้
        }
        if (preg_match('/detail\s*\(.*?height\s*=\s*"?(\d+)"?/i', $content, $m)) {
            $metadata['detailHeight'] = (int)$m[1];
            $metadata['originalDetailHeight'] = (int)$m[1]; // เก็บค่าเดิมไว้
        }
        if (preg_match('/summary\s*\(.*?height\s*=\s*"?(\d+)"?/i', $content, $m)) {
            $metadata['summaryHeight'] = (int)$m[1];
            $metadata['originalSummaryHeight'] = (int)$m[1]; // เก็บค่าเดิมไว้
        }
        if (preg_match('/footer\s*\(.*?height\s*=\s*"?(\d+)"?/i', $content, $m)) {
            $metadata['footerHeight'] = (int)$m[1];
            $metadata['originalFooterHeight'] = (int)$m[1]; // เก็บค่าเดิมไว้
        }
        
        // Detail Row Height: คำนวณจาก detailHeight * 1.3 หรือใช้ default 500
        // detailHeight = band height, detailRowHeight = spacing between rows
        if (isset($metadata['detailHeight']) && $metadata['detailHeight'] > 0) {
            $calculatedDetailRowHeight = max(500, (int)round($metadata['detailHeight'] * 1.3));
            $metadata['detailRowHeight'] = $calculatedDetailRowHeight;
            $metadata['originalDetailRowHeight'] = $calculatedDetailRowHeight;
        } else {
            // ถ้าไม่มี detailHeight ให้ใช้ default
            $metadata['detailRowHeight'] = 500;
            $metadata['originalDetailRowHeight'] = 500;
        }
        
        // Paper Margins
        if (preg_match('/<top>(\d+)<\/top>/', $content, $m)) $metadata['marginTop'] = (int)$m[1];
        if (preg_match('/<bottom>(\d+)<\/bottom>/', $content, $m)) $metadata['marginBottom'] = (int)$m[1];
        if (preg_match('/<left>(\d+)<\/left>/', $content, $m)) $metadata['marginLeft'] = (int)$m[1];
        if (preg_match('/<right>(\d+)<\/right>/', $content, $m)) $metadata['marginRight'] = (int)$m[1];

        // Log extracted metadata for debugging
        Log::info('Extracted Metadata:', [
            'name' => $metadata['name'] ?? 'NOT FOUND',
            'formName' => $metadata['formName'] ?? 'NOT FOUND',
            'formType' => $metadata['formType'] ?? 'NOT FOUND',
            'comment' => isset($metadata['comment']) ? (strlen($metadata['comment']) > 50 ? substr($metadata['comment'], 0, 50) . '...' : $metadata['comment']) : 'NOT FOUND',
        ]);
        
        // Debug: Log sample content to help identify patterns
        $sampleContent = substr($content, 0, 1000);
        Log::debug('FRM File Sample (first 1000 chars):', ['sample' => $sampleContent]);

        return $metadata;
    }

    private function extractOriginalSections($content)
    {
        $sections = [];
        
        // 1. Extract <using> section (เก็บ whitespace ตามเดิม - ไม่ trim)
        // เก็บ format ของ </using> ด้วย (มี newline หรือไม่)
        if (preg_match('/<using>(.*?)<\/using>(\s*)/s', $content, $m)) {
            $sections['using'] = $m[1]; // DON'T trim - keep original spacing
            $sections['usingSuffix'] = $m[2]; // เก็บ whitespace หลัง </using> (newline, space, etc.)
        }
        
        // 2. Extract release version
        if (preg_match('/release\s+([\d.]+);/i', $content, $m)) {
            $sections['release'] = trim($m[1]);
        }
        
        // 3. Extract datawindow name จาก <dw>$PBExportHeader$...srd
        // Pattern: <dw>$PBExportHeader$ชื่อ.srd
        if (preg_match('/<dw>\$PBExportHeader\$([^\.]+)\.srd/s', $content, $m)) {
            $sections['datawindowName'] = trim($m[1]);
        }
        
        // 4. Extract datawindow(...) attributes (เฉพาะ attributes ยาวๆ ไม่รวม band definitions)
        // Match จนถึง ) ที่ตามด้วย newline และ header/summary/footer/detail
        if (preg_match('/datawindow\s*\((.*?)\)\s*\n\s*(header|summary|footer|detail)\(/s', $content, $m)) {
            // เก็บ spacing ตามเดิม (ไม่ trim) แต่ต้องเก็บ newlines ด้วย
            $sections['datawindowAttrs'] = $m[1];
        }
        
        // 4. Extract table(...) section - ส่วนประกาศตัวแปร
        // ค้นหา table( จนถึง retrieve= (เก็บ spacing ตามเดิม)
        // Pattern 1: มี filter/arguments/sort
        if (preg_match('/table\s*\((.*?)retrieve\s*=\s*"(.*?)"(\s*)(filter|arguments|sort)/s', $content, $m, PREG_OFFSET_CAPTURE)) {
            $tableContent = $m[1][0]; // Don't trim
            $retrieveSQL = $m[2][0]; // Don't trim
            $retrieveSuffix = $m[3][0]; // เก็บ whitespace หลัง " ของ retrieve (space, newline, etc.)
            
            $sections['tableColumns'] = $tableContent;
            $sections['retrieve'] = $retrieveSQL;
            $sections['retrieveSuffix'] = $retrieveSuffix; // เก็บ whitespace หลัง " ของ retrieve
            
            // Extract filter, arguments, sort (เก็บ spacing ตามเดิม)
            // เก็บ format ทั้งหมดของ filter= รวม space หน้า filter= และ space ใน filter value และ space หลัง " ของ filter value
            if (preg_match('/(\s*)filter\s*=\s*"([^"]*)"(\s*)/s', $content, $filter, PREG_OFFSET_CAPTURE)) {
                $sections['filter'] = $filter[2][0]; // เก็บเฉพาะ filter value (ไม่มี space หน้า)
                $sections['filterPrefix'] = $filter[1][0]; // เก็บ space หน้า filter= (ถ้ามี)
                $sections['filterSuffix'] = $filter[3][0]; // เก็บ space หลัง " ของ filter value (ถ้ามี)
            }
            // Extract arguments with nested parentheses - หา arguments=( จนถึง ) ที่ปิด (นับ depth)
            if (preg_match('/arguments\s*=\s*\(/s', $content, $argsStart, PREG_OFFSET_CAPTURE)) {
                $startPos = $argsStart[0][1] + strlen($argsStart[0][0]);
                $depth = 1;
                $len = strlen($content);
                $i = $startPos;
                while ($i < $len && $depth > 0) {
                    if ($content[$i] === '(') $depth++;
                    elseif ($content[$i] === ')') $depth--;
                    $i++;
                }
                if ($depth === 0) {
                    // Extract content between ( and )
                    $argsContent = substr($content, $startPos, $i - $startPos - 1);
                    $sections['arguments'] = $argsContent;
                }
            }
            if (preg_match('/sort\s*=\s*"([^"]*)"/s', $content, $sort)) {
                $sections['sort'] = $sort[1];
            }
        }
        // Pattern 2: ไม่มี filter/arguments/sort (จบที่ ) หลัง retrieve="...")
        elseif (preg_match('/table\s*\((.*?)retrieve\s*=\s*"(.*?)"\s*\)/s', $content, $m)) {
            $tableContent = $m[1]; // Don't trim
            $retrieveSQL = $m[2]; // Don't trim
            
            $sections['tableColumns'] = $tableContent;
            $sections['retrieve'] = $retrieveSQL;
        }
        
        // 5. Extract footer declarations (htmltable, htmlgen, etc.)
        // ⚠️ สำคัญ: ต้องเก็บลำดับตามที่เจอในไฟล์
        $footerDeclarations = [];
        $declarationsWithPos = [];
        
        // Pattern ทั้งหมด (รวม xhtmlgen() cssgen(...) ที่อยู่ในบรรทัดเดียวกัน)
        $allPatterns = [
            '/htmltable\s*\([^)]*\)/',
            '/htmlgen\s*\([^)]*\)/',
            '/xhtmlgen\s*\([^)]*\)\s+cssgen\s*\([^)]*\)/', // Pattern พิเศษสำหรับ xhtmlgen() cssgen(...) ที่อยู่ในบรรทัดเดียวกัน
            '/xhtmlgen\s*\([^)]*\)/', // ถ้าไม่เจอในบรรทัดเดียวกัน
            '/cssgen\s*\([^)]*\)/', // ถ้าไม่เจอในบรรทัดเดียวกัน
            '/xmlgen\s*\([^)]*\)/',
            '/xsltgen\s*\([^)]*\)/',
            '/jsgen\s*\([^)]*\)/',
            '/export\.xml\s*\([^)]*\)/',
            '/import\.xml\s*\([^)]*\)/',
            '/export\.pdf\s*\([^)]*\)/',
            '/export\.xhtml\s*\([^)]*\)/',
        ];
        
        // Extract ทุก pattern และเก็บตำแหน่ง
        foreach ($allPatterns as $pattern) {
            if (preg_match_all($pattern, $content, $matches, PREG_OFFSET_CAPTURE)) {
                foreach ($matches[0] as $match) {
                    $declarationsWithPos[] = [
                        'pos' => $match[1],
                        'text' => $match[0]
                    ];
                }
            }
        }
        
        // เรียงตามตำแหน่ง (ลำดับที่เจอในไฟล์)
        usort($declarationsWithPos, function($a, $b) {
            return $a['pos'] - $b['pos'];
        });
        
        // เก็บเฉพาะ declaration ที่ไม่ซ้ำ (ถ้าเจอ xhtmlgen() cssgen(...) ในบรรทัดเดียวกัน ให้ข้าม xhtmlgen() และ cssgen() แยก)
        $seen = [];
        foreach ($declarationsWithPos as $item) {
            $text = $item['text'];
            // ตรวจสอบว่าเป็น xhtmlgen() cssgen(...) ในบรรทัดเดียวกันหรือไม่
            if (preg_match('/xhtmlgen\s*\([^)]*\)\s+cssgen\s*\([^)]*\)/', $text)) {
                // ถ้าเจอ xhtmlgen() cssgen(...) ในบรรทัดเดียวกัน ให้เก็บตัวนี้ และข้าม xhtmlgen() และ cssgen() แยก
                if (!in_array('xhtmlgen_cssgen_combined', $seen)) {
                    $footerDeclarations[] = $text;
                    $seen[] = 'xhtmlgen_cssgen_combined';
                }
            } elseif (preg_match('/^xhtmlgen\s*\([^)]*\)$/', $text)) {
                // ถ้าเป็น xhtmlgen() แยก และยังไม่เจอ xhtmlgen() cssgen(...) ในบรรทัดเดียวกัน
                if (!in_array('xhtmlgen_cssgen_combined', $seen) && !in_array('xhtmlgen', $seen)) {
                    $footerDeclarations[] = $text;
                    $seen[] = 'xhtmlgen';
                }
            } elseif (preg_match('/^cssgen\s*\([^)]*\)$/', $text)) {
                // ถ้าเป็น cssgen() แยก และยังไม่เจอ xhtmlgen() cssgen(...) ในบรรทัดเดียวกัน
                if (!in_array('xhtmlgen_cssgen_combined', $seen) && !in_array('cssgen', $seen)) {
                    $footerDeclarations[] = $text;
                    $seen[] = 'cssgen';
                }
            } else {
                // Declaration อื่นๆ
                if (!in_array($text, $seen)) {
                    $footerDeclarations[] = $text;
                    $seen[] = $text;
                }
            }
        }
        $sections['footerDeclarations'] = $footerDeclarations;
        
        return $sections;
    }

    private function findNextObject($content, $offset)
    {
        // ค้นหา line(, text(, compute(, rectangle(
        $types = ['line', 'text', 'compute', 'rectangle'];
        $found = null;
        $minPos = strlen($content);
        
        foreach ($types as $type) {
            $pos = stripos($content, "$type(band=", $offset);
            if ($pos !== false && $pos < $minPos) {
                $minPos = $pos;
                // หา band name
                // format: type(band=header ...
                $bandStart = $pos + strlen($type) + 6; // +6 for "(band="
                
                // หาจุดสิ้นสุด band name (space หรือ attribute อื่น)
                // band name อาจจะเป็น header, detail, footer, foreground, etc.
                // ปกติจะตามด้วย space
                $spacePos = strpos($content, ' ', $bandStart);
                if ($spacePos !== false) {
                    $bandName = substr($content, $bandStart, $spacePos - $bandStart);
                    
                    $found = [
                        'type' => $type,
                        'start' => $pos,
                        'band' => trim($bandName),
                        'attrStart' => $spacePos + 1 // เริ่ม attributes หลัง space
                    ];
                }
            }
        }
        
        return $found;
    }

    private function findClosingParenthesis($content, $startPos)
    {
        $depth = 1;
        $len = strlen($content);
        
        for ($i = $startPos; $i < $len; $i++) {
            $char = $content[$i];
                if ($char === '(') {
                    $depth++;
                } elseif ($char === ')') {
                    $depth--;
                    if ($depth === 0) {
                    return $i;
                }
            }
        }
        return false;
    }

    private function parseAttributes($attrString)
    {
        $attributes = [];
        $len = strlen($attrString);
        $i = 0;
        
        while ($i < $len) {
            // Skip whitespace
            while ($i < $len && ctype_space($attrString[$i])) $i++;
            if ($i >= $len) break;
            
            // Read Key
            $keyStart = $i;
            while ($i < $len && $attrString[$i] !== '=' && !ctype_space($attrString[$i])) $i++;
            $key = substr($attrString, $keyStart, $i - $keyStart);
            
            // Skip whitespace before =
            while ($i < $len && ctype_space($attrString[$i])) $i++;
            
            // Expect =
            if ($i < $len && $attrString[$i] === '=') {
                $i++; // Skip =
                
                // Skip whitespace after =
                while ($i < $len && ctype_space($attrString[$i])) $i++;
                
                // Read Value
                if ($i < $len) {
                    if ($attrString[$i] === '"') {
                        // Quoted value
                        $i++; // Skip opening quote
                        $valStart = $i;
                        
                        // Find closing quote
                        // Handle escaped quotes: In FRM format, ~" means literal " (escaped quote)
                        // We need to find a " that is NOT preceded by ~
                        while ($i < $len) {
                            $char = $attrString[$i];
                            
                            if ($char === '"') {
                                // Check if this is an escaped quote (~") in FRM format
                                // In FRM, ~" is the escape sequence for "
                                if ($i > $valStart && $attrString[$i-1] === '~') {
                                    // This is ~" (escaped quote), skip the " and continue reading
                                    $i++;
                                    // Don't increment again at end of loop, we already did it
                                    continue;
                                } else if ($i > $valStart && $attrString[$i-1] === '\\') {
                                    // Also handle \ escaping (for compatibility)
                                    // Escaped quote, continue reading
                                    $i++;
                                    continue;
                                } else {
                                    // This is a closing quote (not escaped)
                                    break;
                                }
                            }
                            $i++;
                        }
                        
                        $value = substr($attrString, $valStart, $i - $valStart);
                        $i++; // Skip closing quote
                        
                        // Unescape quotes: Convert ~" back to " (FRM format)
                        // Also handle \ escaping for compatibility
                        $value = str_replace('~"', '"', $value);
                        $value = str_replace('\"', '"', $value);
                        
                    } else {
                        // Unquoted value (read until space or end, but handle potential issues)
                        $valStart = $i;
                        while ($i < $len && !ctype_space($attrString[$i])) $i++;
                        $value = substr($attrString, $valStart, $i - $valStart);
                    }
                    
                    $attributes[$key] = $value;
                }
            } else {
                // Key without value? Skip or just advance
                $i++;
            }
        }
        
        return $attributes;
    }

    private function buildObjectData($type, $band, $attrs)
    {
        // Common fields
        $data = [
            'type' => $type,
            'band' => $band,
            'name' => $attrs['name'] ?? uniqid($type . '_'),
        ];

        // Collect conditional attributes (attributes with ~) BEFORE processing specific fields
        // This ensures we capture ALL conditional attributes, even if they're not in the specific field list
        $conditionalAttributes = [];
        foreach ($attrs as $key => $value) {
            if (is_string($value) && strpos($value, '~') !== false) {
                // This is a conditional attribute - store it but don't process as regular attribute
                $conditionalAttributes[$key] = $value;
            }
        }
        
        // Store conditional attributes if any
        if (!empty($conditionalAttributes)) {
            $data['conditionalAttributes'] = $conditionalAttributes;
        }

        // Specific fields based on type
        if ($type === 'line') {
            if (!isset($attrs['x1']) || !isset($attrs['y1']) || !isset($attrs['x2']) || !isset($attrs['y2'])) return null;
            
            $data['x1'] = (int)$attrs['x1'];
            $data['y1'] = (int)$this->cleanCoordinate($attrs['y1']);
            $data['x2'] = (int)$attrs['x2'];
            $data['y2'] = (int)$this->cleanCoordinate($attrs['y2']);
            
            // Pen width (strokeWidth)
            if (isset($attrs['pen.width'])) $data['strokeWidth'] = (int)$attrs['pen.width'];
            if (isset($attrs['visible'])) $data['visible'] = $attrs['visible'];
            
            // Store gradient and tooltip colors from original file
            if (isset($attrs['background.gradient.color'])) $data['gradientColor'] = $attrs['background.gradient.color'];
            if (isset($attrs['tooltip.backcolor'])) $data['tooltipBackcolor'] = $attrs['tooltip.backcolor'];
            if (isset($attrs['tooltip.textcolor'])) $data['tooltipTextcolor'] = $attrs['tooltip.textcolor'];
            
            // Determine orientation
            if ($data['x1'] == $data['x2']) $data['orientation'] = 'vertical';
            else if ($data['y1'] == $data['y2']) $data['orientation'] = 'horizontal';
            else $data['orientation'] = 'diagonal';
            
        } elseif ($type === 'text') {
            if (!isset($attrs['x']) || !isset($attrs['y'])) return null;
            
            $data['x'] = (int)$attrs['x'];
            $data['y'] = (int)$this->cleanCoordinate($attrs['y']);
            // Use cleanText (with newline handling) ONLY for text objects
            $data['text'] = isset($attrs['text']) ? $this->cleanText($attrs['text']) : '';
            $data['width'] = isset($attrs['width']) ? (int)$attrs['width'] : 0;
            $data['height'] = isset($attrs['height']) ? (int)$attrs['height'] : 0;
            
            // Font attributes
            if (isset($attrs['font.face'])) $data['fontFace'] = $attrs['font.face'];
            // เก็บ fontSize เป็นค่าบวก (font.height ใน FRM เป็นค่าติดลบ แต่เก็บเป็นค่าบวก)
            if (isset($attrs['font.height'])) {
                $fontHeight = $attrs['font.height'];
                // ถ้าเป็น conditional attribute (มี ~) ให้แยกเฉพาะค่าติดลบตัวแรกก่อน abs()
                if (is_string($fontHeight) && strpos($fontHeight, '~') !== false) {
                    // แยกค่าติดลบตัวแรก เช่น "-12~tif(...)" → -12 → 12
                    if (preg_match('/^-?\d+/', $fontHeight, $matches)) {
                        $data['fontSize'] = abs((int)$matches[0]);
                    } else {
                        $data['fontSize'] = abs((int)$fontHeight);
                    }
                } else {
                    $data['fontSize'] = abs((int)$fontHeight); // แปลงค่าติดลบเป็นค่าบวก
                }
            }
            if (isset($attrs['font.weight'])) $data['fontWeight'] = (int)$attrs['font.weight'];
            if (isset($attrs['alignment'])) $data['alignment'] = (int)$attrs['alignment']; // 0=Left, 1=Right, 2=Center
            if (isset($attrs['visible'])) $data['visible'] = $attrs['visible'];
            
            // Store gradient and tooltip colors from original file
            if (isset($attrs['background.gradient.color'])) $data['gradientColor'] = $attrs['background.gradient.color'];
            if (isset($attrs['tooltip.backcolor'])) $data['tooltipBackcolor'] = $attrs['tooltip.backcolor'];
            if (isset($attrs['tooltip.textcolor'])) $data['tooltipTextcolor'] = $attrs['tooltip.textcolor'];
            
        } elseif ($type === 'compute') {
            if (!isset($attrs['x']) || !isset($attrs['y'])) return null;
            
            $data['x'] = (int)$attrs['x'];
            $data['y'] = (int)$this->cleanCoordinate($attrs['y']);
            // For compute, just basic clean without aggressive newline replacement
            $data['expression'] = isset($attrs['expression']) ? $this->basicClean($attrs['expression']) : '';
            $data['width'] = isset($attrs['width']) ? (int)$attrs['width'] : 0;
            $data['height'] = isset($attrs['height']) ? (int)$attrs['height'] : 0;
            
            if (isset($attrs['font.face'])) $data['fontFace'] = $attrs['font.face'];
            // เก็บ fontSize เป็นค่าบวก (font.height ใน FRM เป็นค่าติดลบ แต่เก็บเป็นค่าบวก)
            if (isset($attrs['font.height'])) {
                $fontHeight = $attrs['font.height'];
                // ถ้าเป็น conditional attribute (มี ~) ให้แยกเฉพาะค่าติดลบตัวแรกก่อน abs()
                if (is_string($fontHeight) && strpos($fontHeight, '~') !== false) {
                    // แยกค่าติดลบตัวแรก เช่น "-12~tif(...)" → -12 → 12
                    if (preg_match('/^-?\d+/', $fontHeight, $matches)) {
                        $data['fontSize'] = abs((int)$matches[0]);
                    } else {
                        $data['fontSize'] = abs((int)$fontHeight);
                    }
                } else {
                    $data['fontSize'] = abs((int)$fontHeight); // แปลงค่าติดลบเป็นค่าบวก
                }
            }
            if (isset($attrs['font.weight'])) $data['fontWeight'] = (int)$attrs['font.weight'];
            if (isset($attrs['alignment'])) $data['alignment'] = (int)$attrs['alignment'];
            if (isset($attrs['format'])) $data['format'] = $attrs['format'];
            if (isset($attrs['visible'])) $data['visible'] = $attrs['visible'];
            
            // Store gradient and tooltip colors from original file
            if (isset($attrs['background.gradient.color'])) $data['gradientColor'] = $attrs['background.gradient.color'];
            if (isset($attrs['tooltip.backcolor'])) $data['tooltipBackcolor'] = $attrs['tooltip.backcolor'];
            if (isset($attrs['tooltip.textcolor'])) $data['tooltipTextcolor'] = $attrs['tooltip.textcolor'];
            
        } elseif ($type === 'rectangle') {
            if (!isset($attrs['x']) || !isset($attrs['y'])) return null;
            
            $data['x'] = (int)$attrs['x'];
            $data['y'] = (int)$this->cleanCoordinate($attrs['y']);
            $data['width'] = isset($attrs['width']) ? (int)$attrs['width'] : 0;
            $data['height'] = isset($attrs['height']) ? (int)$attrs['height'] : 0;
            
            // Pen properties (border)
            $data['penWidth'] = isset($attrs['pen.width']) ? (int)$attrs['pen.width'] : 26; // Default 26 units
            $data['penColor'] = isset($attrs['pen.color']) ? $attrs['pen.color'] : '0'; // Default black
            // Brush properties (fill)
            $data['brushColor'] = isset($attrs['brush.color']) ? $attrs['brush.color'] : '16777215'; // Default white
            $data['brushHatch'] = isset($attrs['brush.hatch']) ? $attrs['brush.hatch'] : '0'; // Default solid
            if (isset($attrs['visible'])) $data['visible'] = $attrs['visible'];
            
            // Store gradient and tooltip colors from original file
            if (isset($attrs['background.gradient.color'])) $data['gradientColor'] = $attrs['background.gradient.color'];
            if (isset($attrs['tooltip.backcolor'])) $data['tooltipBackcolor'] = $attrs['tooltip.backcolor'];
            if (isset($attrs['tooltip.textcolor'])) $data['tooltipTextcolor'] = $attrs['tooltip.textcolor'];
        }

        return $data;
    }

    private function cleanCoordinate($val)
    {
        // บางที coordinate มี expression เช่น "0~trowheight()"
        // เราจะเอาแค่ตัวเลขแรก
        if (strpos($val, '~') !== false) {
            $parts = explode('~', $val);
            return $parts[0];
        }
        return $val;
    }

    private function basicClean($text)
    {
        // Basic clean for compute expressions (preserve formatting mostly)
        // Just remove return carriages to avoid JSON issues, but keep structure
        return str_replace(["\r", "\t"], ["", " "], $text);
    }

    private function cleanText($text)
    {
        // 1. Handle PowerBuilder escape sequences (~n, ~r, ~r~n)
        $text = str_replace(['~r~n', '~n', '~r'], "\n", $text);
        
        // 2. Handle standard newline chars
        $text = str_replace(["\r\n", "\r"], "\n", $text);
        
        // 3. Handle literal \n string (sometimes appears in escaped json)
        $text = str_replace('\\n', "\n", $text);

        return $text;
    }

    private function mapBandName($band)
    {
        $band = strtolower($band);
        if ($band === 'header') return 'header';
        if ($band === 'foreground') return 'foreground'; // Foreground is separate (overlays on detail)
        if ($band === 'detail') return 'detail';
        if ($band === 'summary') return 'summary';
        if ($band === 'footer') return 'footer';
        
        // Default fallback
        return 'header';
    }

    public function save(Request $request)
    {
        // Save logic placeholder
        return response()->json(['success' => true]);
    }

    /**
     * ดึงเงื่อนไขที่เคยสแกนไว้จากฐานข้อมูล
     */
    public function getExistingConditions(Request $request)
    {
        try {
            $frmFileName = $request->input('frm_file_name');
            $uniqueOnlyInput = $request->input('unique_only', 'true');
            
            // แปลง string "true"/"false" เป็น boolean
            $uniqueOnly = filter_var($uniqueOnlyInput, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($uniqueOnly === null) {
                // ถ้าแปลงไม่ได้ ให้ default เป็น true
                $uniqueOnly = true;
            }

            $request->validate([
                'frm_file_name' => 'nullable|string|max:255',
            ]);

            // ถ้า unique_only = true ให้แสดงเฉพาะ unique conditions (group by condition_type, description, attribute_name, band_name)
            if ($uniqueOnly) {
                // ใช้ COALESCE เพื่อจัดการ NULL values ใน GROUP_CONCAT
                $conditions = FrmObjectConditionalAttribute::select(
                    'band_name',
                    'attribute_name',
                    'condition_type',
                    'condition_expression',
                    'description',
                    DB::raw('MAX(attribute_value) as attribute_value'), // ใช้ MAX เพื่อเลือกค่าแรกที่เจอ
                    DB::raw('count(*) as usage_count'),
                    DB::raw("GROUP_CONCAT(DISTINCT COALESCE(frm_file_name, '') SEPARATOR ', ') as file_names")
                )
                ->when($frmFileName, function ($query) use ($frmFileName) {
                    return $query->where('frm_file_name', $frmFileName);
                })
                ->groupBy('band_name', 'attribute_name', 'condition_type', 'condition_expression', 'description')
                ->orderBy('band_name')
                ->orderBy('attribute_name')
                ->orderBy('condition_type')
                ->get()
                ->map(function ($item) {
                    return [
                        'band_name' => $item->band_name ?? '',
                        'attribute_name' => $item->attribute_name ?? '',
                        'condition_type' => $item->condition_type ?? '',
                        'condition_expression' => $item->condition_expression ?? '',
                        'attribute_value' => $item->attribute_value ?? '', // เพิ่ม attribute_value
                        'description' => $item->description ?? '',
                        'usage_count' => (int)($item->usage_count ?? 0),
                        'file_names' => $item->file_names ?? '',
                        // สำหรับแสดงผล
                        'object_name' => $item->condition_type ?? $item->attribute_name ?? '',
                        'display_text' => ($item->description ?: $item->condition_type ?: $item->attribute_name) . ' (' . ($item->usage_count ?? 0) . ' ครั้ง)',
                    ];
                });
            } else {
                // แสดงทั้งหมด
                $query = FrmObjectConditionalAttribute::query();

                if ($frmFileName) {
                    $query->where('frm_file_name', $frmFileName);
                }

                $conditions = $query->orderBy('band_name')
                    ->orderBy('object_name')
                    ->orderBy('attribute_name')
                    ->get()
                    ->map(function ($item) {
                        return [
                            'band_name' => $item->band_name,
                            'attribute_name' => $item->attribute_name,
                            'condition_type' => $item->condition_type,
                            'condition_expression' => $item->condition_expression,
                            'description' => $item->description,
                            'object_name' => $item->object_name,
                            'frm_file_name' => $item->frm_file_name,
                        ];
                    });
            }

            // จัดกลุ่มตาม band
            $groupedByBand = [
                'header' => [],
                'detail' => [],
                'footer' => [],
                'foreground' => [],
            ];

            foreach ($conditions as $condition) {
                $bandName = $condition['band_name'];
                if (isset($groupedByBand[$bandName])) {
                    $groupedByBand[$bandName][] = $condition;
                }
            }

            return response()->json([
                'success' => true,
                'data' => $groupedByBand,
                'total' => $conditions->count(),
                'unique_only' => $uniqueOnly,
            ]);
        } catch (\Exception $e) {
            Log::error('Get Existing Conditions Error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาด: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * สแกน conditional attributes จาก FRM data และบันทึกลงฐานข้อมูล
     */
    public function scanAndSaveConditions(Request $request)
    {
        try {
            $request->validate([
                'frm_file_name' => 'required|string|max:255',
                'frm_data' => 'required|array',
                'save_option' => 'nullable|in:new_only,all,overwrite,scan_only',
            ]);

            $frmFileName = $request->input('frm_file_name');
            $frmData = $request->input('frm_data');
            $saveOption = $request->input('save_option', 'scan_only'); // Default: scan only

            // สแกน conditional attributes จาก frmData
            $scannedConditions = $this->scanConditionalAttributes($frmData, $frmFileName);

            // ดึงเงื่อนไขเดิมจากฐานข้อมูล
            $existingConditions = FrmObjectConditionalAttribute::where('frm_file_name', $frmFileName)
                ->get()
                ->keyBy(function ($item) {
                    return "{$item->band_name}_{$item->object_name}_{$item->attribute_name}";
                });

            // เปรียบเทียบและจัดหมวดหมู่
            $result = $this->compareConditions($scannedConditions, $existingConditions);

            // บันทึกตามตัวเลือก (ถ้าไม่ใช่ scan_only)
            if ($saveOption === 'new_only') {
                $this->insertConditions($result['new']);
            } elseif ($saveOption === 'all') {
                $this->insertConditions([...$result['new'], ...$result['duplicate']]);
            } elseif ($saveOption === 'overwrite') {
                $this->insertConditions($result['new']);
                $this->updateConditions([...$result['duplicate'], ...$result['updated']]);
            }
            // ถ้า saveOption เป็น 'scan_only' หรือ null จะไม่บันทึก

            return response()->json([
                'success' => true,
                'summary' => [
                    'new' => count($result['new']),
                    'duplicate' => count($result['duplicate']),
                    'updated' => count($result['updated']),
                ],
                'details' => $result,
            ]);
        } catch (\Exception $e) {
            Log::error('Scan and Save Conditions Error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาด: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * สแกน conditional attributes จาก FRM data
     */
    private function scanConditionalAttributes($frmData, $frmFileName)
    {
        $scanned = [];

        if (!isset($frmData['bands'])) {
            return $scanned;
        }

        $bandOrder = ['header', 'detail', 'footer', 'foreground'];

        foreach ($bandOrder as $bandName) {
            if (!isset($frmData['bands'][$bandName]) || !isset($frmData['bands'][$bandName]['objects'])) {
                continue;
            }

            $band = $frmData['bands'][$bandName];
            foreach ($band['objects'] as $obj) {
                // ตรวจสอบ conditional attributes (attributes ที่มี ~)
                $conditionalAttrs = $this->findConditionalAttributes($obj);

                foreach ($conditionalAttrs as $attrName => $attrValue) {
                    $scanned[] = [
                        'frm_file_name' => $frmFileName,
                        'object_name' => $obj['name'] ?? 'unknown',
                        'object_type' => $obj['type'] ?? 'text',
                        'band_name' => $bandName,
                        'attribute_name' => $attrName,
                        'attribute_value' => $attrValue,
                        'condition_expression' => $this->extractConditionExpression($attrValue),
                        'condition_type' => $this->determineConditionType($attrName, $attrValue),
                        'description' => $this->generateDescription($attrName, $attrValue),
                    ];
                }
            }
        }

        return $scanned;
    }

    /**
     * หา conditional attributes จาก object
     */
    private function findConditionalAttributes($obj)
    {
        $conditionalAttrs = [];

        // ตรวจสอบทุก property ของ object
        foreach ($obj as $key => $value) {
            if (is_string($value) && strpos($value, '~') !== false) {
                // พบ conditional attribute (มี ~)
                $conditionalAttrs[$key] = $value;
            }
        }

        // ตรวจสอบ conditionalAttributes object ถ้ามี
        if (isset($obj['conditionalAttributes']) && is_array($obj['conditionalAttributes'])) {
            foreach ($obj['conditionalAttributes'] as $attrName => $attrValue) {
                if (is_string($attrValue) && strpos($attrValue, '~') !== false) {
                    $conditionalAttrs[$attrName] = $attrValue;
                }
            }
        }

        return $conditionalAttrs;
    }

    /**
     * แยก condition expression จาก attribute value
     */
    private function extractConditionExpression($attrValue)
    {
        if (strpos($attrValue, '~') === false) {
            return null;
        }

        // แยกส่วนที่อยู่หลัง ~
        $parts = explode('~', $attrValue, 2);
        if (count($parts) > 1) {
            return '~' . $parts[1];
        }

        return null;
    }

    /**
     * กำหนดประเภทเงื่อนไข
     */
    private function determineConditionType($attrName, $attrValue)
    {
        // วิเคราะห์จาก attribute name และ value
        if (strpos($attrName, 'strikethrough') !== false) {
            return 'strikethrough_conditional';
        }
        if (strpos($attrName, 'underline') !== false) {
            return 'underline_conditional';
        }
        if (strpos($attrName, 'visible') !== false) {
            return 'visibility_conditional';
        }
        if (strpos($attrName, 'color') !== false) {
            return 'color_conditional';
        }

        return 'other_conditional';
    }

    /**
     * สร้างคำอธิบาย
     */
    private function generateDescription($attrName, $attrValue)
    {
        $desc = "Conditional {$attrName}";
        if (strpos($attrValue, '~tif') !== false) {
            $desc .= " (using ~tif)";
        } elseif (strpos($attrValue, '~t') !== false) {
            $desc .= " (using ~t)";
        }
        return $desc;
    }

    /**
     * เปรียบเทียบเงื่อนไขที่สแกนกับฐานข้อมูล
     */
    private function compareConditions($scanned, $existing)
    {
        $result = [
            'new' => [],
            'duplicate' => [],
            'updated' => [],
        ];

        foreach ($scanned as $item) {
            $key = "{$item['band_name']}_{$item['object_name']}_{$item['attribute_name']}";
            $existingItem = $existing->get($key);

            if (!$existingItem) {
                // เงื่อนไขใหม่
                $result['new'][] = $item;
            } elseif ($existingItem->attribute_value !== $item['attribute_value']) {
                // มีการเปลี่ยนแปลง
                $result['updated'][] = [
                    'old' => $existingItem->toArray(),
                    'new' => $item,
                ];
            } else {
                // ซ้ำกับฐานข้อมูล
                $result['duplicate'][] = $item;
            }
        }

        return $result;
    }

    /**
     * เพิ่มเงื่อนไขใหม่
     */
    private function insertConditions($conditions)
    {
        foreach ($conditions as $condition) {
            FrmObjectConditionalAttribute::updateOrCreate(
                [
                    'frm_file_name' => $condition['frm_file_name'],
                    'object_name' => $condition['object_name'],
                    'attribute_name' => $condition['attribute_name'],
                    'band_name' => $condition['band_name'],
                ],
                $condition
            );
        }
    }

    /**
     * อัปเดตเงื่อนไขที่มีอยู่
     */
    private function updateConditions($conditions)
    {
        foreach ($conditions as $condition) {
            if (isset($condition['new'])) {
                // จาก compareConditions ที่ return updated
                $newData = $condition['new'];
                FrmObjectConditionalAttribute::where('frm_file_name', $newData['frm_file_name'])
                    ->where('object_name', $newData['object_name'])
                    ->where('attribute_name', $newData['attribute_name'])
                    ->where('band_name', $newData['band_name'])
                    ->update($newData);
            } else {
                // จาก duplicate ที่ต้องการอัปเดต
                FrmObjectConditionalAttribute::where('frm_file_name', $condition['frm_file_name'])
                    ->where('object_name', $condition['object_name'])
                    ->where('attribute_name', $condition['attribute_name'])
                    ->where('band_name', $condition['band_name'])
                    ->update($condition);
            }
        }
    }
}