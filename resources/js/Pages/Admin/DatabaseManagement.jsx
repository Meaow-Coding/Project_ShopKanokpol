import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';

export default function DatabaseManagement() {
    const { auth } = usePage().props;
    const [activeTab, setActiveTab] = useState('update'); // 'update' or 'backup'
    
    // Update Tab State
    const [file, setFile] = useState(null);
    const [previewData, setPreviewData] = useState(null);
    const [isPreviewing, setIsPreviewing] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const [importProgress, setImportProgress] = useState(0);
    const [importResult, setImportResult] = useState(null);
    const [errors, setErrors] = useState([]);

    // Backup Tab State
    const [backupType, setBackupType] = useState('product'); // 'product' or 'full'
    const [dbName, setDbName] = useState('project_kanokpol_db');
    const [isBackingUp, setIsBackingUp] = useState(false);
    const [backupResult, setBackupResult] = useState(null);

    const handleFileChange = (e) => {
        console.log('handleFileChange called, files:', e.target.files);
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            console.log('File selected:', {
                name: selectedFile.name,
                size: selectedFile.size,
                type: selectedFile.type,
            });
            setFile(selectedFile);
            setPreviewData(null);
            setImportResult(null);
            setErrors([]);
        } else {
            console.warn('No file selected in handleFileChange');
        }
    };

    // ฟังก์ชันดึง CSRF token
    const getCsrfToken = () => {
        // ลองดึงจาก meta tag ก่อน
        const metaToken = document.querySelector('meta[name="csrf-token"]')?.content;
        if (metaToken) return metaToken;
        
        // ถ้าไม่มี ลองดึงจาก cookie (Laravel ใช้ XSRF-TOKEN)
        const cookies = document.cookie.split(';');
        for (let cookie of cookies) {
            const [name, value] = cookie.trim().split('=');
            if (name === 'XSRF-TOKEN') {
                return decodeURIComponent(value);
            }
        }
        
        return '';
    };

    const handlePreview = async () => {
        console.log('handlePreview called, file:', file);
        
        if (!file) {
            console.error('No file selected!');
            alert('กรุณาเลือกไฟล์');
            return;
        }

        console.log('File exists, starting preview...');
        setIsPreviewing(true);
        setErrors([]);
        setPreviewData(null);

        const csrfToken = getCsrfToken();
        console.log('CSRF Token:', csrfToken ? 'Found' : 'Not found');
        
        if (!csrfToken) {
            alert('ไม่พบ CSRF token กรุณา refresh หน้าเว็บและลองอีกครั้ง');
            setIsPreviewing(false);
            return;
        }

        // ตรวจสอบไฟล์ก่อนส่ง
        console.log('File info:', {
            name: file.name,
            size: file.size,
            type: file.type,
            lastModified: file.lastModified,
        });

        // ตรวจสอบว่าไฟล์ถูกต้อง
        if (!file || file.size === 0) {
            alert('ไฟล์ไม่ถูกต้องหรือไฟล์ว่างเปล่า');
            setIsPreviewing(false);
            return;
        }

        // ตรวจสอบประเภทไฟล์
        const validTypes = [
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
            'application/vnd.ms-excel', // .xls
            'application/octet-stream', // บาง browser อาจส่งเป็น octet-stream
        ];
        const validExtensions = ['.xlsx', '.xls'];
        const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
        
        if (!validTypes.includes(file.type) && !validExtensions.includes(fileExtension)) {
            alert('กรุณาเลือกไฟล์ Excel (.xlsx หรือ .xls) เท่านั้น');
            setIsPreviewing(false);
            return;
        }

        const formData = new FormData();
        formData.append('file', file);

        // Debug: ตรวจสอบ FormData
        console.log('FormData entries:');
        for (let pair of formData.entries()) {
            if (pair[0] === 'file') {
                console.log(pair[0] + ': ', pair[1].name, pair[1].size, pair[1].type);
            } else {
                console.log(pair[0] + ': ', pair[1]);
            }
        }

        try {
            const response = await fetch('/admin/database-management/preview-excel', {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': csrfToken,
                    'Accept': 'application/json',
                    // ไม่ต้องตั้ง Content-Type เพราะ browser จะตั้งให้อัตโนมัติเมื่อใช้ FormData
                },
                body: formData,
            });

            // ตรวจสอบ response type
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                console.error('Response is not JSON:', response.status, text.substring(0, 200));
                
                if (response.status === 419) {
                    if (confirm('Session หมดอายุ กรุณา refresh หน้าเว็บและลองอีกครั้ง')) {
                        window.location.reload();
                    }
                    return;
                }
                
                if (response.status === 413) {
                    throw new Error('ไฟล์มีขนาดใหญ่เกินไป (สูงสุด 50MB)');
                }
                
                throw new Error(`Server returned HTML instead of JSON (Status: ${response.status})`);
            }

            if (!response.ok) {
                let errorData;
                try {
                    errorData = await response.json();
                } catch (e) {
                    errorData = { message: `HTTP ${response.status}` };
                }
                
                if (response.status === 413) {
                    throw new Error('ไฟล์มีขนาดใหญ่เกินไป (สูงสุด 50MB)');
                }
                
                throw new Error(errorData.message || `HTTP ${response.status}`);
            }

            const data = await response.json();
            console.log('Preview response:', data);

            if (data.success && data.data) {
                console.log('Preview data:', data.data);
                setPreviewData(data.data);
                if (data.data.errors && Array.isArray(data.data.errors) && data.data.errors.length > 0) {
                    setErrors(data.data.errors);
                } else {
                    setErrors([]);
                }
            } else {
                const errorMsg = data.message || 'เกิดข้อผิดพลาดในการอ่านไฟล์';
                console.error('Preview failed:', errorMsg);
                setErrors([errorMsg]);
                setPreviewData(null);
            }
        } catch (error) {
            console.error('Preview error:', error);
            let errorMessage = 'เกิดข้อผิดพลาดในการเชื่อมต่อ';
            
            if (error.message.includes('ขนาดใหญ่เกินไป')) {
                errorMessage = error.message;
            } else if (error.message.includes('failed to upload')) {
                errorMessage = 'ไฟล์อัพโหลดไม่สำเร็จ กรุณาตรวจสอบขนาดไฟล์ (สูงสุด 50MB) และลองอีกครั้ง';
            } else if (error.message.includes('HTML instead of JSON')) {
                errorMessage = 'Server ส่ง HTML กลับมาแทน JSON อาจเกิดจาก session หมดอายุ กรุณา refresh หน้าเว็บ';
            } else {
                errorMessage = 'เกิดข้อผิดพลาด: ' + error.message;
            }
            
            setErrors([errorMessage]);
            setPreviewData(null);
        } finally {
            setIsPreviewing(false);
        }
    };

    const handleImport = async () => {
        if (!file) {
            alert('กรุณาเลือกไฟล์');
            return;
        }

        if (!previewData) {
            alert('กรุณาตรวจสอบข้อมูลก่อน');
            return;
        }

        if ((previewData.errors && previewData.errors.length > 0) || errors.length > 0) {
            alert('กรุณาตรวจสอบข้อมูลให้ถูกต้องก่อน');
            return;
        }

        if (!confirm('คุณแน่ใจหรือไม่ที่จะลบข้อมูลทั้งหมดและ import ข้อมูลใหม่?\n\nข้อมูลเดิมจะถูกสำรองอัตโนมัติก่อนลบ')) {
            return;
        }

        setIsImporting(true);
        setImportProgress(0);
        setImportResult(null);
        setErrors([]);

        const csrfToken = getCsrfToken();
        if (!csrfToken) {
            alert('ไม่พบ CSRF token กรุณา refresh หน้าเว็บและลองอีกครั้ง');
            setIsImporting(false);
            return;
        }

        const formData = new FormData();
        formData.append('file', file);

        // Simulate progress
        const progressInterval = setInterval(() => {
            setImportProgress(prev => {
                if (prev >= 90) {
                    clearInterval(progressInterval);
                    return 90;
                }
                return prev + 10;
            });
        }, 500);

        try {
            const response = await fetch('/admin/database-management/import-products', {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': csrfToken,
                    'Accept': 'application/json',
                    // ไม่ต้องตั้ง Content-Type เพราะ browser จะตั้งให้อัตโนมัติเมื่อใช้ FormData
                },
                body: formData,
            });

            // ตรวจสอบ response type
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                console.error('Response is not JSON:', response.status, text.substring(0, 200));
                
                if (response.status === 419) {
                    if (confirm('Session หมดอายุ กรุณา refresh หน้าเว็บและลองอีกครั้ง')) {
                        window.location.reload();
                    }
                    clearInterval(progressInterval);
                    setIsImporting(false);
                    return;
                }
                
                throw new Error(`Server returned HTML instead of JSON (Status: ${response.status})`);
            }

            clearInterval(progressInterval);
            setImportProgress(100);

            const data = await response.json();

            if (data.success) {
                setImportResult({
                    success: true,
                    message: data.message,
                    totalImported: data.data.total_imported,
                });
                setFile(null);
                setPreviewData(null);
            } else {
                setErrors([data.message || 'เกิดข้อผิดพลาดในการ import']);
                setImportResult({
                    success: false,
                    message: data.message,
                });
            }
        } catch (error) {
            clearInterval(progressInterval);
            setErrors(['เกิดข้อผิดพลาดในการเชื่อมต่อ: ' + error.message]);
            setImportResult({
                success: false,
                message: 'เกิดข้อผิดพลาดในการเชื่อมต่อ',
            });
        } finally {
            setIsImporting(false);
            setTimeout(() => setImportProgress(0), 2000);
        }
    };

    const handleBackupProduct = async () => {
        setIsBackingUp(true);
        setBackupResult(null);

        const csrfToken = getCsrfToken();
        if (!csrfToken) {
            alert('ไม่พบ CSRF token กรุณา refresh หน้าเว็บและลองอีกครั้ง');
            setIsBackingUp(false);
            return;
        }

        try {
            const response = await fetch('/admin/database-management/backup-product', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    filename: `product_backup_${new Date().toISOString().slice(0, 19).replace(/:/g, '-').replace('T', '_')}.sql`,
                    _token: csrfToken,
                }),
            });

            // ตรวจสอบ response type
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                console.error('Response is not JSON:', response.status, text.substring(0, 200));
                
                if (response.status === 419) {
                    if (confirm('Session หมดอายุ กรุณา refresh หน้าเว็บและลองอีกครั้ง')) {
                        window.location.reload();
                    }
                    setIsBackingUp(false);
                    return;
                }
                
                throw new Error(`Server returned HTML instead of JSON (Status: ${response.status})`);
            }

            const data = await response.json();

            if (data.success) {
                setBackupResult({
                    success: true,
                    message: data.message,
                    downloadUrl: data.download_url,
                });
            } else {
                setBackupResult({
                    success: false,
                    message: data.message,
                });
            }
        } catch (error) {
            setBackupResult({
                success: false,
                message: 'เกิดข้อผิดพลาดในการเชื่อมต่อ: ' + error.message,
            });
        } finally {
            setIsBackingUp(false);
        }
    };

    const handleBackupFull = async () => {
        if (!dbName.trim()) {
            alert('กรุณากรอกชื่อฐานข้อมูล');
            return;
        }

        setIsBackingUp(true);
        setBackupResult(null);

        const csrfToken = getCsrfToken();
        if (!csrfToken) {
            alert('ไม่พบ CSRF token กรุณา refresh หน้าเว็บและลองอีกครั้ง');
            setIsBackingUp(false);
            return;
        }

        try {
            const response = await fetch('/admin/database-management/backup-full', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    database_name: dbName,
                    filename: `full_backup_${new Date().toISOString().slice(0, 19).replace(/:/g, '-').replace('T', '_')}.sql`,
                    _token: csrfToken,
                }),
            });

            // ตรวจสอบ response type
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                console.error('Response is not JSON:', response.status, text.substring(0, 200));
                
                if (response.status === 419) {
                    if (confirm('Session หมดอายุ กรุณา refresh หน้าเว็บและลองอีกครั้ง')) {
                        window.location.reload();
                    }
                    setIsBackingUp(false);
                    return;
                }
                
                throw new Error(`Server returned HTML instead of JSON (Status: ${response.status})`);
            }

            const data = await response.json();

            if (data.success) {
                setBackupResult({
                    success: true,
                    message: data.message,
                    downloadUrl: data.download_url,
                });
            } else {
                setBackupResult({
                    success: false,
                    message: data.message,
                });
            }
        } catch (error) {
            setBackupResult({
                success: false,
                message: 'เกิดข้อผิดพลาดในการเชื่อมต่อ: ' + error.message,
            });
        } finally {
            setIsBackingUp(false);
        }
    };

    return (
        <AppLayout title="จัดการฐานข้อมูล">
            <Head title="จัดการฐานข้อมูล" />
            
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-red-50 py-8 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto">
                    {/* Header */}
                    <div className="mb-6">
                        <h1 className="text-3xl font-bold text-gray-900">จัดการฐานข้อมูล</h1>
                        <p className="mt-2 text-gray-600">อัพเดทข้อมูลสินค้าและสำรองฐานข้อมูล</p>
                    </div>

                    {/* Tabs */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
                        <div className="border-b border-gray-200">
                            <nav className="flex -mb-px">
                                <button
                                    onClick={() => setActiveTab('update')}
                                    className={`px-6 py-3 text-sm font-medium border-b-2 ${
                                        activeTab === 'update'
                                            ? 'border-blue-500 text-blue-600'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    }`}
                                >
                                    อัพเดทข้อมูลสินค้า
                                </button>
                                <button
                                    onClick={() => setActiveTab('backup')}
                                    className={`px-6 py-3 text-sm font-medium border-b-2 ${
                                        activeTab === 'backup'
                                            ? 'border-blue-500 text-blue-600'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    }`}
                                >
                                    สำรองข้อมูล
                                </button>
                            </nav>
                        </div>

                        <div className="p-6">
                            {/* Update Tab */}
                            {activeTab === 'update' && (
                                <div className="space-y-6">
                                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                        <div className="flex">
                                            <svg className="w-5 h-5 text-yellow-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                                            </svg>
                                            <p className="text-sm text-yellow-800">
                                                <strong>คำเตือน:</strong> การอัพเดทข้อมูลจะลบข้อมูลเดิมทั้งหมดในตาราง product และแทนที่ด้วยข้อมูลใหม่จากไฟล์ Excel
                                            </p>
                                        </div>
                                    </div>

                                    {/* หมายเหตุเกี่ยวกับโครงสร้างไฟล์ Excel */}
                                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                        <h3 className="text-sm font-semibold text-blue-900 mb-3 flex items-center">
                                            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                            </svg>
                                            โครงสร้างไฟล์ Excel และเงื่อนไข
                                        </h3>
                                        <div className="space-y-3 text-sm text-blue-800">
                                            <div>
                                                <p className="font-semibold mb-1">📋 โครงสร้างหัวตาราง (Row แรก):</p>
                                                <div className="bg-white rounded p-3 border border-blue-200 font-mono text-xs overflow-x-auto">
                                                    <table className="w-full">
                                                        <thead>
                                                            <tr className="bg-gray-100">
                                                                <th className="px-2 py-1 border">Column A</th>
                                                                <th className="px-2 py-1 border">Column B</th>
                                                                <th className="px-2 py-1 border">Column C</th>
                                                                <th className="px-2 py-1 border">Column D</th>
                                                                <th className="px-2 py-1 border">Column E</th>
                                                                <th className="px-2 py-1 border">Column F</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            <tr>
                                                                <td className="px-2 py-1 border">id</td>
                                                                <td className="px-2 py-1 border">barcode</td>
                                                                <td className="px-2 py-1 border">name</td>
                                                                <td className="px-2 py-1 border">price</td>
                                                                <td className="px-2 py-1 border">unit</td>
                                                                <td className="px-2 py-1 border">updated_date</td>
                                                            </tr>
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                            
                                            <div>
                                                <p className="font-semibold mb-1">⚠️ เงื่อนไขสำคัญ:</p>
                                                <ul className="list-disc list-inside space-y-1 ml-2">
                                                    <li><strong>Row แรก (Header):</strong> ระบบจะข้าม Row แรกอัตโนมัติ - ใช้เป็นหัวตารางเท่านั้น</li>
                                                    <li><strong>Row ที่ 2 เป็นต้นไป:</strong> ข้อมูลจริงที่จะถูก import</li>
                                                    <li><strong>ID (Column A):</strong> ต้องมีค่า, ต้องเป็นตัวเลข, ต้องไม่ซ้ำกัน</li>
                                                    <li><strong>Barcode (Column B):</strong> ถ้าว่างเปล่า ระบบจะสร้างให้อัตโนมัติ (EMPTY_timestamp_counter)</li>
                                                    <li><strong>Name (Column C):</strong> ชื่อสินค้า (ถ้าว่างจะใช้ค่าว่าง)</li>
                                                    <li><strong>Price (Column D):</strong> ราคา - ต้องเป็นตัวเลขถ้ามีค่า (ถ้าว่างจะใช้ 0)</li>
                                                    <li><strong>Unit (Column E):</strong> หน่วยสินค้า (ถ้าว่างจะใช้ "ชิ้น")</li>
                                                    <li><strong>Updated Date (Column F):</strong> วันที่อัพเดท (ถ้าว่างจะใช้วันที่ปัจจุบัน)</li>
                                                    <li><strong>Empty Rows:</strong> แถวที่ว่างเปล่าทั้งหมดจะถูกข้ามอัตโนมัติ</li>
                                                </ul>
                                            </div>

                                            <div>
                                                <p className="font-semibold mb-1">✅ ตัวอย่างไฟล์ Excel:</p>
                                                <div className="bg-white rounded p-3 border border-blue-200 font-mono text-xs overflow-x-auto">
                                                    <table className="w-full">
                                                        <thead>
                                                            <tr className="bg-gray-100">
                                                                <th className="px-2 py-1 border">id</th>
                                                                <th className="px-2 py-1 border">barcode</th>
                                                                <th className="px-2 py-1 border">name</th>
                                                                <th className="px-2 py-1 border">price</th>
                                                                <th className="px-2 py-1 border">unit</th>
                                                                <th className="px-2 py-1 border">updated_date</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            <tr>
                                                                <td className="px-2 py-1 border">1</td>
                                                                <td className="px-2 py-1 border">12345</td>
                                                                <td className="px-2 py-1 border">น้ำดื่ม</td>
                                                                <td className="px-2 py-1 border">10.00</td>
                                                                <td className="px-2 py-1 border">ขวด</td>
                                                                <td className="px-2 py-1 border">2024-01-01</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="px-2 py-1 border">2</td>
                                                                <td className="px-2 py-1 border">67890</td>
                                                                <td className="px-2 py-1 border">ขนมปัง</td>
                                                                <td className="px-2 py-1 border">20.00</td>
                                                                <td className="px-2 py-1 border">แพ็ค</td>
                                                                <td className="px-2 py-1 border">2024-01-01</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="px-2 py-1 border">3</td>
                                                                <td className="px-2 py-1 border"></td>
                                                                <td className="px-2 py-1 border">หมากฝรั่ง</td>
                                                                <td className="px-2 py-1 border">5.00</td>
                                                                <td className="px-2 py-1 border">ชิ้น</td>
                                                                <td className="px-2 py-1 border">2024-01-01</td>
                                                            </tr>
                                                        </tbody>
                                                    </table>
                                                </div>
                                                <p className="text-xs text-blue-700 mt-2 italic">
                                                    * Row แรก (header) จะถูกข้ามอัตโนมัติ, Row ที่ 2-4 เป็นข้อมูลจริง
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* File Upload */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            เลือกไฟล์ Excel (.xlsx หรือ .xls)
                                        </label>
                                        <input
                                            type="file"
                                            id="excel-file-input"
                                            accept=".xlsx,.xls"
                                            onChange={handleFileChange}
                                            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                        />
                                        {file && (
                                            <p className="mt-2 text-sm text-green-600">
                                                ✓ ไฟล์ที่เลือก: {file.name} ({(file.size / 1024).toFixed(2)} KB)
                                            </p>
                                        )}
                                    </div>

                                    {/* Preview Button */}
                                    {file && (
                                        <div className="flex gap-3">
                                            <button
                                                onClick={handlePreview}
                                                disabled={isPreviewing}
                                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {isPreviewing ? 'กำลังตรวจสอบ...' : 'ตรวจสอบข้อมูล'}
                                            </button>
                                        </div>
                                    )}

                                    {/* Preview Data */}
                                    {previewData && (
                                        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                                            <h3 className="text-lg font-semibold text-gray-900 mb-4">สรุปข้อมูล</h3>
                                            <div className="grid grid-cols-2 gap-4 mb-4">
                                                <div>
                                                    <p className="text-sm text-gray-600">จำนวนรายการทั้งหมด</p>
                                                    <p className="text-2xl font-bold text-gray-900">{previewData.total_rows || 0}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-600">จำนวนรายการที่ถูกต้อง</p>
                                                    <p className="text-2xl font-bold text-green-600">{previewData.valid_rows || 0}</p>
                                                </div>
                                            </div>

                                            {(errors.length > 0 || (previewData.errors && previewData.errors.length > 0)) && (
                                                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                                                    <h4 className="text-sm font-semibold text-red-800 mb-2">พบข้อผิดพลาด:</h4>
                                                    <ul className="list-disc list-inside text-sm text-red-700 space-y-1 max-h-60 overflow-y-auto">
                                                        {(previewData.errors || errors).map((error, index) => (
                                                            <li key={index}>{error}</li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}

                                            {(!previewData.errors || previewData.errors.length === 0) && errors.length === 0 && (
                                                <div className="space-y-3">
                                                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                                                        <p className="text-sm text-green-800">
                                                            ✓ ข้อมูลถูกต้อง พร้อมสำหรับการอัพเดท
                                                        </p>
                                                    </div>
                                                    <button
                                                        onClick={handleImport}
                                                        disabled={isImporting}
                                                        className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                                    >
                                                        {isImporting ? 'กำลังอัพเดท...' : 'ยืนยันการอัพเดท'}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Error Display (when no preview data) */}
                                    {!previewData && errors.length > 0 && (
                                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                                            <h4 className="text-sm font-semibold text-red-800 mb-2">เกิดข้อผิดพลาด:</h4>
                                            <ul className="list-disc list-inside text-sm text-red-700 space-y-1">
                                                {errors.map((error, index) => (
                                                    <li key={index}>{error}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    {/* Progress Bar */}
                                    {isImporting && (
                                        <div className="bg-white rounded-lg p-4 border border-gray-200">
                                            <div className="mb-2 flex justify-between text-sm">
                                                <span className="text-gray-700">กำลังอัพเดทข้อมูล...</span>
                                                <span className="text-gray-700">{importProgress}%</span>
                                            </div>
                                            <div className="w-full bg-gray-200 rounded-full h-2.5">
                                                <div
                                                    className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                                                    style={{ width: `${importProgress}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Import Result */}
                                    {importResult && (
                                        <div className={`rounded-lg p-4 border ${
                                            importResult.success
                                                ? 'bg-green-50 border-green-200'
                                                : 'bg-red-50 border-red-200'
                                        }`}>
                                            <p className={`font-semibold ${
                                                importResult.success ? 'text-green-800' : 'text-red-800'
                                            }`}>
                                                {importResult.success ? '✓ ' : '✗ '}
                                                {importResult.message}
                                            </p>
                                            {importResult.success && importResult.totalImported && (
                                                <p className="text-sm text-green-700 mt-2">
                                                    อัพเดทสำเร็จ {importResult.totalImported} รายการ
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Backup Tab */}
                            {activeTab === 'backup' && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {/* Backup Product Table */}
                                        <div className="border border-gray-200 rounded-lg p-6">
                                            <h3 className="text-lg font-semibold text-gray-900 mb-4">สำรองตาราง Product</h3>
                                            <p className="text-sm text-gray-600 mb-4">
                                                สำรองข้อมูลในตาราง product ทั้งหมดเป็นไฟล์ SQL
                                            </p>
                                            <button
                                                onClick={handleBackupProduct}
                                                disabled={isBackingUp}
                                                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {isBackingUp ? 'กำลังสำรอง...' : 'สำรองตาราง Product'}
                                            </button>
                                        </div>

                                        {/* Backup Full Database */}
                                        <div className="border border-gray-200 rounded-lg p-6">
                                            <h3 className="text-lg font-semibold text-gray-900 mb-4">สำรองฐานข้อมูลทั้งหมด</h3>
                                            <p className="text-sm text-gray-600 mb-4">
                                                สำรองฐานข้อมูลทั้งหมดด้วย mysqldump
                                            </p>
                                            <div className="mb-4">
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    ชื่อฐานข้อมูล
                                                </label>
                                                <input
                                                    type="text"
                                                    value={dbName}
                                                    onChange={(e) => setDbName(e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                    placeholder="project_kanokpol_db"
                                                />
                                            </div>
                                            <button
                                                onClick={handleBackupFull}
                                                disabled={isBackingUp}
                                                className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {isBackingUp ? 'กำลังสำรอง...' : 'สำรองฐานข้อมูลทั้งหมด'}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Backup Result */}
                                    {backupResult && (
                                        <div className={`rounded-lg p-4 border ${
                                            backupResult.success
                                                ? 'bg-green-50 border-green-200'
                                                : 'bg-red-50 border-red-200'
                                        }`}>
                                            <p className={`font-semibold ${
                                                backupResult.success ? 'text-green-800' : 'text-red-800'
                                            }`}>
                                                {backupResult.success ? '✓ ' : '✗ '}
                                                {backupResult.message}
                                            </p>
                                            {backupResult.success && backupResult.downloadUrl && (
                                                <a
                                                    href={backupResult.downloadUrl}
                                                    className="mt-3 inline-block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                                                >
                                                    ดาวน์โหลดไฟล์สำรอง
                                                </a>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
