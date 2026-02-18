import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { router } from '@inertiajs/react';
import { ProductListSkeleton, CartSkeleton, SummarySkeleton } from './Skeleton';
import DocumentScanModal from './DocumentScanModal';
import { compressImageToMaxBytes } from '@/utils/compressImage';

const ProductSelect = ({ initialCustomerName = '', initialOrderId = null, isEditMode = false }) => {
    const [searchCode, setSearchCode] = useState('');
    const [searchName, setSearchName] = useState('');
    const [searchUnit, setSearchUnit] = useState('');
    const [searchPrice, setSearchPrice] = useState('');
    const [customerName, setCustomerName] = useState(initialCustomerName);
    const [isListening, setIsListening] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [showPermissionGuide, setShowPermissionGuide] = useState(false);
    const [allProducts, setAllProducts] = useState([]); // เก็บสินค้าทั้งหมด
    const [loading, setLoading] = useState(true); // โหลดข้อมูลสินค้า (ไม่บล็อก UI)
    const [loadingOrder, setLoadingOrder] = useState(isEditMode); // โหลดข้อมูลออเดอร์ (ถ้าแก้ไข)
    const [selectedProducts, setSelectedProducts] = useState([]);
    const [quantities, setQuantities] = useState({});
    const [selectedProductsData, setSelectedProductsData] = useState([]);
    const [loadingCart, setLoadingCart] = useState(false); // โหลดข้อมูล cart
    const [showSummary, setShowSummary] = useState(false);
    const [showCustomerVat, setShowCustomerVat] = useState(false);
    const [showCart, setShowCart] = useState(false);
    const [saving, setSaving] = useState(false);
    // ค่าที่เลือกในหน้าเลือกลูกค้า+VAT (ก่อนไปหน้ายืนยัน)
    const [orderCustomerId, setOrderCustomerId] = useState(null);
    const [orderCustomerName, setOrderCustomerName] = useState('ลูกค้าทั่วไป');
    const [orderBillTypeId, setOrderBillTypeId] = useState(null); // ประเภทบิล (default บิลเงินสด จะตั้งเมื่อโหลด bill_types)
    const [orderVatType, setOrderVatType] = useState(1);
    const [orderBillNo, setOrderBillNo] = useState(''); // ค่าที่ผู้ใช้พิมพ์ (ว่าง = ใช้เลขอัตโนมัติ)
    const [nextBillNoPlaceholder, setNextBillNoPlaceholder] = useState(''); // เลขที่บิลอัตโนมัติ แสดงเป็น placeholder
    const [billTypes, setBillTypes] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [loadingCustomers, setLoadingCustomers] = useState(false);
    const [customerSearchQuery, setCustomerSearchQuery] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    
    // Document Scan Modal state
    const [showDocumentScanModal, setShowDocumentScanModal] = useState(false);
    
    // Document Scan state (for backward compatibility)
    const [scanFile, setScanFile] = useState(null);
    const [scanning, setScanning] = useState(false);
    const [scanError, setScanError] = useState(null);
    const [scanResult, setScanResult] = useState(null);
    const [showScanResult, setShowScanResult] = useState(false);
    
    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 20;

    // ตรวจสอบว่าเป็น mobile device หรือไม่
    useEffect(() => {
        const checkMobile = () => {
            const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
                (window.innerWidth <= 768);
            setIsMobile(isMobileDevice);
        };
        
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Fetch all products once (async - ไม่บล็อก UI)
    useEffect(() => {
        const fetchAllProducts = async () => {
            setLoading(true);
            try {
                const response = await fetch('/api/products/all');
                const data = await response.json();
                setAllProducts(data.products || []);
            } catch (error) {
                console.error('Error fetching products:', error);
                setErrorMessage('ไม่สามารถโหลดข้อมูลสินค้าได้');
            } finally {
                setLoading(false);
            }
        };

        // เริ่มโหลดข้อมูลทันที (ไม่บล็อก UI)
        fetchAllProducts();
    }, []);

    // Client-side filtering logic
    const filteredProducts = useMemo(() => {
        // Helper function to split keywords
        const getKeywords = (input) => {
            const str = input ? String(input).toLowerCase().trim() : '';
            // ถ้าความยาวรวมน้อยกว่า 3 ตัวอักษร ให้ถือว่าไม่มีคำค้นหา
            if (str.length < 3) return [];
            // แยกคำด้วย Space และกรองคำว่างออก
            return str.split(/\s+/).filter(k => k.length > 0);
        };

        const codeKeywords = getKeywords(searchCode);
        const nameKeywords = getKeywords(searchName);
        const unitKeywords = getKeywords(searchUnit);
        const priceValue = searchPrice ? String(searchPrice).trim() : '';

        // ถ้ายังไม่มี filter ใดๆ ที่ครบ 3 ตัวอักษร (หรือราคา) ให้แสดงว่างเปล่า
        const hasActiveFilter = codeKeywords.length > 0 || nameKeywords.length > 0 || unitKeywords.length > 0 || priceValue.length > 0;
        
        if (!hasActiveFilter) {
            return [];
        }

        return allProducts.filter((product) => {
            // 1. Filter by Code
            if (codeKeywords.length > 0) {
                const productCode = product.code ? String(product.code).toLowerCase() : '';
                for (let i = 0; i < codeKeywords.length; i++) {
                    if (!productCode.includes(codeKeywords[i])) return false;
                }
            }

            // 2. Filter by Name (รองรับการเว้นวรรคและสลับที่ได้)
            if (nameKeywords.length > 0) {
                const productName = product.name ? String(product.name).toLowerCase() : '';
                // เช็คว่าทุกคำที่พิมพ์มีอยู่ในชื่อสินค้าหรือไม่ (ไม่ต้องเรียงลำดับ)
                // เช่น พิมพ์ "กา แฟ" หรือ "แฟ กา" จะหา "กาแฟ" เจอทั้งคู่
                for (let i = 0; i < nameKeywords.length; i++) {
                    if (!productName.includes(nameKeywords[i])) return false;
                }
            }

            // 3. Filter by Unit (รองรับการเว้นวรรคและสลับที่ได้)
            if (unitKeywords.length > 0) {
                const productUnit = product.unit ? String(product.unit).toLowerCase() : '';
                // เช็คว่าทุกคำที่พิมพ์มีอยู่ในหน่วยสินค้าหรือไม่ (ไม่ต้องเรียงลำดับ)
                for (let i = 0; i < unitKeywords.length; i++) {
                    if (!productUnit.includes(unitKeywords[i])) return false;
                }
            }

            // 4. Filter by Price
            if (priceValue.length > 0) {
                const searchPriceNum = parseFloat(priceValue);
                const productPrice = parseFloat(product.price) || 0;
                
                // ถ้า parse ไม่ได้ แสดงว่าไม่ใช่ตัวเลข ให้ข้าม
                if (isNaN(searchPriceNum)) {
                    // ถ้าไม่ใช่ตัวเลข ให้ค้นหาแบบ string match
                    const priceStr = String(productPrice).toLowerCase();
                    if (!priceStr.includes(priceValue.toLowerCase())) return false;
                } else {
                    // ถ้าเป็นตัวเลข ให้เทียบราคาเท่ากัน
                    if (productPrice !== searchPriceNum) return false;
                }
            }

            return true;
        });
    }, [allProducts, searchCode, searchName, searchUnit, searchPrice]);

    // Reset pagination when search changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchCode, searchName, searchUnit, searchPrice]);

    // Pagination calculation
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedProducts = filteredProducts.slice(startIndex, endIndex);

    // Load order data when in edit mode
    useEffect(() => {
        if (isEditMode && initialOrderId) {
            const loadOrderData = async () => {
                setLoadingOrder(true);
                try {
                    const response = await fetch(`/api/orders/${initialOrderId}`);
                    const data = await response.json();
                    if (data.order) {
                        const name = data.order.customer_name || 'ลูกค้าทั่วไป';
                        setCustomerName(name);
                        setOrderBillNo(data.order.id ?? '');
                        setOrderCustomerId(data.order.customer_id ?? null);
                        setOrderCustomerName(name);
                        setOrderBillTypeId(data.order.bill_type_id ?? null);
                        setOrderVatType(data.order.vat_type ?? 1);
                        const productIds = data.order.items.map(item => item.product_id);
                        const qtyMap = {};
                        data.order.items.forEach(item => {
                            qtyMap[item.product_id] = item.quantity;
                        });
                        setSelectedProducts(productIds);
                        setQuantities(qtyMap);
                    }
                } catch (error) {
                    console.error('Error loading order:', error);
                    setErrorMessage('ไม่สามารถโหลดข้อมูลออเดอร์ได้');
                } finally {
                    setLoadingOrder(false);
                }
            };
            loadOrderData();
        }
    }, [isEditMode, initialOrderId]);

    // โหลดเลขที่บิลถัดไปเมื่อสร้างออเดอร์ใหม่ → ใช้เป็น placeholder (ไม่ใส่ใน value)
    useEffect(() => {
        if (!isEditMode && !initialOrderId) {
            const fetchNext = async () => {
                try {
                    const res = await fetch('/api/orders/next-bill-number', { headers: { Accept: 'application/json' } });
                    if (res.ok) {
                        const data = await res.json();
                        if (data.next_id) setNextBillNoPlaceholder(data.next_id);
                    }
                } catch (e) {
                    console.error('Error fetching next bill number:', e);
                }
            };
            fetchNext();
        }
    }, [isEditMode, initialOrderId]);

    const addProduct = (productId) => {
        if (!selectedProducts.includes(productId)) {
            setSelectedProducts([...selectedProducts, productId]);
            setQuantities({ ...quantities, [productId]: 1 });
        } else {
            setQuantities({ ...quantities, [productId]: (quantities[productId] || 0) + 1 });
        }
    };

    const removeProduct = (productId) => {
        setSelectedProducts(selectedProducts.filter(id => id !== productId));
        const newQuantities = { ...quantities };
        delete newQuantities[productId];
        setQuantities(newQuantities);
    };

    const incrementQuantity = (productId) => {
        if (quantities[productId]) {
            setQuantities({ ...quantities, [productId]: quantities[productId] + 1 });
        }
    };

    const decrementQuantity = (productId) => {
        if (quantities[productId] && quantities[productId] > 1) {
            setQuantities({ ...quantities, [productId]: quantities[productId] - 1 });
        }
    };

    const adjustQuantity = (productId, amount) => {
        if (quantities[productId]) {
            const newQuantity = Math.max(1, quantities[productId] + amount);
            setQuantities({ ...quantities, [productId]: newQuantity });
        }
    };

    const clearSearch = () => {
        setSearchCode('');
        setSearchName('');
        setSearchUnit('');
        setSearchPrice('');
    };

    // ตรวจสอบ permission ไมโครโฟน
    const checkMicrophonePermission = async () => {
        try {
            if (navigator.permissions) {
                const result = await navigator.permissions.query({ name: 'microphone' });
                return result.state; // 'granted', 'denied', or 'prompt'
            }
        } catch (error) {
            console.log('Permission API not supported, will check via getUserMedia');
        }
        return null;
    };

    // Speech Recognition สำหรับค้นหาด้วยเสียง (mobile only)
    const startSpeechRecognition = async () => {
        // ตรวจสอบว่า browser รองรับหรือไม่
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            alert('เบราว์เซอร์ของคุณไม่รองรับการค้นหาด้วยเสียง');
            return;
        }

        // ตรวจสอบ permission ก่อน
        const permissionState = await checkMicrophonePermission();
        if (permissionState === 'denied') {
            setShowPermissionGuide(true);
            return;
        }

        // ลองขอ permission ผ่าน getUserMedia
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(track => track.stop()); // หยุด stream ทันที
        } catch (error) {
            if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
                setShowPermissionGuide(true);
                return;
            }
        }

        const recognition = new SpeechRecognition();
        recognition.lang = 'th-TH'; // ภาษาไทย
        recognition.continuous = false;
        recognition.interimResults = false;

        setIsListening(true);

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            // แบ่งคำด้วยช่องว่าง - Speech Recognition มักจะไม่เว้นวรรค
            // ใช้วิธีง่ายๆ: แบ่งทุกตัวอักษรด้วยช่องว่าง เพื่อให้ค้นหาได้ง่ายขึ้น
            // ตัวอย่าง: "น้ำดื่ม" → "น ำ ดื่ ม" (ค้นหา "น้ำ" หรือ "ดื่ม" ได้)
            const normalizedText = transcript
                .trim()
                .split('')
                .join(' ') // เพิ่มช่องว่างระหว่างทุกตัวอักษร
                .replace(/\s+/g, ' ') // แทนที่ช่องว่างหลายตัวด้วยช่องว่างเดียว
                .trim();
            
            setSearchName(normalizedText);
            setIsListening(false);
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            setIsListening(false);
            
            if (event.error === 'no-speech') {
                alert('ไม่พบเสียง กรุณาลองอีกครั้ง');
            } else if (event.error === 'not-allowed') {
                setShowPermissionGuide(true);
            } else {
                alert('เกิดข้อผิดพลาดในการรับรู้เสียง: ' + event.error);
            }
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        try {
            recognition.start();
        } catch (error) {
            console.error('Error starting speech recognition:', error);
            setIsListening(false);
            if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
                setShowPermissionGuide(true);
            } else {
                alert('ไม่สามารถเริ่มการรับรู้เสียงได้');
            }
        }
    };

    // ตรวจสอบว่าเป็น Android หรือ iOS
    const getDeviceType = () => {
        const userAgent = navigator.userAgent || navigator.vendor || window.opera;
        if (/android/i.test(userAgent)) {
            return 'android';
        }
        if (/iPad|iPhone|iPod/.test(userAgent) && !window.MSStream) {
            return 'ios';
        }
        return 'unknown';
    };

    // นำทางไปตั้งค่าไมโครโฟนใน Android
    const openAndroidMicrophoneSettings = () => {
        const deviceType = getDeviceType();
        if (deviceType !== 'android') {
            return false;
        }

        // ลองหลายวิธีในการเปิด Settings
        try {
            // วิธีที่ 1: ใช้ Intent URI สำหรับเปิด App Settings
            // สำหรับ Chrome บน Android
            if (navigator.userAgent.includes('Chrome')) {
                // ลองเปิด Chrome Settings โดยตรง
                try {
                    window.location.href = 'intent://settings#Intent;scheme=android.settings;action=android.settings.APPLICATION_DETAILS_SETTINGS;end';
                } catch (e) {
                    // ถ้าไม่ได้ ลองใช้วิธีอื่น
                    try {
                        // ใช้ Intent สำหรับเปิด App Info
                        const packageName = 'com.android.chrome'; // Chrome package name
                        const intentUrl = `intent:#Intent;action=android.settings.APPLICATION_DETAILS_SETTINGS;data=package:${packageName};end`;
                        window.location.href = intentUrl;
                    } catch (e2) {
                        // ถ้ายังไม่ได้ ลองเปิด Settings ทั่วไป
                        window.location.href = 'intent://settings#Intent;scheme=android.settings;end';
                    }
                }
            } else {
                // สำหรับเบราว์เซอร์อื่นๆ ใช้ Intent ทั่วไป
                window.location.href = 'intent://settings#Intent;scheme=android.settings;end';
            }
            
            return true;
        } catch (error) {
            console.error('Error opening Android settings:', error);
            return false;
        }
    };

    const confirmOrder = () => {
        if (selectedProducts.length === 0) {
            setErrorMessage('กรุณาเลือกสินค้าอย่างน้อย 1 รายการ');
            return;
        }
        setOrderCustomerId(null);
        setOrderCustomerName('ลูกค้าทั่วไป');
        setOrderVatType(1);
        setCustomerSearchQuery('');
        setShowCustomerVat(true);
        setErrorMessage('');
    };

    const confirmToSummary = () => {
        setShowCustomerVat(false);
        setShowSummary(true);
    };

    const goBackFromSummary = () => {
        setShowSummary(false);
        setShowCustomerVat(true);
    };

    const goBackFromCustomerVat = () => {
        setShowCustomerVat(false);
    };

    const goBack = () => {
        setShowSummary(false);
        setShowCustomerVat(false);
    };

    const toggleCart = () => {
        setShowCart(!showCart);
    };

    const saveOrder = async () => {
        if (selectedProducts.length === 0) {
            setErrorMessage('กรุณาเลือกสินค้าอย่างน้อย 1 รายการ');
            return;
        }

        setSaving(true);
        setErrorMessage('');
        setSuccessMessage('');

        try {
            const payload = {
                id: (orderBillNo || '').trim() || nextBillNoPlaceholder || undefined,
                customer_id: orderCustomerId ?? null,
                customer_name: orderCustomerName || 'ลูกค้าทั่วไป',
                bill_type_id: orderBillTypeId ?? null,
                vat_type: orderVatType,
                selected_products: selectedProducts,
                quantities: quantities,
            };

            const url = isEditMode && initialOrderId 
                ? `/api/orders/${initialOrderId}`
                : '/api/orders';
            
            const method = isEditMode && initialOrderId ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                router.visit(`/orders?success=${encodeURIComponent(data.message)}`);
            } else {
                const errMsg = data.errors
                    ? Object.values(data.errors).flat().join(' ')
                    : (data.message || 'เกิดข้อผิดพลาดในการบันทึกออเดอร์');
                setErrorMessage(errMsg);
            }
        } catch (error) {
            console.error('Error saving order:', error);
            setErrorMessage('เกิดข้อผิดพลาดในการบันทึกออเดอร์');
        } finally {
            setSaving(false);
        }
    };

    const hasProductFilters = searchCode.trim() || searchName.trim() || searchUnit.trim() || searchPrice.trim();
    
    // Fetch selected products data (async - ไม่บล็อก UI)
    useEffect(() => {
        const fetchSelectedProducts = async () => {
            if (selectedProducts.length === 0) {
                setSelectedProductsData([]);
                setLoadingCart(false);
                return;
            }

            setLoadingCart(true);
            try {
                const response = await fetch('/api/products/by-ids', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                    },
                    body: JSON.stringify({ ids: selectedProducts }),
                });
                const data = await response.json();
                setSelectedProductsData(data.products || []);
            } catch (error) {
                console.error('Error fetching selected products:', error);
            } finally {
                setLoadingCart(false);
            }
        };

        fetchSelectedProducts();
    }, [selectedProducts]);

    // โหลดรายชื่อลูกค้าเมื่อเปิดหน้าเลือกสินค้า
    useEffect(() => {
        const fetchCustomers = async () => {
            setLoadingCustomers(true);
            try {
                const response = await fetch('/api/customers?all=1', {
                    headers: {
                        'Accept': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                });
                if (!response.ok) {
                    setCustomers([]);
                    return;
                }
                const data = await response.json();
                const list = Array.isArray(data.customers) ? data.customers : [];
                setCustomers(list);
            } catch (error) {
                console.error('Error fetching customers:', error);
                setCustomers([]);
            } finally {
                setLoadingCustomers(false);
            }
        };
        fetchCustomers();
    }, []);

    // โหลดรายชื่อลูกค้า + ประเภทบิล เมื่อเปิดหน้าเลือกลูกค้า+VAT
    useEffect(() => {
        if (!showCustomerVat) return;
        const fetchCustomers = async () => {
            try {
                const response = await fetch('/api/customers?all=1', {
                    headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                });
                if (response.ok) {
                    const data = await response.json();
                    const list = Array.isArray(data.customers) ? data.customers : [];
                    if (list.length > 0) setCustomers(list);
                }
            } catch (error) {
                console.error('Error fetching customers (retry):', error);
            }
        };
        fetchCustomers();
        const fetchBillTypes = async () => {
            try {
                const res = await fetch('/api/bill-types', { headers: { 'Accept': 'application/json' } });
                if (res.ok) {
                    const data = await res.json();
                    const list = data.bill_types || [];
                    setBillTypes(list);
                    if (list.length > 0 && orderBillTypeId == null) setOrderBillTypeId(list[0].id);
                }
            } catch (err) {
                console.error('Error fetching bill types:', err);
            }
        };
        fetchBillTypes();
    }, [showCustomerVat]);

    // กรองลูกค้าตามคำค้น (client-side): ถ้าพิมพ์ 2 ตัวอักษรขึ้นไปให้กรอง ไม่ก็แสดงทั้งหมด (รองรับไทย)
    const filteredCustomers = useMemo(() => {
        const q = (customerSearchQuery || '').trim().replace(/\s+/g, ' ');
        if (q.length < 2) return customers;
        // ใช้ indexOf สำหรับไทย/อังกฤษ (ไม่ใช้ toLowerCase กับภาษาไทย)
        const norm = (s) => String(s ?? '').trim();
        const match = (text, keyword) => {
            const t = norm(text);
            const k = norm(keyword);
            if (!k) return true;
            return t.indexOf(k) !== -1 || t.toLowerCase().indexOf(k.toLowerCase()) !== -1;
        };
        return customers.filter((c) => {
            const code = norm(c.code);
            const name = norm(c.name);
            return match(code, q) || match(name, q);
        });
    }, [customers, customerSearchQuery]);

    const totalQuantity = Object.values(quantities).reduce((sum, qty) => sum + qty, 0);
    const totalAmount = selectedProductsData.reduce((sum, product) => {
        const qty = quantities[product.id] || 1;
        return sum + (product.price * qty);
    }, 0);

    // คำนวณราคาก่อน VAT, VAT, รวม VAT (ให้ตรงกับ backend Vat::calculateFromOrderTotal)
    const vatSummary = useMemo(() => {
        const rate = 0.07;
        const t = Number(totalAmount) || 0;
        if (orderVatType === 1) {
            return { amountExcludeVat: t, vatAmount: 0, amountIncludeVat: t };
        }
        if (orderVatType === 2) {
            const vatAmount = Math.round(t * rate * 100) / 100;
            return { amountExcludeVat: t, vatAmount, amountIncludeVat: t + vatAmount };
        }
        if (orderVatType === 3) {
            const amountExclude = Math.round((t / (1 + rate)) * 100) / 100;
            const vatAmount = Math.round((t - amountExclude) * 100) / 100;
            return { amountExcludeVat: amountExclude, vatAmount, amountIncludeVat: t };
        }
        return { amountExcludeVat: t, vatAmount: 0, amountIncludeVat: t };
    }, [totalAmount, orderVatType]);

    const handlePageChange = (page) => {
        setCurrentPage(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Document Scan: จำกัดขนาดรูปไม่เกิน 3MB (พออ่านได้ ไม่เล็กจนอ่านไม่ออก)
    const DOC_SCAN_MAX_MB = 3;
    const DOC_SCAN_MAX_BYTES = DOC_SCAN_MAX_MB * 1024 * 1024;

    const handleDocumentScan = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            setScanError('กรุณาเลือกไฟล์รูปภาพ');
            e.target.value = '';
            return;
        }

        setScanning(true);
        setScanError(null);
        setScanResult(null);
        setShowScanResult(false);

        let fileToUpload = file;
        if (file.size > DOC_SCAN_MAX_BYTES) {
            try {
                fileToUpload = await compressImageToMaxBytes(file, DOC_SCAN_MAX_BYTES);
            } catch (err) {
                setScanError(err.message || 'บีบอัดรูปไม่สำเร็จ');
                setScanning(false);
                e.target.value = '';
                return;
            }
        }
        setScanFile(fileToUpload);

        const formData = new FormData();
        formData.append('image', fileToUpload);
        formData.append('_token', document.querySelector('meta[name="csrf-token"]')?.content || '');

        try {
            const response = await fetch('/document-scan/scan', {
                method: 'POST',
                body: formData,
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const responseText = await response.text();
            let data;
            try {
                data = responseText ? JSON.parse(responseText) : {};
            } catch {
                if (response.status === 413) {
                    throw new Error('Server จำกัดขนาดอัปโหลดต่ำกว่ารูปที่ส่ง (แม้รูปจะไม่เกิน 3MB) กรุณาลดขนาดหรือบีบอัดรูปให้เล็กลง หรือให้ผู้ดูแลเพิ่ม upload limit ที่ Server');
                }
                throw new Error('Server ส่ง response ที่ไม่ใช่ JSON. กรุณาลองอีกครั้ง หรือลดขนาดรูป');
            }

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'เกิดข้อผิดพลาดในการแสกนเอกสาร');
            }

            // เก็บ JSON ที่ได้จาก Gemini โดยตรง
            if (data.parsedJson || data.rawJson) {
                setScanResult({
                    rawJson: data.rawJson,
                    parsedJson: data.parsedJson
                });
                setShowScanResult(true);
            } else {
                throw new Error('ไม่พบผลการแสกน');
            }
        } catch (error) {
            setScanError(error.message || 'เกิดข้อผิดพลาดในการแสกนเอกสาร');
        } finally {
            setScanning(false);
        }
    };

    const addScannedProducts = (matchedProducts) => {
        let addedCount = 0;
        const newSelectedProducts = [...selectedProducts];
        const newQuantities = { ...quantities };

        matchedProducts.forEach(item => {
            // ใช้ product_id ถ้ามี หรือหา product จาก barcode
            const productId = item.product_id || allProducts.find(p => p.code === item.barcode)?.id;
            
            if (productId) {
                // เพิ่มสินค้าเข้า selectedProducts ถ้ายังไม่มี
                if (!newSelectedProducts.includes(productId)) {
                    newSelectedProducts.push(productId);
                }
                // ตั้งค่าจำนวน (ถ้ามีอยู่แล้วให้บวกเพิ่ม)
                if (newQuantities[productId]) {
                    newQuantities[productId] += item.quantity;
                } else {
                    newQuantities[productId] = item.quantity;
                }
                addedCount++;
            }
        });

        setSelectedProducts(newSelectedProducts);
        setQuantities(newQuantities);
        setShowScanResult(false);
        setScanResult(null);
        setScanFile(null);
        setSuccessMessage(`เพิ่มสินค้าจากการแสกน ${addedCount} รายการแล้ว`);
        
        // Auto scroll to cart
        setTimeout(() => {
            setShowCart(true);
            document.getElementById('cart-section')?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    };

    // Handle add products from DocumentScanModal
    const handleAddProductsFromModal = (products) => {
        addScannedProducts(products);
    };

    const closeScanResult = () => {
        setShowScanResult(false);
        setScanResult(null);
        setScanFile(null);
    };

    // Progressive Loading: แสดงโครงสร้าง UI ทันที (ไม่ต้องรอ loadingOrder)
    // ถ้า loadingOrder = true จะแสดง skeleton เฉพาะส่วน product list
    return (
        <div className="p-4 sm:p-6 product-select-form-root">
            <div className="max-w-6xl mx-auto">
                {successMessage && (
                    <div className="mb-4 rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                        {successMessage}
                    </div>
                )}

                {errorMessage && (
                    <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {errorMessage}
                    </div>
                )}

                {scanError && (
                    <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {scanError}
                    </div>
                )}

                {/* Document Scan Result Modal */}
                {showScanResult && scanResult && (
                    <div className="fixed inset-0 z-50 overflow-y-auto" style={{ zIndex: 10000 }}>
                        <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                            <div className="fixed inset-0 bg-gray-500 bg-opacity-75" onClick={closeScanResult}></div>
                            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl w-full relative">
                                <div className="p-6">
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="text-2xl font-bold text-gray-900">ผลการแสกนเอกสาร (JSON)</h3>
                                        <button
                                            onClick={closeScanResult}
                                            className="text-gray-400 hover:text-gray-600"
                                        >
                                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>

                                    <div className="mb-4">
                                        <h4 className="text-sm font-semibold text-gray-700 mb-2">Raw JSON (String):</h4>
                                        <pre className="bg-gray-50 border border-gray-200 rounded-lg p-4 overflow-x-auto text-xs">
                                            {scanResult.rawJson || 'N/A'}
                                        </pre>
                                    </div>

                                    <div className="mb-4">
                                        <h4 className="text-sm font-semibold text-gray-700 mb-2">Parsed JSON (Object):</h4>
                                        <pre className="bg-gray-50 border border-gray-200 rounded-lg p-4 overflow-x-auto text-xs max-h-96 overflow-y-auto">
                                            {JSON.stringify(scanResult.parsedJson, null, 2)}
                                        </pre>
                                    </div>

                                    <div className="flex justify-end gap-2 mt-4">
                                        <button
                                            onClick={closeScanResult}
                                            className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold px-6 py-3 rounded-lg transition-colors"
                                        >
                                            ปิด
                                        </button>
                                        <button
                                            onClick={() => {
                                                navigator.clipboard.writeText(scanResult.rawJson || JSON.stringify(scanResult.parsedJson, null, 2));
                                                setSuccessMessage('คัดลอก JSON แล้ว');
                                                setTimeout(() => setSuccessMessage(''), 3000);
                                            }}
                                            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
                                        >
                                            คัดลอก JSON
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                <div className="bg-white border border-gray-200 shadow-sm mb-3">
                    <div className="px-3 py-2 space-y-3">
                        {/* Header */}
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-gray-900">
                                {isEditMode ? `แก้ไขออเดอร์ #${initialOrderId}` : 'ฟอร์มเลือกสินค้า'}
                            </span>
                        </div>

                        {/* เลขที่บิล: แสดงเลขอัตโนมัติเป็น placeholder แก้ได้ */}
                        <div className="flex items-center gap-2">
                            <label htmlFor="orderBillNo" className="text-xs sm:text-sm font-medium text-gray-700 whitespace-nowrap">เลขที่บิล</label>
                            <input
                                id="orderBillNo"
                                type="text"
                                value={orderBillNo}
                                onChange={(e) => setOrderBillNo(e.target.value)}
                                placeholder={isEditMode ? 'เลขที่บิล' : (nextBillNoPlaceholder || 'โหลดอัตโนมัติ...')}
                                className="h-9 flex-1 max-w-[160px] px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm"
                            />
                        </div>

                        {/* แถวที่ 1: ช่องชื่อลูกค้า + ช่องค้นหา */}
                        <div className="flex flex-col sm:flex-row gap-2">
                            {/* ช่องชื่อลูกค้า + รหัสสินค้า (แถวเดียวกัน, ยาวเท่ากัน) */}
                            <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-2">
                                {/* ช่องชื่อลูกค้า */}
                                <div className="flex items-center gap-2 flex-1 sm:min-w-[140px] sm:max-w-[140px]">
                                    <label className="sr-only" htmlFor="customerName">ชื่อลูกค้า</label>
                                    <input
                                        id="customerName"
                                        type="text"
                                        value={customerName}
                                        onChange={(e) => setCustomerName(e.target.value)}
                                        placeholder="ชื่อลูกค้า"
                                        className="h-9 w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm"
                                    />
                                </div>
                                {/* ช่องรหัสสินค้า */}
                                <div className="flex items-center gap-2 flex-1 sm:min-w-[140px] sm:max-w-[140px]">
                                    <label className="sr-only" htmlFor="search-code">ค้นหารหัสสินค้า</label>
                                    <input
                                        type="text"
                                        id="search-code"
                                        value={searchCode}
                                        onChange={(e) => setSearchCode(e.target.value)}
                                        placeholder="รหัสสินค้า"
                                        className="h-9 w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm"
                                    />
                                </div>
                            </div>
                            
                            {/* ช่องค้นหาสินค้าอื่นๆ */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 gap-2 flex-1">
                                {/* Mobile: ช่องชื่อสินค้ายาวเต็ม row, Desktop: ปกติ */}
                                <div className="flex items-center gap-2 col-span-2 sm:col-span-1">
                                    <label className="sr-only" htmlFor="search-name">ค้นหาชื่อสินค้า</label>
                                    <div className="relative flex-1">
                                        <input
                                            type="text"
                                            id="search-name"
                                            value={searchName}
                                            onChange={(e) => setSearchName(e.target.value)}
                                            placeholder={isListening ? "กำลังฟัง..." : "ชื่อสินค้า"}
                                            className={`h-9 w-full px-2 py-1 ${isMobile ? (hasProductFilters ? 'pr-20' : 'pr-10') : 'pr-10'} border rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm transition-all ${
                                                isListening 
                                                    ? 'border-red-500 bg-red-50 animate-pulse' 
                                                    : 'border-gray-300'
                                            }`}
                                        />
                                        {isMobile && (
                                            <>
                                                {/* ปุ่ม mic - สีเขียว (เริ่มต้นกินพื้นที่ 2 ปุ่ม, ขยับไปซ้ายเมื่อมีการค้นหา) */}
                                                <button
                                                    type="button"
                                                    onClick={startSpeechRecognition}
                                                    disabled={isListening}
                                                    className={`absolute top-1/2 -translate-y-1/2 rounded transition-all duration-300 ease-in-out flex items-center justify-center ${
                                                        hasProductFilters 
                                                            ? 'right-10 p-1.5 w-auto' 
                                                            : 'right-1 px-3 py-1.5 w-[68px]'
                                                    } ${
                                                        isListening
                                                            ? 'bg-green-600 text-white animate-pulse scale-110'
                                                            : 'bg-green-500 hover:bg-green-600 text-white'
                                                    }`}
                                                    title={isListening ? "กำลังฟัง..." : "ค้นหาด้วยเสียง"}
                                                >
                                                    {isListening ? (
                                                        <svg className="w-4 h-4 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                                                            <circle cx="12" cy="12" r="3" fill="currentColor"/>
                                                            <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.5"/>
                                                        </svg>
                                                    ) : (
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
                                                        </svg>
                                                    )}
                                                </button>
                                                {/* ปุ่มล้างการค้นหา - สีแดง (แสดงเมื่อมีการค้นหา) */}
                                                <button
                                                    type="button"
                                                    onClick={clearSearch}
                                                    className={`absolute right-1 top-1/2 -translate-y-1/2 p-1.5 bg-red-500 hover:bg-red-600 text-white rounded transition-all duration-300 ease-in-out ${
                                                        hasProductFilters 
                                                            ? 'opacity-100 translate-x-0' 
                                                            : 'opacity-0 translate-x-2 pointer-events-none'
                                                    }`}
                                                    title="ล้างการค้นหา"
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                                    </svg>
                                                </button>
                                            </>
                                        )}
                                        {/* Desktop: ปุ่ม mic อยู่ข้างใน */}
                                        {!isMobile && (
                                            <button
                                                type="button"
                                                onClick={startSpeechRecognition}
                                                disabled={isListening}
                                                className={`absolute right-1 top-1/2 -translate-y-1/2 p-1.5 rounded transition-all ${
                                                    isListening
                                                        ? 'bg-green-600 text-white animate-pulse scale-110'
                                                        : 'bg-green-500 hover:bg-green-600 text-white'
                                                }`}
                                                title={isListening ? "กำลังฟัง..." : "ค้นหาด้วยเสียง"}
                                            >
                                                {isListening ? (
                                                    <svg className="w-4 h-4 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                                                        <circle cx="12" cy="12" r="3" fill="currentColor"/>
                                                        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.5"/>
                                                    </svg>
                                                ) : (
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
                                                    </svg>
                                                )}
                                            </button>
                                        )}
                                        {/* UI Indicator เมื่อกำลังฟัง */}
                                        {isListening && (
                                            <div className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-red-600 text-xs font-medium pointer-events-none">
                                                <span className="flex h-2 w-2">
                                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                                                </span>
                                                <span className="hidden sm:inline">กำลังฟัง...</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <label className="sr-only" htmlFor="search-unit">ค้นหาหน่วยสินค้า</label>
                                    <input
                                        type="text"
                                        id="search-unit"
                                        value={searchUnit}
                                        onChange={(e) => setSearchUnit(e.target.value)}
                                        placeholder="หน่วยสินค้า"
                                        className="h-9 w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm"
                                    />
                                </div>
                                <div className="flex items-center gap-2">
                                    <label className="sr-only" htmlFor="search-price">ค้นหาราคาสินค้า</label>
                                    <input
                                        type="text"
                                        id="search-price"
                                        value={searchPrice}
                                        onChange={(e) => setSearchPrice(e.target.value)}
                                        placeholder="ราคา"
                                        className="h-9 w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* แถวที่ 2: ปุ่มแสกนเอกสาร + ปุ่มยืนยัน */}
                        <div className="flex items-center gap-2 justify-between">
                            <div className="flex items-center gap-2">
                                {/* Document Scan Button - สีฟ้า */}
                                <button
                                    type="button"
                                    onClick={() => setShowDocumentScanModal(true)}
                                    className="px-3 py-1.5 sm:px-4 sm:py-2 bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors text-xs sm:text-sm font-semibold whitespace-nowrap flex items-center gap-1.5"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                                    </svg>
                                    <span className="hidden sm:inline">แสกนเอกสาร</span>
                                    <span className="sm:hidden">แสกน</span>
                                </button>
                            </div>
                            
                            {/* ปุ่มยืนยัน/ย้อนกลับ */}
                            <div className="flex items-center gap-2">
                                {!showSummary && (
                                    <button
                                        onClick={confirmOrder}
                                        disabled={selectedProducts.length === 0}
                                        className={`px-4 py-1.5 sm:px-6 sm:py-2 rounded transition text-sm sm:text-base font-semibold whitespace-nowrap ${
                                            selectedProducts.length > 0
                                                ? 'bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer'
                                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                        }`}
                                    >
                                        ยืนยัน
                                    </button>
                                )}
                                {showSummary && (
                                    <button
                                        onClick={goBack}
                                        className="px-4 py-1.5 sm:px-6 sm:py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition text-sm sm:text-base font-semibold whitespace-nowrap"
                                    >
                                        <span className="hidden sm:inline">กลับหน้าหลัก</span>
                                        <span className="sm:hidden">กลับ</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Products List with Pagination */}
                {/* Progressive Loading: แสดง skeleton เฉพาะส่วน product list ขณะโหลด */}
                {loading || loadingOrder ? (
                    <ProductListSkeleton count={5} />
                ) : paginatedProducts.length > 0 ? (
                    <>
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 mb-2 space-y-3">
                            {paginatedProducts.map((product) => {
                                const isSelected = selectedProducts.includes(product.id);
                                const quantity = quantities[product.id] || 1;
                                const lineTotal = product.price * quantity;

                                return (
                                    <div key={product.id} className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition">
                                        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-4">
                                            <div className="flex flex-col gap-1.5">
                                                <h3 className="font-bold text-gray-900 text-sm">{product.name}</h3>
                                                <div className="text-xs text-gray-600">
                                                    <span className="font-medium">รหัส:</span> {product.code}
                                                </div>
                                                <div className="text-base font-bold text-blue-600">
                                                    ราคา: {product.price.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท/{product.unit}
                                                </div>
                                            </div>

                                            <div className="flex flex-col gap-3">
                                                {isSelected ? (
                                                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                                                        <div className="flex items-center justify-between mb-2">
                                                            <span className="text-xs font-semibold text-green-700">เพิ่มในรายการแล้ว</span>
                                                            <button
                                                                onClick={() => removeProduct(product.id)}
                                                                className="px-3 py-1 bg-red-500 text-white rounded text-xs hover:bg-red-600 transition"
                                                            >
                                                                ลบออกจากรายการ
                                                            </button>
                                                        </div>
                                                        
                                                        <div className="flex flex-col gap-2">
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-xs font-medium text-gray-700">จำนวน:</span>
                                                                <input
                                                                    type="number"
                                                                    value={quantity}
                                                                    onChange={(e) => {
                                                                        const val = Math.max(1, parseInt(e.target.value) || 1);
                                                                        setQuantities({ ...quantities, [product.id]: val });
                                                                    }}
                                                                    min="1"
                                                                    className="w-20 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-center text-sm"
                                                                />
                                                                <span className="text-xs font-medium text-gray-700">{product.unit}</span>
                                                            </div>
                                                            
                                                            <div className="flex flex-wrap gap-1">
                                                                <button onClick={() => adjustQuantity(product.id, -10)} className="px-2 py-1 text-xs bg-gray-200 hover:bg-gray-300 rounded">-10</button>
                                                                <button onClick={() => adjustQuantity(product.id, -5)} className="px-2 py-1 text-xs bg-gray-200 hover:bg-gray-300 rounded">-5</button>
                                                                <button onClick={() => decrementQuantity(product.id)} className="px-2 py-1 text-xs bg-gray-200 hover:bg-gray-300 rounded">-1</button>
                                                                <button onClick={() => incrementQuantity(product.id)} className="px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 rounded">+1</button>
                                                                <button onClick={() => adjustQuantity(product.id, 5)} className="px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 rounded">+5</button>
                                                                <button onClick={() => adjustQuantity(product.id, 10)} className="px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 rounded">+10</button>
                                                            </div>

                                                            <div className="text-xs font-bold text-gray-900 pt-2 border-t border-green-200">
                                                                รวม: {lineTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท
                                                            </div>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center justify-start h-full">
                                                        <button
                                                            onClick={() => addProduct(product.id)}
                                                            className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg text-base font-bold hover:bg-blue-700 transition shadow-md hover:shadow-lg"
                                                        >
                                                            + เพิ่มสินค้านี้
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                            <div className="flex flex-wrap justify-between items-center bg-white p-4 rounded-lg shadow-sm border border-gray-200 mt-4">
                                <div className="text-sm text-gray-700 mb-2 sm:mb-0">
                                    แสดง {startIndex + 1} ถึง {Math.min(endIndex, filteredProducts.length)} จาก {filteredProducts.length} รายการ
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handlePageChange(currentPage - 1)}
                                        disabled={currentPage === 1}
                                        className={`px-3 py-1 text-sm rounded ${
                                            currentPage === 1
                                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                                        }`}
                                    >
                                        « ก่อนหน้า
                                    </button>
                                    
                                    {/* Simplified pagination: Show current page and total */}
                                    <span className="px-3 py-1 text-sm flex items-center">
                                        หน้า {currentPage} / {totalPages}
                                    </span>

                                    <button
                                        onClick={() => handlePageChange(currentPage + 1)}
                                        disabled={currentPage === totalPages}
                                        className={`px-3 py-1 text-sm rounded ${
                                            currentPage === totalPages
                                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                                        }`}
                                    >
                                        ถัดไป »
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-6 text-center text-gray-500 text-sm sm:text-base">
                        {searchCode || searchName || searchUnit || searchPrice ? 'ไม่พบสินค้าที่ค้นหา' : 'ไม่มีรายการสินค้า'}
                    </div>
                )}

                        {/* ตะกร้าสินค้าลอยมุมขวาล่าง viewport ตลอด (Portal ไป body) */}
                        {!showSummary && typeof document !== 'undefined' && createPortal(
                            <div className="fixed bottom-6 right-6 z-[9999]" id="cart-section">
                                <button
                                    onClick={toggleCart}
                                    className={`relative p-4 rounded-full shadow-lg transition-all hover:shadow-xl hover:scale-105 ${
                                        selectedProducts.length > 0
                                            ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                                            : 'bg-white text-gray-600 border-2 border-gray-300 hover:border-indigo-400 hover:bg-indigo-50'
                                    }`}
                                    title="ตะกร้าสินค้า"
                                >
                                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path>
                                    </svg>
                                    <span className={`absolute -top-2 -right-2 text-xs font-bold rounded-full h-7 w-7 flex items-center justify-center shadow-md ${
                                        selectedProducts.length > 0
                                            ? 'bg-red-500 text-white'
                                            : 'bg-gray-300 text-gray-600'
                                    }`}>
                                        {selectedProducts.length}
                                    </span>
                                </button>
                            </div>,
                            document.body
                        )}

                        {/* Cart Popup - Portal ไป body ให้ลอยตาม viewport (ไม่ต้องเลื่อนขึ้นไปดู) */}
                        {!showSummary && !showCustomerVat && showCart && typeof document !== 'undefined' && createPortal(
                            <div className="fixed inset-0 z-[9998]" id="cart-panel-portal">
                                <div
                                    className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
                                    onClick={toggleCart}
                                    aria-hidden="true"
                                />
                                <div className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl flex flex-col z-[9998]">
                                    <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-indigo-600 text-white flex-shrink-0">
                                        <h3 className="text-lg font-bold">ตะกร้าสินค้า</h3>
                                        <button onClick={toggleCart} className="text-white hover:text-gray-200 p-1">
                                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                            </svg>
                                        </button>
                                    </div>

                                    <div className="flex-1 overflow-y-auto p-4 min-h-0">
                                        {loadingCart ? (
                                            <CartSkeleton />
                                        ) : selectedProductsData.length > 0 ? (
                                            <div className="space-y-3">
                                                {selectedProductsData.map((product) => {
                                                    const quantity = quantities[product.id] || 1;
                                                    const lineTotal = product.price * quantity;
                                                    return (
                                                        <div key={product.id} className="border border-gray-200 rounded-lg p-3 bg-white">
                                                            <div className="flex items-start justify-between mb-2">
                                                                <div className="flex-1">
                                                                    <h4 className="font-semibold text-gray-900 text-sm">{product.name}</h4>
                                                                    <p className="text-xs text-gray-600">รหัส: {product.code}</p>
                                                                    <p className="text-xs text-gray-600">
                                                                        ราคา: {product.price.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท/{product.unit}
                                                                    </p>
                                                                </div>
                                                                <button
                                                                    onClick={() => removeProduct(product.id)}
                                                                    className="ml-2 text-red-500 hover:text-red-700"
                                                                >
                                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                                                    </svg>
                                                                </button>
                                                            </div>

                                                            <div className="flex items-center gap-2 mb-2">
                                                                <span className="text-xs font-medium text-gray-700">จำนวน:</span>
                                                                <input
                                                                    type="number"
                                                                    value={quantity}
                                                                    onChange={(e) => {
                                                                        const val = Math.max(1, parseInt(e.target.value) || 1);
                                                                        setQuantities({ ...quantities, [product.id]: val });
                                                                    }}
                                                                    min="1"
                                                                    className="w-20 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-center text-sm"
                                                                />
                                                                <span className="text-xs font-medium text-gray-700">{product.unit}</span>
                                                            </div>

                                                            <div className="flex gap-1 mt-2 flex-wrap">
                                                                <button onClick={() => adjustQuantity(product.id, -10)} className="px-2 py-0.5 bg-gray-200 hover:bg-gray-300 rounded text-xs">-10</button>
                                                                <button onClick={() => adjustQuantity(product.id, -5)} className="px-2 py-0.5 bg-gray-200 hover:bg-gray-300 rounded text-xs">-5</button>
                                                                <button onClick={() => adjustQuantity(product.id, 5)} className="px-2 py-0.5 bg-blue-100 hover:bg-blue-200 rounded text-xs">+5</button>
                                                                <button onClick={() => adjustQuantity(product.id, 10)} className="px-2 py-0.5 bg-blue-100 hover:bg-blue-200 rounded text-xs">+10</button>
                                                            </div>

                                                            <div className="mt-2 pt-2 border-t border-gray-200">
                                                                <p className="text-sm font-bold text-gray-900 text-right">
                                                                    รวม: {lineTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท
                                                                </p>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                                                <svg className="w-20 h-20 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path>
                                                </svg>
                                                <p className="text-center text-sm">ยังไม่มีสินค้าในตะกร้า</p>
                                                <p className="text-center text-xs mt-1">เลือกสินค้าเพื่อเพิ่มลงในตะกร้า</p>
                                            </div>
                                        )}
                                    </div>

                                    {selectedProductsData.length > 0 && (
                                        <div className="border-t border-gray-200 p-4 bg-gray-50 flex-shrink-0">
                                            <div className="mb-3">
                                                <div className="flex justify-between text-sm mb-1">
                                                    <span className="text-gray-600">จำนวนรายการ:</span>
                                                    <span className="font-semibold text-gray-900">{selectedProductsData.length} รายการ</span>
                                                </div>
                                                <div className="flex justify-between text-sm mb-1">
                                                    <span className="text-gray-600">จำนวนรวม:</span>
                                                    <span className="font-semibold text-gray-900">{totalQuantity} {selectedProductsData[0]?.unit || 'หน่วย'}</span>
                                                </div>
                                                <div className="flex justify-between text-base font-bold border-t border-gray-300 pt-2 mt-2">
                                                    <span className="text-gray-900">รวมทั้งสิ้น:</span>
                                                    <span className="text-indigo-600">
                                                        {totalAmount.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท
                                                    </span>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    toggleCart();
                                                    confirmOrder();
                                                }}
                                                className="w-full px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition text-sm font-semibold"
                                            >
                                                ไปหน้ายืนยัน
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>,
                            document.body
                        )}

                        {/* หน้าเลือกลูกค้า + ประเภท VAT (ก่อนหน้ายืนยัน) */}
                        {showCustomerVat && typeof document !== 'undefined' && createPortal(
                            <div className="fixed inset-0 z-[9998]">
                                <div className="fixed inset-0 bg-black bg-opacity-50" aria-hidden="true" onClick={goBackFromCustomerVat} />
                                <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
                                    <div className="bg-white rounded-lg shadow-2xl w-full max-w-md overflow-hidden flex flex-col pointer-events-auto" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-indigo-600 text-white flex-shrink-0">
                                            <h3 className="text-lg font-bold">เลือกลูกค้าและประเภท VAT</h3>
                                            <button onClick={goBackFromCustomerVat} className="text-white hover:text-gray-200 p-1">
                                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18 18 6M6 6l12 12"></path>
                                                </svg>
                                            </button>
                                        </div>
                                        <div className="p-4 space-y-4 flex-1 overflow-y-auto">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อลูกค้า</label>
                                                <p className="text-xs text-gray-500 mb-1">ที่เลือก: {orderCustomerId === null ? '999 - ลูกค้าทั่วไป' : `${customers.find(c => c.id === orderCustomerId)?.code ?? ''} - ${orderCustomerName}`}</p>
                                                {loadingCustomers ? (
                                                    <div className="h-10 bg-gray-100 rounded animate-pulse" />
                                                ) : (
                                                    <>
                                                        <input
                                                            type="text"
                                                            value={customerSearchQuery}
                                                            onChange={(e) => setCustomerSearchQuery(e.target.value)}
                                                            placeholder="พิมพ์ 2 ตัวอักษร รายชื่อจะขึ้นอัตโนมัติ"
                                                            className="w-full border border-gray-300 rounded px-3 py-2 text-gray-900 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                                                        />
                                                        {customerSearchQuery.trim().length >= 2 && (
                                                            <div className="mt-2 border border-gray-200 rounded max-h-48 overflow-y-auto bg-white shadow-inner">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setOrderCustomerId(null);
                                                                        setOrderCustomerName('ลูกค้าทั่วไป');
                                                                        setCustomerSearchQuery('');
                                                                    }}
                                                                    className="w-full px-3 py-2 text-left text-sm hover:bg-indigo-50 border-b border-gray-100"
                                                                >
                                                                    999 - ลูกค้าทั่วไป
                                                                </button>
                                                                {filteredCustomers.length === 0 ? (
                                                                    <p className="px-3 py-2 text-sm text-gray-500">
                                                                        {customers.length === 0 ? 'กำลังโหลดหรือไม่มีรายชื่อลูกค้า' : 'ไม่พบรายการที่ตรงกับคำค้น'}
                                                                    </p>
                                                                ) : (
                                                                    filteredCustomers.map((c) => (
                                                                        <button
                                                                            key={c.id}
                                                                            type="button"
                                                                            onClick={() => {
                                                                                setOrderCustomerId(c.id);
                                                                                setOrderCustomerName(c.name);
                                                                                setCustomerSearchQuery('');
                                                                            }}
                                                                            className="w-full px-3 py-2 text-left text-sm hover:bg-indigo-50 border-b border-gray-100 last:border-b-0"
                                                                        >
                                                                            {c.code} - {c.name}
                                                                        </button>
                                                                    ))
                                                                )}
                                                            </div>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">ประเภทบิล</label>
                                                <select
                                                    value={orderBillTypeId ?? ''}
                                                    onChange={(e) => setOrderBillTypeId(e.target.value ? parseInt(e.target.value, 10) : null)}
                                                    className="w-full border border-gray-300 rounded px-3 py-2 text-gray-900 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                                                >
                                                    {billTypes.length === 0 && <option value="">กำลังโหลด...</option>}
                                                    {billTypes.map((bt) => (
                                                        <option key={bt.id} value={bt.id}>{bt.code} - {bt.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">ประเภท VAT</label>
                                                <div className="space-y-2">
                                                    <label className="flex items-center gap-2 cursor-pointer">
                                                        <input
                                                            type="radio"
                                                            name="vatType"
                                                            checked={orderVatType === 1}
                                                            onChange={() => setOrderVatType(1)}
                                                            className="text-indigo-600 focus:ring-indigo-500"
                                                        />
                                                        <span className="text-gray-700">ไม่ดำเนินการ</span>
                                                    </label>
                                                    <label className="flex items-center gap-2 cursor-pointer">
                                                        <input
                                                            type="radio"
                                                            name="vatType"
                                                            checked={orderVatType === 2}
                                                            onChange={() => setOrderVatType(2)}
                                                            className="text-indigo-600 focus:ring-indigo-500"
                                                        />
                                                        <span className="text-gray-700">ดำเนินการ (VAT นอก)</span>
                                                    </label>
                                                    <label className="flex items-center gap-2 cursor-pointer">
                                                        <input
                                                            type="radio"
                                                            name="vatType"
                                                            checked={orderVatType === 3}
                                                            onChange={() => setOrderVatType(3)}
                                                            className="text-indigo-600 focus:ring-indigo-500"
                                                        />
                                                        <span className="text-gray-700">ดำเนินการ (VAT ใน)</span>
                                                    </label>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="border-t border-gray-200 p-4 bg-gray-50 flex-shrink-0">
                                            <button
                                                onClick={confirmToSummary}
                                                className="w-full px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition text-sm font-semibold"
                                            >
                                                ยืนยันออเดอร์
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>,
                            document.body
                        )}

                        {/* หน้าสรุปรายการสินค้า - Portal ไป body ให้ลอยตาม viewport */}
                        {showSummary && typeof document !== 'undefined' && createPortal(
                            <div className="fixed inset-0 z-[9998]">
                                <div className="fixed inset-0 bg-black bg-opacity-50" aria-hidden="true" onClick={goBackFromSummary} />
                                <div className="fixed inset-0 flex items-center justify-center p-1 sm:p-4 pointer-events-none">
                                    <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[88vh] sm:max-h-[85vh] h-[88vh] sm:h-auto overflow-hidden flex flex-col pointer-events-auto" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-center justify-between p-2 sm:p-4 border-b border-gray-200 bg-indigo-600 text-white flex-shrink-0">
                                            <div className="min-w-0">
                                                <h3 className="text-sm sm:text-lg font-bold truncate">สรุปรายการสินค้า</h3>
                                                <p className="text-xs sm:text-sm text-indigo-100 truncate">ลูกค้า: {orderCustomerName}</p>
                                                <p className="text-xs sm:text-sm text-indigo-100 truncate">ประเภทบิล: {billTypes.find(b => b.id === orderBillTypeId)?.name ?? (orderBillTypeId ? '—' : 'กำลังโหลด...')}</p>
                                                <p className="text-xs sm:text-sm text-indigo-100 truncate">VAT: {orderVatType === 1 ? 'ไม่ดำเนินการ' : orderVatType === 2 ? 'ดำเนินการ (VAT นอก)' : 'ดำเนินการ (VAT ใน)'}</p>
                                            </div>
                                            <button onClick={goBackFromSummary} className="text-white hover:text-gray-200 p-1 flex-shrink-0">
                                                <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                                </svg>
                                            </button>
                                        </div>

                                        <div className="flex-1 overflow-y-auto overflow-x-auto p-2 sm:p-4 space-y-2 sm:space-y-4 min-h-0">
                                            {loadingCart ? (
                                                <SummarySkeleton />
                                            ) : (
                                                <>
                                                    <div className="overflow-x-auto -mx-1">
                                                        <table className="min-w-full divide-y divide-gray-200 text-xs sm:text-sm">
                                                            <thead className="bg-gray-50">
                                                                <tr>
                                                                    <th className="w-7 px-0.5 py-1 sm:px-1 sm:py-2 text-center font-medium text-gray-500 uppercase tracking-tight whitespace-nowrap">#</th>
                                                                    <th className="px-1.5 py-1 sm:px-4 sm:py-2 text-left font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">ชื่อสินค้า</th>
                                                                    <th className="px-1.5 py-1 sm:px-4 sm:py-2 text-left font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">จำนวน</th>
                                                                    <th className="px-1.5 py-1 sm:px-4 sm:py-2 text-left font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">ราคา/หน่วย</th>
                                                                    <th className="px-1.5 py-1 sm:px-4 sm:py-2 text-left font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">รวม (บาท)</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="bg-white divide-y divide-gray-200">
                                                                {selectedProductsData.map((product, index) => {
                                                                    const quantity = quantities[product.id] || 1;
                                                                    const lineTotal = product.price * quantity;
                                                                    return (
                                                                        <tr key={product.id}>
                                                                            <td className="w-7 px-0.5 py-1 sm:px-1 sm:py-2 text-center text-gray-600">{index + 1}</td>
                                                                            <td className="px-1.5 py-1 sm:px-4 sm:py-2 text-gray-700 max-w-[100px] sm:max-w-none truncate sm:whitespace-normal" title={product.name}>{product.name}</td>
                                                                            <td className="px-1.5 py-1 sm:px-4 sm:py-2 text-gray-700 whitespace-nowrap">{quantity} {product.unit}</td>
                                                                            <td className="px-1.5 py-1 sm:px-4 sm:py-2 text-gray-700 whitespace-nowrap">{product.price.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                                                            <td className="px-1.5 py-1 sm:px-4 sm:py-2 text-gray-900 font-semibold whitespace-nowrap">{lineTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                                                        </tr>
                                                                    );
                                                                })}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                    <div className="bg-gray-50 border border-gray-200 rounded p-2 sm:p-3 text-xs sm:text-sm space-y-0.5 font-semibold text-gray-900 text-right flex-shrink-0">
                                                        <div>ราคาก่อน VAT: {vatSummary.amountExcludeVat.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท</div>
                                                        {vatSummary.vatAmount > 0 && (
                                                            <div>VAT 7%: {vatSummary.vatAmount.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท</div>
                                                        )}
                                                        <div className="border-t border-gray-300 pt-1 mt-1">รวม VAT: {vatSummary.amountIncludeVat.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท</div>
                                                    </div>
                                                </>
                                            )}
                                        </div>

                                        <div className="border-t border-gray-200 p-2 sm:p-4 bg-gray-50 flex-shrink-0">
                                            <div className="flex flex-wrap gap-1.5 sm:gap-2 justify-end">
                                                <button onClick={goBackFromSummary} className="px-3 py-1.5 sm:px-4 sm:py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition text-xs sm:text-sm">
                                                    ย้อนกลับ
                                                </button>
                                                <button
                                                    onClick={saveOrder}
                                                    disabled={saving || loadingCart}
                                                    className="px-3 py-1.5 sm:px-4 sm:py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    {saving ? 'กำลังบันทึก...' : (isEditMode ? 'อัพเดทออเดอร์' : 'เพิ่มออเดอร์')}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>,
                            document.body
                        )}
            </div>

            {/* Modal คำแนะนำการเปิดไมโครโฟน */}
            {showPermissionGuide && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-gray-900">ต้องการเปิดไมโครโฟน</h3>
                            <button
                                onClick={() => setShowPermissionGuide(false)}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                </svg>
                            </button>
                        </div>
                        
                        <div className="space-y-4">
                            <p className="text-sm text-gray-600">
                                กรุณาเปิดสิทธิ์ไมโครโฟนในเครื่องมือถือของคุณ:
                            </p>
                            
                            {getDeviceType() === 'android' ? (
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <h4 className="font-semibold text-blue-900 mb-2">สำหรับ Android:</h4>
                                    <p className="text-sm text-blue-800 mb-3">
                                        กดปุ่มด้านล่างเพื่อเปิดการตั้งค่าไมโครโฟนโดยตรง
                                    </p>
                                    <button
                                        onClick={() => {
                                            const opened = openAndroidMicrophoneSettings();
                                            if (!opened) {
                                                // ถ้าเปิดไม่ได้ แสดงคำแนะนำแบบเดิม
                                                alert('กรุณาไปที่: การตั้งค่า → แอป → Chrome → สิทธิ์ → ไมโครโฟน');
                                            }
                                        }}
                                        className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition text-sm font-medium flex items-center justify-center gap-2"
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                                        </svg>
                                        เปิดการตั้งค่าไมโครโฟน
                                    </button>
                                    <div className="mt-3 pt-3 border-t border-blue-200">
                                        <p className="text-xs text-blue-700 font-semibold mb-1">หรือทำตามขั้นตอน:</p>
                                        <ol className="list-decimal list-inside space-y-1 text-xs text-blue-800">
                                            <li>ไปที่ <strong>การตั้งค่า</strong> (Settings)</li>
                                            <li>เลือก <strong>แอป</strong> (Apps)</li>
                                            <li>ค้นหาและเลือก <strong>Chrome</strong> หรือเบราว์เซอร์ที่ใช้</li>
                                            <li>เลือก <strong>สิทธิ์</strong> (Permissions)</li>
                                            <li>เปิด <strong>ไมโครโฟน</strong> (Microphone)</li>
                                        </ol>
                                    </div>
                                </div>
                            ) : getDeviceType() === 'ios' ? (
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <h4 className="font-semibold text-blue-900 mb-2">สำหรับ iOS (iPhone/iPad):</h4>
                                    <ol className="list-decimal list-inside space-y-1 text-sm text-blue-800">
                                        <li>ไปที่ <strong>การตั้งค่า</strong> (Settings)</li>
                                        <li>เลื่อนลงหา <strong>Safari</strong> หรือเบราว์เซอร์ที่ใช้</li>
                                        <li>เลือก <strong>ไมโครโฟน</strong> (Microphone)</li>
                                        <li>เปิดสวิตช์ <strong>ไมโครโฟน</strong></li>
                                    </ol>
                                </div>
                            ) : (
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <h4 className="font-semibold text-blue-900 mb-2">วิธีเปิดไมโครโฟน:</h4>
                                    <p className="text-sm text-blue-800">
                                        ไปที่การตั้งค่าเบราว์เซอร์ของคุณ → ค้นหา "ไมโครโฟน" หรือ "Microphone" → เปิดสิทธิ์ให้กับเว็บไซต์นี้
                                    </p>
                                </div>
                            )}
                            
                            <div className="flex gap-2 pt-2">
                                <button
                                    onClick={() => setShowPermissionGuide(false)}
                                    className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition text-sm font-medium"
                                >
                                    ปิด
                                </button>
                                <button
                                    onClick={() => {
                                        setShowPermissionGuide(false);
                                        setTimeout(() => startSpeechRecognition(), 500);
                                    }}
                                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition text-sm font-medium"
                                >
                                    ลองอีกครั้ง
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Document Scan Modal */}
            <DocumentScanModal
                isOpen={showDocumentScanModal}
                onClose={() => setShowDocumentScanModal(false)}
                onAddProducts={handleAddProductsFromModal}
                allProducts={allProducts}
            />
        </div>
    );
};

export default ProductSelect;
