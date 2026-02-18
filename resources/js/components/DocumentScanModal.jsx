import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { compressImageToMaxBytes } from '@/utils/compressImage';

const DocumentScanModal = ({ isOpen, onClose, onAddProducts, allProducts }) => {
    const [scanType, setScanType] = useState('gemini'); // 'gemini' or 'google-vision'
    const [scanFile, setScanFile] = useState(null);
    const [scanning, setScanning] = useState(false);
    const [compressing, setCompressing] = useState(false);
    const [scanError, setScanError] = useState(null);
    
    // Gemini state
    const [geminiResult, setGeminiResult] = useState(null);
    const [showGeminiResult, setShowGeminiResult] = useState(false);
    const [geminiStep, setGeminiStep] = useState(1); // 1: แสดง JSON, 2: เปรียบเทียบ
    const [geminiMatchedItems, setGeminiMatchedItems] = useState([]);
    const [geminiMatching, setGeminiMatching] = useState(false);
    
    // Google Vision state
    const [rawText, setRawText] = useState('');
    const [editableText, setEditableText] = useState('');
    const [parsedItems, setParsedItems] = useState([]);
    const [matchedItems, setMatchedItems] = useState([]);
    const [parsing, setParsing] = useState(false);
    const [showRawText, setShowRawText] = useState(false);
    const [comparisonStep, setComparisonStep] = useState(false); // สำหรับ Google Vision

    // Editable items state (สำหรับแก้ไขก่อนเพิ่มเข้า cart)
    const [editableMatchedItems, setEditableMatchedItems] = useState([]);

    if (!isOpen) return null;

    // จำกัดขนาดรูป Document Scan ไม่เกิน 3MB (พออ่านได้)
    const DOC_SCAN_MAX_MB = 3;
    const DOC_SCAN_MAX_BYTES = DOC_SCAN_MAX_MB * 1024 * 1024;

    // Handle file upload
    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            setScanError('กรุณาเลือกไฟล์รูปภาพ');
            e.target.value = '';
            return;
        }

        setScanError(null);
        setRawText('');
        setEditableText('');
        setParsedItems([]);
        setMatchedItems([]);
        setShowRawText(false);
        setGeminiResult(null);
        setShowGeminiResult(false);
        setGeminiStep(1);
        setGeminiMatchedItems([]);
        setComparisonStep(false);
        setEditableMatchedItems([]);

        let fileToUpload = file;
        if (file.size > DOC_SCAN_MAX_BYTES) {
            setCompressing(true);
            try {
                fileToUpload = await compressImageToMaxBytes(file, DOC_SCAN_MAX_BYTES);
            } catch (err) {
                setScanError(err.message || 'บีบอัดรูปไม่สำเร็จ');
                setCompressing(false);
                e.target.value = '';
                return;
            }
            setCompressing(false);
        }

        setScanFile(fileToUpload);
        setScanning(true);

        const formData = new FormData();
        formData.append('image', fileToUpload);
        formData.append('_token', document.querySelector('meta[name="csrf-token"]')?.content || '');

        try {
            if (scanType === 'gemini') {
                // Gemini scan
                const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';
                
                const response = await fetch('/document-scan/scan', {
                    method: 'POST',
                    body: formData,
                    credentials: 'same-origin',
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-CSRF-TOKEN': csrfToken,
                        'X-XSRF-TOKEN': csrfToken,
                        'Accept': 'application/json',
                    },
                });

                const responseText = await response.text();
                if (response.status === 413) {
                    throw new Error('Server จำกัดขนาดอัปโหลดต่ำกว่ารูปที่ส่ง (แม้รูปจะไม่เกิน 3MB) กรุณาลดขนาดหรือบีบอัดรูปให้เล็กลง หรือให้ผู้ดูแลเพิ่ม upload limit ที่ Server');
                }
                const contentType = response.headers.get('content-type');
                if (!contentType || !contentType.includes('application/json')) {
                    if (response.status === 419) {
                        throw new Error('CSRF token หมดอายุ กรุณา refresh หน้าเว็บและลองอีกครั้ง');
                    }
                    throw new Error('Server ส่ง response ที่ไม่ใช่ JSON. กรุณาลองอีกครั้ง หรือลดขนาดรูป');
                }
                const data = responseText ? JSON.parse(responseText) : {};

                if (!response.ok || !data.success) {
                    throw new Error(data.message || 'เกิดข้อผิดพลาดในการแสกนเอกสาร');
                }

                setGeminiResult({
                    rawJson: data.rawJson,
                    parsedJson: data.parsedJson
                });
                setShowGeminiResult(true);
                setGeminiStep(1);

            } else {
                // Google Vision scan
                const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';
                
                const response = await fetch('/document-scan/google-vision/scan', {
                    method: 'POST',
                    body: formData,
                    credentials: 'same-origin',
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-CSRF-TOKEN': csrfToken,
                        'X-XSRF-TOKEN': csrfToken,
                        'Accept': 'application/json',
                    },
                });

                const responseText = await response.text();
                if (response.status === 413) {
                    throw new Error('Server จำกัดขนาดอัปโหลดต่ำกว่ารูปที่ส่ง (แม้รูปจะไม่เกิน 3MB) กรุณาลดขนาดหรือบีบอัดรูปให้เล็กลง หรือให้ผู้ดูแลเพิ่ม upload limit ที่ Server');
                }
                const contentType = response.headers.get('content-type');
                if (!contentType || !contentType.includes('application/json')) {
                    if (response.status === 419) {
                        throw new Error('CSRF token หมดอายุ กรุณา refresh หน้าเว็บและลองอีกครั้ง');
                    }
                    throw new Error('Server ส่ง response ที่ไม่ใช่ JSON. กรุณาลองอีกครั้ง หรือลดขนาดรูป');
                }
                const data = responseText ? JSON.parse(responseText) : {};

                if (!response.ok || !data.success) {
                    throw new Error(data.message || 'เกิดข้อผิดพลาดในการแสกนเอกสาร');
                }

                setRawText(data.rawText);
                setEditableText(data.rawText);
                setShowRawText(true);
                setComparisonStep(false);
            }
        } catch (error) {
            setScanError(error.message || 'เกิดข้อผิดพลาดในการแสกนเอกสาร');
        } finally {
            setScanning(false);
        }
    };

    // Match Gemini JSON
    const handleMatchGeminiJson = async () => {
        if (!geminiResult || !geminiResult.parsedJson) {
            setScanError('ไม่มีข้อมูล JSON สำหรับ matching');
            return;
        }

        setGeminiMatching(true);
        setScanError(null);

        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';
            
            const response = await fetch('/document-scan/gemini/match', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRF-TOKEN': csrfToken,
                    'X-XSRF-TOKEN': csrfToken,
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    jsonData: geminiResult.parsedJson
                }),
            });

            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                if (response.status === 419) {
                    throw new Error('CSRF token หมดอายุ กรุณา refresh หน้าเว็บและลองอีกครั้ง');
                }
                throw new Error('Server ส่ง response ที่ไม่ใช่ JSON. กรุณาลองอีกครั้ง');
            }

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'เกิดข้อผิดพลาดในการ match');
            }

            const matched = data.matchedItems || [];
            setGeminiMatchedItems(matched);
            setEditableMatchedItems(matched.map(item => ({ ...item }))); // Copy สำหรับแก้ไข
            setGeminiStep(2); // ไปหน้าเปรียบเทียบ

        } catch (error) {
            setScanError(error.message || 'เกิดข้อผิดพลาดในการ match');
        } finally {
            setGeminiMatching(false);
        }
    };

    // Parse and match Google Vision text
    const handleParseAndMatch = async () => {
        if (!editableText.trim()) {
            setScanError('กรุณาใส่ข้อความ');
            return;
        }

        setParsing(true);
        setScanError(null);

        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';
            
            const response = await fetch('/document-scan/google-vision/parse-match', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRF-TOKEN': csrfToken,
                    'X-XSRF-TOKEN': csrfToken,
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    text: editableText
                }),
            });

            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                if (response.status === 419) {
                    throw new Error('CSRF token หมดอายุ กรุณา refresh หน้าเว็บและลองอีกครั้ง');
                }
                throw new Error('Server ส่ง response ที่ไม่ใช่ JSON. กรุณาลองอีกครั้ง');
            }

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'เกิดข้อผิดพลาดในการ parse และ match');
            }

            const matched = data.matchedItems || [];
            setParsedItems(data.items || []);
            setMatchedItems(matched);
            setEditableMatchedItems(matched.map(item => ({ ...item }))); // Copy สำหรับแก้ไข
            setComparisonStep(true); // แสดงหน้าเปรียบเทียบ

        } catch (error) {
            setScanError(error.message || 'เกิดข้อผิดพลาดในการ parse และ match');
        } finally {
            setParsing(false);
        }
    };

    // Update editable item
    const updateEditableItem = (index, field, value) => {
        const updated = [...editableMatchedItems];
        updated[index] = { ...updated[index], [field]: value };
        
        // ถ้าแก้ไขจำนวน ให้คำนวณ total ใหม่
        if (field === 'quantity') {
            const qty = parseFloat(value) || 0;
            updated[index].quantity = qty;
            if (updated[index].price) {
                updated[index].total = qty * updated[index].price;
            }
        }
        
        // ถ้าแก้ไขหน่วย ให้เช็ค product อีกครั้ง (อนาคต)
        if (field === 'unit') {
            updated[index].unit = value;
        }
        
        setEditableMatchedItems(updated);
    };

    // Change product for editable item
    const changeProduct = (index, productId) => {
        if (!productId) {
            // ถ้าเลือก "ไม่พบสินค้า" ให้ลบ product_id
            const updated = [...editableMatchedItems];
            updated[index] = {
                ...updated[index],
                product_id: null,
                barcode: null,
                name: updated[index].original_name,
                unit: updated[index].original_unit,
                price: updated[index].original_price,
                total: (updated[index].original_price || 0) * (updated[index].quantity || 0),
                match_reason: 'ไม่พบสินค้าที่ตรงกัน',
                confidence: 'low'
            };
            setEditableMatchedItems(updated);
            return;
        }

        const product = allProducts.find(p => p.id === parseInt(productId));
        if (product) {
            const updated = [...editableMatchedItems];
            updated[index] = {
                ...updated[index],
                product_id: product.id,
                barcode: product.code,
                name: product.name,
                unit: product.unit,
                price: product.price,
                total: (product.price || 0) * (updated[index].quantity || 0),
                match_reason: 'เลือกสินค้าด้วยตนเอง',
                confidence: 'manual'
            };
            setEditableMatchedItems(updated);
        }
    };

    // Add matched products to cart
    const handleAddMatchedProducts = () => {
        const productsToAdd = editableMatchedItems.filter(item => item.product_id);
        if (productsToAdd.length > 0) {
            onAddProducts(productsToAdd);
            onClose();
        }
    };

    // Close Gemini result
    const closeGeminiResult = () => {
        setShowGeminiResult(false);
        setGeminiResult(null);
        setGeminiStep(1);
        setGeminiMatchedItems([]);
    };

    // Get products for dropdown (สำหรับเลือกสินค้าอื่น)
    const getProductsForDropdown = (item) => {
        // ถ้ามี original_name ให้ filter สินค้าที่ชื่อคล้ายกัน
        if (item.original_name) {
            const searchName = item.original_name.toLowerCase().trim();
            return allProducts.filter(p => 
                p.name.toLowerCase().includes(searchName) || 
                searchName.includes(p.name.toLowerCase())
            ).slice(0, 20); // จำกัด 20 รายการ
        }
        return allProducts.slice(0, 20);
    };

    return createPortal(
        <div className="fixed inset-0 z-[9999] overflow-y-auto">
            <div className="flex items-start justify-center min-h-screen pt-4 sm:pt-16 px-4 pb-20 text-center sm:block sm:p-0">
                <div 
                    className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity" 
                    onClick={onClose}
                    aria-hidden="true"
                ></div>
                <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                <div 
                    className="inline-block align-top mt-4 sm:mt-0 sm:align-middle glass-panel rounded-3xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:max-w-4xl w-full relative border border-white/40 z-[10000]"
                    onClick={e => e.stopPropagation()}
                >
                    <div className="p-8">
                        {/* Header */}
                        <div className="flex justify-between items-center mb-8">
                            <h3 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 drop-shadow-sm">
                                แสกนเอกสารด้วย AI
                            </h3>
                            <button
                                onClick={onClose}
                                className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-white/50 rounded-full"
                            >
                                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Toggle - แสดงเฉพาะตอนที่ยังไม่ถึงขั้นตอนเปรียบเทียบ */}
                        {((scanType === 'gemini' && geminiStep === 1) || (scanType === 'google-vision' && !comparisonStep)) && (
                            <div className="mb-6 flex justify-center">
                                <div className="inline-flex bg-gray-100/50 backdrop-blur-sm p-1 rounded-2xl border border-gray-200/50">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setScanType('gemini');
                                            setRawText('');
                                            setEditableText('');
                                            setParsedItems([]);
                                            setMatchedItems([]);
                                            setShowRawText(false);
                                            setGeminiResult(null);
                                            setShowGeminiResult(false);
                                            setGeminiStep(1);
                                            setGeminiMatchedItems([]);
                                            setComparisonStep(false);
                                            setEditableMatchedItems([]);
                                        }}
                                        className={`px-6 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
                                            scanType === 'gemini'
                                                ? 'bg-white text-indigo-600 shadow-sm'
                                                : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                    >
                                        Gemini AI
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setScanType('google-vision');
                                            setGeminiResult(null);
                                            setShowGeminiResult(false);
                                            setGeminiStep(1);
                                            setGeminiMatchedItems([]);
                                            setComparisonStep(false);
                                            setEditableMatchedItems([]);
                                        }}
                                        className={`px-6 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
                                            scanType === 'google-vision'
                                                ? 'bg-white text-emerald-600 shadow-sm'
                                                : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                    >
                                        Google Vision
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Upload Area - แสดงเฉพาะตอนที่ยังไม่แสกน */}
                        {!showGeminiResult && !showRawText && !comparisonStep && (
                            <div className="border-2 border-dashed border-indigo-200 bg-white/30 rounded-3xl p-10 text-center hover:border-indigo-400 hover:bg-white/50 transition-all cursor-pointer relative group">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                    disabled={scanning || compressing}
                                />
                                {compressing ? (
                                    <div className="flex flex-col items-center">
                                        <svg className="animate-spin w-12 h-12 text-indigo-500 mb-3" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                        <p className="text-indigo-700 font-medium">กำลังบีบอัดรูปให้ไม่เกิน 3MB...</p>
                                    </div>
                                ) : (
                                <div className="flex flex-col items-center group-hover:scale-105 transition-transform duration-300">
                                    <div className="h-24 w-24 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center mb-6 shadow-sm group-hover:bg-indigo-100 transition-colors">
                                        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                                        </svg>
                                    </div>
                                    <p className="text-xl font-bold text-gray-700">คลิกเพื่อเลือกไฟล์</p>
                                    <p className="text-base text-gray-500 mt-2">หรือลากไฟล์มาวางที่นี่</p>
                                    <p className="text-sm text-indigo-400 mt-4 font-medium bg-indigo-50 px-3 py-1 rounded-full inline-block">
                                        รองรับไฟล์รูปภาพ (รูปเกิน 3MB จะบีบอัดอัตโนมัติ)
                                    </p>
                                </div>
                                )}
                            </div>
                        )}

                        {/* Loading Skeleton */}
                        {(scanning || geminiMatching || parsing) && (
                            <div className="space-y-6 animate-pulse">
                                <div className="h-4 bg-gray-200/50 rounded w-3/4"></div>
                                <div className="h-32 bg-gray-200/50 rounded-2xl"></div>
                                <div className="flex justify-center">
                                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-200 border-t-indigo-600"></div>
                                </div>
                                <p className="text-center text-gray-500 font-medium">กำลังประมวลผล...</p>
                            </div>
                        )}

                        {/* Error Message */}
                        {scanError && (
                            <div className="bg-red-50/80 backdrop-blur-sm border border-red-200 text-red-700 px-6 py-4 rounded-xl flex items-start animate-shake mb-6">
                                <svg className="w-6 h-6 mr-3 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                                </svg>
                                <div>
                                    <p className="font-bold">เกิดข้อผิดพลาด</p>
                                    <p>{scanError}</p>
                                </div>
                            </div>
                        )}

                        {/* Gemini Step 1: แสดง JSON */}
                        {scanType === 'gemini' && showGeminiResult && geminiResult && geminiStep === 1 && (
                            <div className="animate-fade-in-up">
                                <div className="flex justify-between items-center mb-4">
                                    <h4 className="text-lg font-bold text-gray-800">ผลการแสกน (Step 1/2)</h4>
                                </div>
                                <div className="bg-white/60 backdrop-blur-sm border border-gray-200/50 rounded-2xl p-6 overflow-x-auto mb-6 shadow-inner">
                                    <pre className="text-xs whitespace-pre-wrap text-gray-800 font-mono">{JSON.stringify(geminiResult.parsedJson, null, 2)}</pre>
                                </div>
                                <button
                                    onClick={handleMatchGeminiJson}
                                    disabled={geminiMatching}
                                    className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold transition-all shadow-lg hover:shadow-indigo-500/30 disabled:opacity-50 disabled:cursor-not-allowed transform hover:-translate-y-0.5"
                                >
                                    {geminiMatching ? 'กำลัง Matching...' : 'ตรวจสอบและเปรียบเทียบข้อมูล'}
                                </button>
                            </div>
                        )}

                        {/* Google Vision Raw Text Editor */}
                        {scanType === 'google-vision' && showRawText && !comparisonStep && (
                            <div className="animate-fade-in-up">
                                <div className="flex justify-between items-center mb-4">
                                    <h4 className="text-lg font-bold text-gray-800">ข้อความที่ได้ (แก้ไขได้)</h4>
                                </div>
                                <textarea
                                    value={editableText}
                                    onChange={(e) => setEditableText(e.target.value)}
                                    className="glass-input w-full h-48 px-4 py-3 rounded-xl text-sm font-mono mb-6"
                                    placeholder="ข้อความที่แสกนได้..."
                                />
                                <button
                                    onClick={handleParseAndMatch}
                                    disabled={parsing || !editableText.trim()}
                                    className="w-full px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl font-bold transition-all shadow-lg hover:shadow-emerald-500/30 disabled:opacity-50 disabled:cursor-not-allowed transform hover:-translate-y-0.5"
                                >
                                    {parsing ? 'กำลังประมวลผล...' : 'วิเคราะห์และจับคู่สินค้า'}
                                </button>
                            </div>
                        )}

                        {/* Comparison View */}
                        {((scanType === 'gemini' && geminiStep === 2 && editableMatchedItems.length > 0) || 
                          (scanType === 'google-vision' && comparisonStep && editableMatchedItems.length > 0)) && (
                            <div className="animate-fade-in-up">
                                <div className="flex justify-between items-center mb-6">
                                    <h4 className="text-lg font-bold text-gray-800">
                                        เปรียบเทียบรายการ ({editableMatchedItems.length} รายการ)
                                    </h4>
                                    <button
                                        onClick={() => {
                                            if (scanType === 'gemini') {
                                                setGeminiStep(1);
                                            } else {
                                                setComparisonStep(false);
                                            }
                                        }}
                                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors"
                                    >
                                        ← ย้อนกลับ
                                    </button>
                                </div>

                                <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
                                    {editableMatchedItems.map((item, index) => {
                                        const originalItem = scanType === 'gemini' 
                                            ? (geminiResult?.parsedJson?.items?.[index] || {})
                                            : (parsedItems[index] || {});
                                        
                                        return (
                                            <div
                                                key={index}
                                                className={`p-5 rounded-2xl border-2 backdrop-blur-sm transition-all hover:shadow-md ${
                                                    item.product_id
                                                        ? 'bg-green-50/50 border-green-200/60'
                                                        : 'bg-amber-50/50 border-amber-200/60'
                                                }`}
                                            >
                                                {/* Header */}
                                                <div className="flex items-center gap-3 mb-4">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white shadow-sm ${
                                                        item.product_id ? 'bg-green-500' : 'bg-amber-500'
                                                    }`}>
                                                        {index + 1}
                                                    </div>
                                                    <span className={`font-bold ${item.product_id ? 'text-green-700' : 'text-amber-700'}`}>
                                                        {item.product_id ? 'จับคู่สำเร็จ' : 'ยังไม่พบสินค้า'}
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                                    {/* ข้อมูลเดิม */}
                                                    <div className="bg-white/60 p-4 rounded-xl border border-gray-100">
                                                        <h5 className="font-bold text-gray-500 text-xs uppercase tracking-wider mb-3">จากเอกสาร</h5>
                                                        <div className="space-y-2 text-sm text-gray-700">
                                                            <div><span className="font-semibold text-gray-900">ชื่อ:</span> {item.original_name || originalItem.name || '-'}</div>
                                                            <div><span className="font-semibold text-gray-900">จำนวน:</span> {item.original_quantity || originalItem.quantity || '-'}</div>
                                                            <div><span className="font-semibold text-gray-900">หน่วย:</span> {item.original_unit || originalItem.unit || '-'}</div>
                                                            <div><span className="font-semibold text-gray-900">ราคา:</span> {item.original_price || originalItem.price ? `${(item.original_price || originalItem.price).toLocaleString()} บาท` : '-'}</div>
                                                        </div>
                                                    </div>

                                                    {/* ข้อมูลที่ Match */}
                                                    <div className="bg-white/80 p-4 rounded-xl border border-indigo-100 shadow-sm">
                                                        <h5 className="font-bold text-indigo-600 text-xs uppercase tracking-wider mb-3">ในระบบ</h5>
                                                        <div className="space-y-3 text-sm">
                                                            <div><span className="font-semibold text-gray-900">ชื่อสินค้า:</span> {item.name || '-'}</div>
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-semibold text-gray-900">จำนวน:</span> 
                                                                <input
                                                                    type="number"
                                                                    min="0"
                                                                    step="0.01"
                                                                    value={item.quantity || 0}
                                                                    onChange={(e) => updateEditableItem(index, 'quantity', e.target.value)}
                                                                    className="glass-input w-24 px-2 py-1 text-center font-bold"
                                                                />
                                                                <span className="text-gray-500">{item.unit || ''}</span>
                                                            </div>
                                                            <div><span className="font-semibold text-gray-900">ราคา:</span> {item.price ? `${item.price.toLocaleString()} บาท` : '-'}</div>
                                                            <div className="font-bold text-indigo-700 border-t border-indigo-100 pt-2 mt-2">
                                                                รวม: {item.total ? `${item.total.toLocaleString()} บาท` : '-'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* เลือกสินค้าอื่น */}
                                                <div>
                                                    <label className="block text-sm font-bold text-gray-700 mb-2">
                                                        {item.product_id ? 'เปลี่ยนสินค้า (ถ้าไม่ถูกต้อง):' : 'เลือกสินค้าเอง:'}
                                                    </label>
                                                    <select
                                                        value={item.product_id || ''}
                                                        onChange={(e) => changeProduct(index, e.target.value)}
                                                        className="glass-input w-full px-4 py-2.5 rounded-xl text-sm"
                                                    >
                                                        <option value="">-- เลือกสินค้า --</option>
                                                        {getProductsForDropdown(item).map(product => (
                                                            <option key={product.id} value={product.id}>
                                                                {product.name} ({product.unit}) - {product.price?.toLocaleString()} บาท
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100/50">
                            <button
                                onClick={onClose}
                                className="px-6 py-3 rounded-xl text-gray-700 font-bold hover:bg-gray-100/80 transition-colors"
                            >
                                ยกเลิก
                            </button>
                            {editableMatchedItems.some(item => item.product_id) && (
                                <button
                                    onClick={handleAddMatchedProducts}
                                    className="px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-xl font-bold transition-all shadow-lg hover:shadow-green-500/30 transform hover:-translate-y-0.5 flex items-center gap-2"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                    เพิ่มสินค้า {editableMatchedItems.filter(item => item.product_id).length} รายการ
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default DocumentScanModal;
