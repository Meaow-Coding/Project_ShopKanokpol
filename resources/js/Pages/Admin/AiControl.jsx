import React, { useState, useEffect } from 'react';
import { Head, usePage } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { compressImageToMaxBytes } from '@/utils/compressImage';

export default function AiControl({ currentPrompt, defaultPrompt }) {
    const [prompt, setPrompt] = useState(currentPrompt || '');
    const [testImage, setTestImage] = useState(null);
    const [testImagePreview, setTestImagePreview] = useState(null);
    const [saving, setSaving] = useState(false);
    const [testing, setTesting] = useState(false);
    const [testResponse, setTestResponse] = useState(null);
    const [matchedProducts, setMatchedProducts] = useState([]);
    const [allProducts, setAllProducts] = useState([]);
    const [loadingProducts, setLoadingProducts] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [compressing, setCompressing] = useState(false);

    useEffect(() => {
        setPrompt(currentPrompt || '');
    }, [currentPrompt]);

    // ดึงรายการสินค้าทั้งหมด
    useEffect(() => {
        const fetchAllProducts = async () => {
            try {
                const response = await fetch('/api/products/all');
                const data = await response.json();
                setAllProducts(data.products || []);
            } catch (error) {
                console.error('Error fetching products:', error);
                setError('ไม่สามารถโหลดข้อมูลสินค้าได้');
            } finally {
                setLoadingProducts(false);
            }
        };

        fetchAllProducts();
    }, []);

    const MAX_IMAGE_SIZE_MB = 3;
    const MAX_IMAGE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;

    const handleTestImageChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            setError('กรุณาเลือกไฟล์รูปภาพ');
            e.target.value = '';
            return;
        }
        setError(null);
        if (file.size > MAX_IMAGE_BYTES) {
            setCompressing(true);
            setTestImage(null);
            setTestImagePreview(null);
            try {
                const compressed = await compressImageToMaxBytes(file, MAX_IMAGE_BYTES);
                setTestImage(compressed);
                const reader = new FileReader();
                reader.onloadend = () => setTestImagePreview(reader.result);
                reader.readAsDataURL(compressed);
            } catch (err) {
                setError(err.message || 'บีบอัดรูปไม่สำเร็จ');
            } finally {
                setCompressing(false);
            }
        } else {
            setTestImage(file);
            const reader = new FileReader();
            reader.onloadend = () => setTestImagePreview(reader.result);
            reader.readAsDataURL(file);
        }
        e.target.value = '';
    };

    const handleRemoveTestImage = () => {
        setTestImage(null);
        setTestImagePreview(null);
    };

    const handleSave = async () => {
        if (!prompt.trim()) {
            setError('กรุณากรอก prompt');
            return;
        }

        setSaving(true);
        setError(null);
        setSuccess(null);

        try {
            const formData = new FormData();
            formData.append('prompt', prompt);
            formData.append('_token', document.querySelector('meta[name="csrf-token"]')?.content || '');

            const res = await fetch('/admin/ai-control/save-prompt', {
                method: 'POST',
                body: formData,
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(data.message || 'เกิดข้อผิดพลาดในการบันทึก');
            }

            setSuccess(data.message || 'บันทึก prompt สำเร็จ');
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            setError(err.message || 'เกิดข้อผิดพลาดในการบันทึก');
        } finally {
            setSaving(false);
        }
    };

    const handleReset = async () => {
        if (!confirm('คุณต้องการรีเซ็ต prompt เป็นค่าเริ่มต้นหรือไม่?')) {
            return;
        }

        setSaving(true);
        setError(null);
        setSuccess(null);

        try {
            const formData = new FormData();
            formData.append('_token', document.querySelector('meta[name="csrf-token"]')?.content || '');

            const res = await fetch('/admin/ai-control/reset-prompt', {
                method: 'POST',
                body: formData,
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(data.message || 'เกิดข้อผิดพลาดในการรีเซ็ต');
            }

            setPrompt(data.prompt || defaultPrompt);
            setSuccess(data.message || 'รีเซ็ต prompt สำเร็จ');
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            setError(err.message || 'เกิดข้อผิดพลาดในการรีเซ็ต');
        } finally {
            setSaving(false);
        }
    };

    const handleTest = async () => {
        if (!prompt.trim()) {
            setError('กรุณากรอก prompt');
            return;
        }

        if (!testImage) {
            setError('กรุณาอัพโหลดรูปภาพเพื่อทดสอบ');
            return;
        }

        setTesting(true);
        setError(null);
        setTestResponse(null);

        try {
            const formData = new FormData();
            formData.append('prompt', prompt);
            formData.append('image', testImage);
            formData.append('_token', document.querySelector('meta[name="csrf-token"]')?.content || '');

            const res = await fetch('/admin/ai-control/test-prompt', {
                method: 'POST',
                body: formData,
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const responseText = await res.text();
            let data;
            try {
                data = responseText ? JSON.parse(responseText) : {};
            } catch {
                if (res.status === 413) {
                    throw new Error('Server จำกัดขนาดอัปโหลดต่ำกว่ารูปที่ส่ง (แม้รูปจะไม่เกิน 3MB) กรุณาลดขนาดหรือบีบอัดรูปให้เล็กลง หรือให้ผู้ดูแลเพิ่ม upload limit ที่ Server');
                }
                throw new Error('Server ส่ง response ที่ไม่ใช่ JSON. กรุณาลองอีกครั้ง หรือลดขนาดรูป');
            }

            if (!res.ok || !data.success) {
                throw new Error(data.message || 'เกิดข้อผิดพลาดในการทดสอบ');
            }

            setTestResponse(data.response);
            
            // Parse JSON และจับคู่สินค้าด้วย AI (Pre-filter + AI)
            try {
                let jsonString = data.response;
                
                // ลบ markdown code blocks ถ้ามี
                jsonString = jsonString.replace(/```json\s*/g, '');
                jsonString = jsonString.replace(/```\s*/g, '');
                jsonString = jsonString.trim();
                
                // ลอง parse JSON
                const jsonData = JSON.parse(jsonString);
                
                // ใช้ AI matching (Pre-filter + AI)
                const matched = await matchProductsWithAI(jsonData);
                setMatchedProducts(matched);
            } catch (parseError) {
                console.error('Error parsing JSON:', parseError);
                setMatchedProducts([]);
            }
        } catch (err) {
            setError(err.message || 'เกิดข้อผิดพลาดในการทดสอบ');
            setMatchedProducts([]);
        } finally {
            setTesting(false);
        }
    };

    // Helper: Normalize spacing (ลบ space หลายตัว, แปลงเป็น space เดียว)
    const normalizeSpacing = (text) => {
        return text.replace(/\s+/g, ' ').trim();
    };

    // Helper: Normalize สำหรับ matching (ลบ space ทั้งหมดเพื่อเปรียบเทียบ)
    const normalizeForMatching = (text) => {
        return text.replace(/\s+/g, '').toLowerCase();
    };

    // Pre-filter: หาสินค้าที่อาจจะตรงกัน (รองรับตัวย่อ, สลับตำแหน่ง, spacing)
    const preFilterProducts = (scannedName, scannedUnit, products, maxResults = 10) => {
        // Normalize spacing ก่อน
        const normalizedScannedName = normalizeSpacing(scannedName.toLowerCase());
        const normalizedScannedUnit = normalizeSpacing((scannedUnit || '').toLowerCase());
        
        // สำหรับ matching แบบไม่มี space
        const scannedNameNoSpace = normalizeForMatching(scannedName);
        const scannedUnitNoSpace = normalizeForMatching(scannedUnit);
        
        const candidates = [];

        for (const product of products) {
            const productName = normalizeSpacing((product.name || '').toLowerCase());
            const productUnit = normalizeSpacing((product.unit || '').toLowerCase());
            
            // สำหรับ matching แบบไม่มี space
            const productNameNoSpace = normalizeForMatching(product.name || '');
            const productUnitNoSpace = normalizeForMatching(product.unit || '');

            let nameScore = 0;
            let unitScore = 0;

            // ตรวจสอบชื่อสินค้า (รองรับตัวย่อ, สลับตำแหน่ง, spacing)
            // 1. ตรงกัน 100% (มี space)
            if (productName === normalizedScannedName) {
                nameScore = 100; // ตรงกัน 100%
            }
            // 2. ตรงกัน 100% (ไม่มี space)
            else if (productNameNoSpace === scannedNameNoSpace && scannedNameNoSpace.length > 0) {
                nameScore = 95; // ตรงกันแต่ spacing ต่างกัน
            }
            // 3. มีส่วนที่เหมือนกัน (มี space)
            else if (productName.includes(normalizedScannedName) || normalizedScannedName.includes(productName)) {
                nameScore = 80; // มีส่วนที่เหมือนกัน
            }
            // 4. มีส่วนที่เหมือนกัน (ไม่มี space)
            else if (productNameNoSpace.includes(scannedNameNoSpace) || scannedNameNoSpace.includes(productNameNoSpace)) {
                nameScore = 75; // มีส่วนที่เหมือนกันแต่ spacing ต่างกัน
            }
            else {
                // ตรวจสอบตัวย่อ (เช่น "นม" กับ "นมสด")
                const scannedWords = normalizedScannedName.split(/\s+/);
                const productWords = productName.split(/\s+/);
                
                let matchedWords = 0;
                scannedWords.forEach(word => {
                    if (productWords.some(pw => pw.includes(word) || word.includes(pw))) {
                        matchedWords++;
                    }
                });
                
                if (matchedWords > 0) {
                    nameScore = (matchedWords / Math.max(scannedWords.length, productWords.length)) * 70;
                }

                // ตรวจสอบสลับตำแหน่ง (เช่น "น้ำดื่ม" กับ "ดื่มน้ำ")
                const scannedChars = normalizedScannedName.replace(/\s+/g, '').split('').sort().join('');
                const productChars = productName.replace(/\s+/g, '').split('').sort().join('');
                
                if (scannedChars === productChars && scannedChars.length > 0) {
                    nameScore = Math.max(nameScore, 60); // ตัวอักษรเหมือนกันแต่สลับตำแหน่ง
                }
            }

            // ตรวจสอบหน่วยสินค้า (รองรับตัวย่อ, spacing)
            if (normalizedScannedUnit && productUnit) {
                // 1. ตรงกัน 100% (มี space)
                if (productUnit === normalizedScannedUnit) {
                    unitScore = 100;
                }
                // 2. ตรงกัน 100% (ไม่มี space)
                else if (productUnitNoSpace === scannedUnitNoSpace && scannedUnitNoSpace.length > 0) {
                    unitScore = 95; // ตรงกันแต่ spacing ต่างกัน
                }
                // 3. มีส่วนที่เหมือนกัน (มี space)
                else if (productUnit.includes(normalizedScannedUnit) || normalizedScannedUnit.includes(productUnit)) {
                    unitScore = 80;
                }
                // 4. มีส่วนที่เหมือนกัน (ไม่มี space)
                else if (productUnitNoSpace.includes(scannedUnitNoSpace) || scannedUnitNoSpace.includes(productUnitNoSpace)) {
                    unitScore = 75; // มีส่วนที่เหมือนกันแต่ spacing ต่างกัน
                }
                else {
                    // ตรวจสอบตัวย่อหน่วย (เช่น "ขวด" กับ "ขวดเล็ก")
                    const scannedUnitWords = normalizedScannedUnit.split(/\s+/);
                    const productUnitWords = productUnit.split(/\s+/);
                    
                    let matchedUnitWords = 0;
                    scannedUnitWords.forEach(word => {
                        if (productUnitWords.some(puw => puw.includes(word) || word.includes(puw))) {
                            matchedUnitWords++;
                        }
                    });
                    
                    if (matchedUnitWords > 0) {
                        unitScore = (matchedUnitWords / Math.max(scannedUnitWords.length, productUnitWords.length)) * 60;
                    }
                }
            } else if (!normalizedScannedUnit || !productUnit) {
                unitScore = 50; // ไม่มีหน่วย = ให้คะแนนกลางๆ
            }

            // คำนวณคะแนนรวม (ชื่อ 70%, หน่วย 30%)
            const totalScore = (nameScore * 0.7) + (unitScore * 0.3);

            if (totalScore > 30) { // เก็บแค่ที่คะแนน > 30%
                candidates.push({
                    product: product,
                    score: totalScore,
                    nameScore: nameScore,
                    unitScore: unitScore
                });
            }
        }

        // เรียงตามคะแนนและเลือก top N
        candidates.sort((a, b) => b.score - a.score);
        return candidates.slice(0, maxResults).map(c => c.product);
    };

    // ฟังก์ชันจับคู่สินค้าด้วย AI (ใช้ Pre-filter ก่อน)
    const matchProductsWithAI = async (jsonData) => {
        if (!jsonData || !jsonData.items || !Array.isArray(jsonData.items)) {
            return [];
        }

        const allMatched = [];

        for (const item of jsonData.items) {
            const itemName = (item.name || '').trim();
            const itemUnit = (item.unit || '').trim();
            const quantity = parseInt(item.quantity) || 0;

            if (!itemName) continue;

            // Pre-filter: หา 5-10 สินค้าที่ใกล้เคียง
            const filteredProducts = preFilterProducts(itemName, itemUnit, allProducts, 10);

            if (filteredProducts.length === 0) {
                continue; // ไม่พบสินค้าที่ใกล้เคียง
            }

            // ถ้ามีแค่ 1 รายการและคะแนนสูงมาก ให้ใช้เลย (ไม่ต้องส่ง AI)
            if (filteredProducts.length === 1) {
                const product = filteredProducts[0];
                allMatched.push({
                    product_id: product.id,
                    barcode: product.code,
                    name: product.name,
                    unit: product.unit,
                    quantity: quantity,
                    price: product.price,
                    total: quantity * product.price,
                    original_name: itemName,
                    original_unit: itemUnit,
                    confidence: 100,
                    matching_reason: 'พบสินค้าเดียวที่ใกล้เคียง',
                });
                continue;
            }

            // ถ้ามีหลายรายการ ให้ส่ง AI จับคู่
            try {
                const formData = new FormData();
                formData.append('scanned_item', JSON.stringify({
                    name: itemName,
                    unit: itemUnit,
                    quantity: quantity
                }));
                formData.append('filtered_products', JSON.stringify(filteredProducts.map(p => ({
                    id: p.id,
                    code: p.code,
                    name: p.name,
                    unit: p.unit,
                    price: p.price
                }))));
                formData.append('_token', document.querySelector('meta[name="csrf-token"]')?.content || '');

                const res = await fetch('/admin/ai-control/match-product', {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                });

                const data = await res.json();

                if (res.ok && data.success && data.matched_item) {
                    const matched = data.matched_item;
                    const product = filteredProducts.find(p => p.id === matched.product_id);
                    allMatched.push({
                        product_id: matched.product_id,
                        barcode: matched.barcode,
                        name: matched.matched_name || product?.name || '',
                        unit: matched.matched_unit || product?.unit || '',
                        quantity: quantity,
                        price: matched.price || product?.price || 0,
                        total: quantity * (matched.price || product?.price || 0),
                        original_name: itemName,
                        original_unit: itemUnit,
                        confidence: matched.confidence || 0,
                        matching_reason: matched.matching_reason || '',
                    });
                }
            } catch (error) {
                console.error('AI Matching Error:', error);
            }
        }

        return allMatched;
    };

    // ฟังก์ชันค้นหาสินค้าที่ตรงกัน
    const findMatchingProduct = (searchName, searchUnit, products) => {
        const normalizedSearchName = searchName.toLowerCase().trim();
        const normalizedSearchUnit = (searchUnit || '').toLowerCase().trim();

        for (const product of products) {
            const productName = (product.name || '').toLowerCase().trim();
            const productUnit = (product.unit || '').toLowerCase().trim();

            // ตรวจสอบว่าชื่อตรงกัน 100%
            if (productName === normalizedSearchName) {
                if (normalizedSearchUnit && productUnit) {
                    if (productUnit === normalizedSearchUnit) {
                        return product;
                    }
                } else {
                    return product;
                }
            }

            // ตรวจสอบความคล้ายกัน (ใช้ Levenshtein distance แบบง่าย)
            const similarity = calculateSimilarity(productName, normalizedSearchName);
            if (similarity > 70) {
                if (normalizedSearchUnit && productUnit) {
                    if (productUnit === normalizedSearchUnit || 
                        productUnit.includes(normalizedSearchUnit) || 
                        normalizedSearchUnit.includes(productUnit)) {
                        return product;
                    }
                } else {
                    return product;
                }
            }

            // ตรวจสอบว่าชื่อสอดคล้องกัน
            if (productName.includes(normalizedSearchName) || normalizedSearchName.includes(productName)) {
                if (normalizedSearchUnit && productUnit) {
                    if (productUnit === normalizedSearchUnit || 
                        productUnit.includes(normalizedSearchUnit) || 
                        normalizedSearchUnit.includes(productUnit)) {
                        return product;
                    }
                } else {
                    return product;
                }
            }
        }

        return null;
    };

    // ฟังก์ชันคำนวณความคล้ายกัน (Levenshtein distance แบบง่าย)
    const calculateSimilarity = (str1, str2) => {
        if (str1 === str2) return 100;
        if (!str1 || !str2) return 0;

        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;

        if (longer.length === 0) return 100;

        const distance = levenshteinDistance(str1, str2);
        return ((longer.length - distance) / longer.length) * 100;
    };

    // Levenshtein distance algorithm
    const levenshteinDistance = (str1, str2) => {
        const matrix = [];

        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }

        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }

        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }

        return matrix[str2.length][str1.length];
    };

    const handleCopyResponse = () => {
        if (testResponse) {
            navigator.clipboard.writeText(testResponse);
            alert('คัดลอกแล้ว');
        }
    };

    return (
        <AppLayout title="จัดการ Prompt สำหรับ Document Scan">
            <Head title="จัดการ Prompt สำหรับ Document Scan" />
            
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    {/* Header */}
                    <div className="mb-6">
                        <h1 className="text-3xl font-bold text-gray-900">จัดการ Prompt สำหรับ Document Scan</h1>
                        <p className="mt-2 text-gray-600">ตั้งค่าเงื่อนไขการอ่านและการแปลงรายการสินค้าจากเอกสาร</p>
                    </div>

                    {/* Prompt Editor */}
                    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6 mb-6">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-semibold text-gray-900">Prompt สำหรับการแสกนเอกสาร</h2>
                            <button
                                onClick={handleReset}
                                disabled={saving}
                                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                            >
                                รีเซ็ตเป็นค่าเริ่มต้น
                            </button>
                        </div>

                        <div className="mb-4">
                            <label htmlFor="prompt" className="block text-sm font-medium text-gray-700 mb-2">
                                Prompt คำสั่ง
                            </label>
                            <textarea
                                id="prompt"
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                rows={12}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm font-mono"
                                placeholder="พิมพ์ prompt คำสั่งสำหรับการแสกนเอกสาร..."
                            />
                            <p className="mt-2 text-xs text-gray-500">
                                {prompt.length}/10000 ตัวอักษร
                            </p>
                        </div>

                        {/* Messages */}
                        {error && (
                            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                                {error}
                            </div>
                        )}

                        {success && (
                            <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
                                {success}
                            </div>
                        )}

                        {/* Save Button */}
                        <div className="flex justify-end">
                            <button
                                onClick={handleSave}
                                disabled={saving || !prompt.trim()}
                                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors flex items-center gap-2"
                            >
                                {saving ? (
                                    <>
                                        <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        กำลังบันทึก...
                                    </>
                                ) : (
                                    'บันทึก Prompt'
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Test Section */}
                    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6">
                        <h2 className="text-xl font-semibold text-gray-900 mb-4">ทดสอบ Prompt</h2>
                        
                        <div className="mb-4">
                            <label htmlFor="test-image" className="block text-sm font-medium text-gray-700 mb-2">
                                อัพโหลดรูปภาพเอกสารเพื่อทดสอบ
                            </label>
                            {compressing ? (
                                <div className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg bg-gray-50">
                                    <svg className="animate-spin w-10 h-10 mb-3 text-blue-500" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    <p className="text-sm text-gray-600">กำลังบีบอัดรูปให้ไม่เกิน 3MB...</p>
                                </div>
                            ) : !testImagePreview ? (
                                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
                                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                        <svg className="w-10 h-10 mb-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                        </svg>
                                        <p className="mb-2 text-sm text-gray-500">
                                            <span className="font-semibold">คลิกเพื่ออัพโหลด</span> หรือลากไฟล์มาวาง
                                        </p>
                                        <p className="text-xs text-gray-500">PNG, JPG, GIF (รูปเกิน 3MB จะบีบอัดอัตโนมัติ)</p>
                                    </div>
                                    <input
                                        id="test-image"
                                        type="file"
                                        accept="image/*"
                                        onChange={handleTestImageChange}
                                        className="hidden"
                                        disabled={compressing}
                                    />
                                </label>
                            ) : (
                                <div className="relative">
                                    <img
                                        src={testImagePreview}
                                        alt="Preview"
                                        className="max-h-64 rounded-lg border border-gray-300"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleRemoveTestImage}
                                        className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-2 hover:bg-red-600"
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                            )}
                        </div>

                        <button
                            onClick={handleTest}
                            disabled={testing || !prompt.trim() || !testImage}
                            className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                            {testing ? (
                                <>
                                    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    กำลังทดสอบ...
                                </>
                            ) : (
                                'ทดสอบ Prompt'
                            )}
                        </button>

                        {/* Test Response */}
                        {testResponse && (
                            <div className="mt-6 border-t border-gray-200 pt-6">
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-lg font-semibold text-gray-900">ผลลัพธ์ JSON จาก AI</h3>
                                    <button
                                        onClick={handleCopyResponse}
                                        className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm flex items-center gap-2"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                        </svg>
                                        คัดลอก
                                    </button>
                                </div>
                                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
                                    <pre className="whitespace-pre-wrap text-sm text-gray-800 max-h-96 overflow-y-auto">
                                        {testResponse}
                                    </pre>
                                </div>

                                {/* Matched Products Table */}
                                {matchedProducts.length > 0 && (
                                    <div className="mt-6">
                                        <h3 className="text-lg font-semibold text-gray-900 mb-4">ผลการจับคู่สินค้า</h3>
                                        <div className="overflow-x-auto">
                                            <table className="min-w-full divide-y divide-gray-200 border border-gray-200 rounded-lg">
                                                <thead className="bg-gray-50">
                                                    <tr>
                                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">บาร์โค้ด</th>
                                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ชื่อสินค้า</th>
                                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">หน่วย</th>
                                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">จำนวน</th>
                                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">ราคา</th>
                                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">รวม</th>
                                                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">ความมั่นใจ</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="bg-white divide-y divide-gray-200">
                                                    {matchedProducts.map((item, index) => (
                                                        <tr key={index} className="hover:bg-gray-50">
                                                            <td className="px-4 py-3 whitespace-nowrap text-sm font-mono text-gray-900">{item.barcode}</td>
                                                            <td className="px-4 py-3 text-sm text-gray-900">
                                                                <div className="font-medium">{item.name}</div>
                                                                {item.original_name !== item.name && (
                                                                    <div className="text-xs text-gray-500 mt-1">(แสกนได้: {item.original_name})</div>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                                                                {item.unit}
                                                                {item.original_unit !== item.unit && (
                                                                    <div className="text-xs text-gray-500">(แสกนได้: {item.original_unit})</div>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-right text-gray-900">{item.quantity}</td>
                                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-right text-gray-900">
                                                                {parseFloat(item.price).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ฿
                                                            </td>
                                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-right font-semibold text-gray-900">
                                                                {parseFloat(item.total).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ฿
                                                            </td>
                                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-center">
                                                                <div className="flex flex-col items-center">
                                                                    <span className={`font-semibold ${item.confidence >= 80 ? 'text-green-600' : item.confidence >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                                                                        {item.confidence || 0}%
                                                                    </span>
                                                                    {item.matching_reason && (
                                                                        <span className="text-xs text-gray-500 mt-1" title={item.matching_reason}>
                                                                            {item.matching_reason.length > 20 ? item.matching_reason.substring(0, 20) + '...' : item.matching_reason}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                                <tfoot className="bg-gray-50">
                                                    <tr>
                                                        <td colSpan="6" className="px-4 py-3 text-right text-sm font-medium text-gray-900">รวมทั้งหมด:</td>
                                                        <td className="px-4 py-3 text-right text-lg font-bold text-gray-900">
                                                            {matchedProducts.reduce((sum, item) => sum + parseFloat(item.total), 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ฿
                                                        </td>
                                                    </tr>
                                                </tfoot>
                                            </table>
                                        </div>
                                    </div>
                                )}

                                {matchedProducts.length === 0 && testResponse && (
                                    <div className="mt-6 text-center py-8 bg-yellow-50 border border-yellow-200 rounded-lg">
                                        <p className="text-yellow-800">ไม่พบสินค้าที่ตรงกับข้อมูลในระบบ</p>
                                        <p className="text-sm text-yellow-600 mt-2">กรุณาตรวจสอบชื่อสินค้าและหน่วยใน JSON</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
