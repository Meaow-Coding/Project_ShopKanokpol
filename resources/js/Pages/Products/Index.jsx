import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { getProductsCache, setProductsCache, clearProductsCache, updateProductInCache, removeProductFromCache, getCacheVersion } from '../../utils/productsCache';

export default function ProductsIndex({ products: initialProducts = [], dataVersion: serverDataVersion = null, productsCount: serverProductsCount = 0 }) {
    const { flash, auth } = usePage().props;
    const isAdmin = auth?.user?.role === 'admin';
    
    // ดึง cache เพื่อตรวจสอบ
    const cachedProducts = getProductsCache();
    const cacheVersion = getCacheVersion();
    
    // เปรียบเทียบ version: ถ้า server version ต่างจาก cache version แสดงว่ามีการอัพเดท
    const isVersionMatch = serverDataVersion && cacheVersion && serverDataVersion === cacheVersion;
    const shouldUseCache = cachedProducts && cachedProducts.length > 0 && isVersionMatch;
    
    // Log สำหรับ debug
    if (serverDataVersion && cacheVersion) {
        if (isVersionMatch) {
            console.log('✅ Cache version matches server version - using cache');
        } else {
            console.log('⚠️ Cache version mismatch - loading fresh data', {
                cacheVersion: cacheVersion.substring(0, 8) + '...',
                serverVersion: serverDataVersion.substring(0, 8) + '...',
            });
        }
    }
    
    // ฟังก์ชันช่วยเตรียมข้อมูลสำหรับการค้นหา (Pre-compute) - เหลือไว้แค่แปลง Type พื้นฐาน
    const prepareProductsForSearch = (rawData) => {
        if (!Array.isArray(rawData)) return [];
        return rawData; // ส่งกลับเลย ไม่ต้อง pre-compute search fields แล้ว เพื่อลดความซับซ้อน
    };

    // ตรวจสอบ cache ก่อน: ใช้ cache ถ้า version ตรงกัน, ถ้าไม่ตรงให้ใช้ข้อมูลใหม่
    // ถ้าไม่มี server version หรือไม่มี cache ให้ใช้ initialProducts
    const initialData = shouldUseCache
        ? cachedProducts
        : (initialProducts.length > 0 ? prepareProductsForSearch(initialProducts) : (cachedProducts || []));

    // เก็บข้อมูลสินค้าไว้ใน state (โหลดครั้งแรกจาก props หรือ cache)
    const [products, setProducts] = useState(() => initialData);
    
    // เก็บข้อมูลว่าโหลดจาก cache หรือไม่
    const loadedFromCache = useRef(shouldUseCache);
    
    // เมื่อ component mount และไม่มี initialProducts แต่มี cache ให้ใช้ cache
    useEffect(() => {
        if (initialProducts.length === 0 && cachedProducts && cachedProducts.length > 0) {
            setProducts(cachedProducts);
            loadedFromCache.current = true;
        }
    }, []); // รันครั้งเดียวเมื่อ mount
    
    // ใช้ ref เพื่อเก็บข้อมูลเดิมเพื่อเปรียบเทียบ
    const prevInitialProductsRef = useRef(initialProducts);
    
    // อัพเดท products เมื่อ initialProducts เปลี่ยน (เช่น เมื่อ redirect กลับมาหลังจากแก้ไข)
    useEffect(() => {
        // ถ้าโหลดจาก cache แล้ว และ initialProducts ว่างเปล่า ไม่ต้องอัพเดท
        if (loadedFromCache.current && initialProducts.length === 0) {
            return; // ใช้ cache ต่อ
        }
        
        // ถ้ามี cache และ initialProducts ว่างเปล่า ให้ใช้ cache
        const cached = getProductsCache();
        if (initialProducts.length === 0 && cached && cached.length > 0) {
            setProducts(cached);
            loadedFromCache.current = true;
            return;
        }
        
        // ถ้า initialProducts ว่างเปล่าและไม่มี cache ไม่ต้องทำอะไร
        if (initialProducts.length === 0) {
            return;
        }
        
        const prevProducts = prevInitialProductsRef.current;
        
        // เปรียบเทียบว่า initialProducts เปลี่ยนหรือไม่
        const prevIds = prevProducts.map(p => p.id).sort().join(',');
        const newIds = initialProducts.map(p => p.id).sort().join(',');
        
        // ถ้า ID ต่างกัน หรือจำนวนต่างกัน แสดงว่ามีการเพิ่ม/ลบสินค้า ให้อัพเดททั้งหมด
        if (prevIds !== newIds || prevProducts.length !== initialProducts.length) {
            const preparedProducts = prepareProductsForSearch(initialProducts);
            setProducts(preparedProducts);
            // เก็บใน cache พร้อม version
            setProductsCache(preparedProducts, serverDataVersion);
            loadedFromCache.current = false;
            prevInitialProductsRef.current = initialProducts;
        } else {
            // ถ้า ID เหมือนกัน ให้ merge ข้อมูลเฉพาะที่เปลี่ยน
            setProducts(prevProductsState => {
                const updated = prevProductsState.map(prevProduct => {
                    const newProduct = initialProducts.find(p => p.id === prevProduct.id);
                    if (newProduct) {
                        // เปรียบเทียบว่าข้อมูลเปลี่ยนหรือไม่
                        // หมายเหตุ: เราเทียบเฉพาะข้อมูลหลัก
                        const prevStr = JSON.stringify(prevProduct);
                        const newStr = JSON.stringify(newProduct);
                        if (prevStr !== newStr) {
                            // ถ้าเปลี่ยน ให้ใช้ค่าใหม่
                            return newProduct;
                        }
                    }
                    return prevProduct;
                });
                
                // เพิ่ม products ใหม่ที่ไม่มีใน state เดิม
                initialProducts.forEach(newProduct => {
                    if (!prevProductsState.find(p => p.id === newProduct.id)) {
                        updated.push(newProduct);
                    }
                });
                
                // เรียงลำดับ
                const sorted = updated.sort((a, b) => {
                    const dateCompare = new Date(b.created_at || 0) - new Date(a.created_at || 0);
                    if (dateCompare !== 0) return dateCompare;
                    return b.id - a.id;
                });
                
                // เก็บใน cache พร้อม version
                setProductsCache(sorted, serverDataVersion);
                loadedFromCache.current = false;
                
                return sorted;
            });
            prevInitialProductsRef.current = initialProducts;
        }
    }, [initialProducts]);
    
    // เก็บข้อมูลใน cache เมื่อ products เปลี่ยน (แต่ไม่ใช่ตอนโหลดครั้งแรก)
    useEffect(() => {
        if (!loadedFromCache.current && products.length > 0 && serverDataVersion) {
            setProductsCache(products, serverDataVersion);
        }
    }, [products, serverDataVersion]);
    
    // อ่าน query params จาก URL เมื่อโหลดหน้า
    const urlParams = new URLSearchParams(window.location.search);
    const [filters, setFilters] = useState({
        code: urlParams.get('code') || '',
        name: urlParams.get('name') || '',
        unit: urlParams.get('unit') || '',
        price: urlParams.get('price') || '',
        status: urlParams.get('status') || 'all', // all, active, hidden
    });
    const [currentPage, setCurrentPage] = useState(parseInt(urlParams.get('page')) || 1);
    const itemsPerPage = 20; // ปรับกลับเป็น 20 รายการต่อหน้า

    // Client-side filtering - คำนวณสดเพื่อความแม่นยำสูงสุด (ตัดปัญหา Pre-compute)
    const filteredProducts = useMemo(() => {
        // เตรียม keywords (เริ่มค้นหาเมื่อพิมพ์ครบ 3 ตัวอักษรขึ้นไป)
        const codeInput = filters.code ? String(filters.code).toLowerCase().trim() : '';
        const codeKeyword = codeInput.length >= 3 ? codeInput : '';

        const nameInput = filters.name ? String(filters.name).toLowerCase().trim() : '';
        const nameKeywords = nameInput.length >= 3 ? nameInput.split(/\s+/) : [];

        const unitInput = filters.unit ? String(filters.unit).toLowerCase().trim() : '';
        const unitKeywords = unitInput.length >= 3 ? unitInput.split(/\s+/) : [];
        
        // Price handling (ราคาค้นหาได้ทันที ไม่ต้องรอ 3 ตัว)
        const priceVal = parseFloat(filters.price);
        const hasPriceFilter = !isNaN(priceVal) && filters.price !== '';

        // หน้าจัดการสินค้า: แสดงสินค้าทั้งหมดตอนแรก (ไม่ต้องรอ filter)
        // แต่ถ้ามี filter ที่ครบ 3 ตัวอักษรหรือราคา จะกรองตาม filter นั้น
        return products.filter((product) => {
            // 1. Filter by Status
            if (filters.status !== 'all') {
                if (filters.status === 'active' && product.is_deleted) return false;
                if (filters.status === 'hidden' && !product.is_deleted) return false;
            }

            // 2. Filter by Code
            if (codeKeyword) {
                const productCode = product.code ? String(product.code).toLowerCase() : '';
                if (!productCode.includes(codeKeyword)) {
                    return false;
                }
            }

            // 2. Filter by Name (รองรับการเว้นวรรคและสลับที่ได้)
            if (nameKeywords.length > 0) {
                const productName = product.name ? String(product.name).toLowerCase() : '';
                // เช็คว่าทุกคำที่พิมพ์มีอยู่ในชื่อสินค้าหรือไม่ (ไม่ต้องเรียงลำดับ)
                // เช่น พิมพ์ "กา แฟ" หรือ "แฟ กา" จะหา "กาแฟ" เจอทั้งคู่
                for (let i = 0; i < nameKeywords.length; i++) {
                    const keyword = nameKeywords[i];
                    if (keyword && !productName.includes(keyword)) {
                        return false;
                    }
                }
            }

            // 3. Filter by Unit (รองรับการเว้นวรรคและสลับที่ได้)
            if (unitKeywords.length > 0) {
                const productUnit = product.unit ? String(product.unit).toLowerCase() : '';
                // เช็คว่าทุกคำที่พิมพ์มีอยู่ในหน่วยสินค้าหรือไม่ (ไม่ต้องเรียงลำดับ)
                // เช่น พิมพ์ "กา แฟ" หรือ "แฟ กา" จะหา "กาแฟ" เจอทั้งคู่
                for (let i = 0; i < unitKeywords.length; i++) {
                    const keyword = unitKeywords[i];
                    if (keyword && !productUnit.includes(keyword)) {
                        return false;
                    }
                }
            }

            // 4. Filter by Price
            if (hasPriceFilter) {
                const productPrice = parseFloat(product.price);
                // เทียบแบบมีความคลาดเคลื่อนเล็กน้อยได้ (Epsilon) สำหรับ Float หรือเทียบตรงๆ
                if (Math.abs(productPrice - priceVal) > 0.01) {
                    return false;
                }
            }

            return true;
        });
    }, [products, filters]);

    // Pagination calculation
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedProducts = filteredProducts.slice(startIndex, endIndex);

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [filters]);

    const handleFilterChange = (key, value) => {
        setFilters(prev => {
            const newFilters = { ...prev, [key]: value };
            // อัพเดท URL query params เมื่อมีการค้นหา
            updateUrlParams(newFilters, currentPage);
            return newFilters;
        });
    };

    // ฟังก์ชันอัพเดท URL query params
    const updateUrlParams = (filters, page) => {
        const params = new URLSearchParams();
        if (filters.code) params.set('code', filters.code);
        if (filters.name) params.set('name', filters.name);
        if (filters.unit) params.set('unit', filters.unit);
        if (filters.price) params.set('price', filters.price);
        if (filters.status && filters.status !== 'all') params.set('status', filters.status);
        if (page > 1) params.set('page', page);
        
        const queryString = params.toString();
        const newUrl = queryString ? `/products?${queryString}` : '/products';
        window.history.pushState({}, '', newUrl);
    };

    const clearFilters = () => {
        const clearedFilters = { code: '', name: '', unit: '', price: '', status: 'all' };
        setFilters(clearedFilters);
        updateUrlParams(clearedFilters, 1);
        setCurrentPage(1);
    };

    const handleToggleStatus = (productId) => {
        // อัพเดทข้อมูลสินค้าใน state ทันที (optimistic update)
        setProducts(prevProducts => {
            const updated = prevProducts.map(product => {
                if (product.id === productId) {
                    const newProduct = {
                        ...product,
                        is_deleted: !product.is_deleted
                    };
                    // อัพเดทใน cache (เก็บ version เดิม)
                    updateProductInCache(productId, newProduct);
                    return newProduct;
                }
                return product;
            });
            return updated;
        });
        
        router.post(`/products/${productId}/toggle-status`, {}, {
            preserveScroll: true,
            preserveState: true,
            onError: () => {
                // ถ้าเกิด error ให้ revert กลับ
                setProducts(prevProducts => 
                    prevProducts.map(product => {
                        if (product.id === productId) {
                            const reverted = {
                                ...product,
                                is_deleted: !product.is_deleted
                            };
                            // อัพเดทใน cache
                            updateProductInCache(productId, reverted);
                            return reverted;
                        }
                        return product;
                    })
                );
            },
        });
    };


    const handlePageChange = (page) => {
        setCurrentPage(page);
        updateUrlParams(filters, page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <AppLayout title="จัดการสินค้า">
            <Head title="จัดการสินค้า" />
            
            {flash?.success && (
                <div className="fixed left-4 top-24 z-50 p-4 sm:p-6 bg-green-500/90 backdrop-blur-md text-white rounded-2xl shadow-2xl animate-scale-in border border-green-400/50">
                    <div className="flex items-center">
                        <svg className="w-6 h-6 sm:w-8 sm:h-8 mr-2 sm:mr-3 flex-shrink-0 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        <span className="font-bold text-lg sm:text-xl">{flash.success}</span>
                    </div>
                </div>
            )}

            <div className="py-6 sm:py-8 px-2 sm:px-6 lg:px-8 font-sans">
                <div className="max-w-7xl mx-auto">
                    {/* Header */}
                    <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row justify-between items-center gap-4 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-700 to-purple-700 drop-shadow-sm tracking-tight">
                            จัดการสินค้า
                        </h1>
                        <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto justify-center sm:justify-end">
                            {isAdmin && (
                                <>
                                    <Link
                                        href="/admin/dashboard"
                                        className="group inline-flex items-center px-3 sm:px-5 py-2 sm:py-3 bg-white/80 backdrop-blur-sm text-gray-700 font-bold rounded-xl sm:rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border border-white/60 text-sm sm:text-base"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6 mr-1 sm:mr-2 text-gray-500 group-hover:text-indigo-600 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                                        </svg>
                                        <span className="hidden sm:inline">Dashboard</span>
                                    </Link>
                                    <Link
                                        href="/admin/database-management"
                                        className="group inline-flex items-center px-3 sm:px-5 py-2 sm:py-3 bg-white/80 backdrop-blur-sm text-gray-700 font-bold rounded-xl sm:rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border border-white/60 text-sm sm:text-base"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6 mr-1 sm:mr-2 text-purple-500 group-hover:text-purple-700 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
                                        </svg>
                                        <span className="hidden sm:inline">ฐานข้อมูล</span>
                                    </Link>
                                </>
                            )}
                        <Link
                            href="/products/create"
                            className="inline-flex items-center px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm sm:text-lg font-bold rounded-xl sm:rounded-2xl shadow-lg hover:shadow-indigo-500/40 hover:-translate-y-1 transition-all duration-300 whitespace-nowrap"
                        >
                            <svg className="w-5 h-5 sm:w-6 sm:h-6 mr-1 sm:mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4"></path>
                            </svg>
                            เพิ่มสินค้า
                        </Link>
                        </div>
                    </div>

                    {/* Search Form */}
                    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-8 mb-6 sm:mb-10 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 sm:gap-6 mb-4 sm:mb-6">
                            <div className="group">
                                <label htmlFor="code" className="block text-sm sm:text-base font-bold text-gray-700 mb-1 sm:mb-2 ml-1">
                                    บาร์โค้ด
                                </label>
                                <input
                                    type="text"
                                    id="code"
                                    value={filters.code}
                                    onChange={(e) => handleFilterChange('code', e.target.value)}
                                    className="glass-input w-full px-4 sm:px-5 py-2 sm:py-3 rounded-xl sm:rounded-2xl text-sm sm:text-base font-medium"
                                    placeholder="สแกน..."
                                    autoFocus
                                />
                            </div>

                            <div className="lg:col-span-2 group">
                                <label htmlFor="name" className="block text-sm sm:text-base font-bold text-gray-700 mb-1 sm:mb-2 ml-1">
                                    ชื่อสินค้า
                                </label>
                                <input
                                    type="text"
                                    id="name"
                                    value={filters.name}
                                    onChange={(e) => handleFilterChange('name', e.target.value)}
                                    className="glass-input w-full px-4 sm:px-5 py-2 sm:py-3 rounded-xl sm:rounded-2xl text-sm sm:text-base font-medium"
                                    placeholder="ค้นหา..."
                                />
                            </div>

                            <div className="group">
                                <label htmlFor="unit" className="block text-sm sm:text-base font-bold text-gray-700 mb-1 sm:mb-2 ml-1">
                                    หน่วย
                                </label>
                                <input
                                    type="text"
                                    id="unit"
                                    value={filters.unit}
                                    onChange={(e) => handleFilterChange('unit', e.target.value)}
                                    className="glass-input w-full px-4 sm:px-5 py-2 sm:py-3 rounded-xl sm:rounded-2xl text-sm sm:text-base font-medium"
                                    placeholder="ชิ้น..."
                                />
                            </div>

                            <div className="group">
                                <label htmlFor="status" className="block text-sm sm:text-base font-bold text-gray-700 mb-1 sm:mb-2 ml-1">
                                    สถานะ
                                </label>
                                <div className="relative">
                                <select
                                    id="status"
                                    value={filters.status}
                                    onChange={(e) => handleFilterChange('status', e.target.value)}
                                        className="glass-input w-full px-4 sm:px-5 py-2 sm:py-3 rounded-xl sm:rounded-2xl text-sm sm:text-base font-medium appearance-none cursor-pointer"
                                >
                                    <option value="all">ทั้งหมด</option>
                                        <option value="active">แสดงอยู่</option>
                                    <option value="hidden">ซ่อนอยู่</option>
                                </select>
                                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 sm:px-5 text-gray-500">
                                        <svg className="h-4 w-4 sm:h-5 sm:w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                                    </div>
                                </div>
                            </div>

                            <div className="group">
                                <label htmlFor="price" className="block text-sm sm:text-base font-bold text-gray-700 mb-1 sm:mb-2 ml-1">
                                    ราคา
                                </label>
                                <input
                                    type="number"
                                    id="price"
                                    value={filters.price}
                                    onChange={(e) => handleFilterChange('price', e.target.value)}
                                    step="0.01"
                                    min="0"
                                    className="glass-input w-full px-4 sm:px-5 py-2 sm:py-3 rounded-xl sm:rounded-2xl text-sm sm:text-base font-medium"
                                    placeholder="0.00"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end pt-3 sm:pt-4 border-t border-gray-100/30">
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="group flex items-center px-4 sm:px-6 py-2 sm:py-3 bg-white/50 hover:bg-white text-gray-600 font-semibold rounded-xl transition-all duration-300 text-xs sm:text-sm hover:shadow-md border border-gray-100/50"
                            >
                                <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2 text-gray-400 group-hover:text-gray-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                                </svg>
                                ล้างตัวกรอง
                            </button>
                        </div>
                    </div>

                    {/* Products Table */}
                    <div className="glass-panel rounded-2xl sm:rounded-3xl overflow-hidden border border-white/60 animate-fade-in-up shadow-2xl" style={{ animationDelay: '0.3s' }}>
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-100/50 table-fixed">
                                <thead>
                                    <tr className="bg-gradient-to-r from-indigo-600/95 to-purple-600/95 text-white shadow-lg backdrop-blur-md">
                                        <th className="px-4 sm:px-6 py-3 sm:py-5 text-left text-xs sm:text-sm font-extrabold uppercase tracking-wider w-[20%] sm:w-[15%]">
                                            บาร์โค้ด
                                        </th>
                                        <th className="px-4 sm:px-6 py-3 sm:py-5 text-left text-xs sm:text-sm font-extrabold uppercase tracking-wider w-[30%] sm:w-[35%]">
                                            ชื่อสินค้า
                                        </th>
                                        <th className="px-4 sm:px-6 py-3 sm:py-5 text-left text-xs sm:text-sm font-extrabold uppercase tracking-wider w-[20%] sm:w-[15%]">
                                            ราคา
                                        </th>
                                        <th className="px-4 sm:px-6 py-3 sm:py-5 text-left text-xs sm:text-sm font-extrabold uppercase tracking-wider w-[15%] sm:w-[10%] hidden sm:table-cell">
                                            หน่วย
                                        </th>
                                        <th className="px-4 sm:px-6 py-3 sm:py-5 text-right text-xs sm:text-sm font-extrabold uppercase tracking-wider w-[30%] sm:w-[25%]">
                                            จัดการ
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white/30 divide-y divide-gray-100/30">
                                    {paginatedProducts.length > 0 ? (
                                        paginatedProducts.map((product, index) => (
                                            <tr
                                                key={product.id}
                                                className={`group transition-all duration-300 hover:bg-white/90 hover:shadow-md hover:z-10 relative ${
                                                    product.is_deleted ? 'bg-gray-50/50 grayscale opacity-60 hover:opacity-100' : ''
                                                } animate-fade-in-up`}
                                                style={{ animationDelay: `${0.1 + (index * 0.05)}s`, animationFillMode: 'both' }}
                                            >
                                                <td className="px-4 sm:px-6 py-3 sm:py-5 whitespace-nowrap text-sm sm:text-base font-medium text-gray-700 group-hover:text-indigo-700 transition-colors">
                                                    <div className="flex items-center">
                                                    {product.is_deleted && (
                                                            <span className="inline-flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 mr-2 sm:mr-3 rounded-full bg-gray-200 text-gray-500">
                                                                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"></path>
                                                        </svg>
                                                            </span>
                                                    )}
                                                        <span className="font-mono tracking-wide text-gray-600 truncate max-w-[80px] sm:max-w-none block">{product.code || <span className="text-gray-400 italic font-sans text-xs">ไม่มี</span>}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 sm:px-6 py-3 sm:py-5 text-sm sm:text-base text-gray-800 font-semibold group-hover:text-black tracking-tight">
                                                    <div className="truncate max-w-[120px] sm:max-w-xs">{product.name}</div>
                                                </td>
                                                <td className="px-4 sm:px-6 py-3 sm:py-5 whitespace-nowrap">
                                                    <span className="text-sm sm:text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">
                                                        {product.price.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </span>
                                                    <span className="text-gray-400 text-xs font-medium ml-1 hidden sm:inline">บาท</span>
                                                </td>
                                                <td className="px-4 sm:px-6 py-3 sm:py-5 whitespace-nowrap text-sm sm:text-base text-gray-600 hidden sm:table-cell">
                                                    <span className="px-2 sm:px-3 py-1 sm:py-1.5 bg-white/50 rounded-lg text-xs sm:text-sm font-semibold text-gray-600 border border-gray-100 shadow-sm">
                                                    {product.unit}
                                                    </span>
                                                </td>
                                                <td className="px-4 sm:px-6 py-3 sm:py-5 whitespace-nowrap text-right text-sm sm:text-base font-medium">
                                                    <div className="inline-flex gap-2 sm:gap-3 opacity-90 sm:opacity-80 group-hover:opacity-100 transition-all duration-300">
                                                        <Link
                                                            href={`/products/${product.id}/edit?${new URLSearchParams({
                                                                ...(filters.code && { code: filters.code }),
                                                                ...(filters.name && { name: filters.name }),
                                                                ...(filters.unit && { unit: filters.unit }),
                                                                ...(filters.price && { price: filters.price }),
                                                                ...(filters.status && filters.status !== 'all' && { status: filters.status }),
                                                                ...(currentPage > 1 && { page: currentPage.toString() }),
                                                            }).toString()}`}
                                                            className="inline-flex items-center justify-center px-3 sm:px-4 py-1.5 sm:py-2 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white rounded-lg sm:rounded-xl shadow-md hover:shadow-orange-500/40 transition-all hover:-translate-y-1"
                                                        >
                                                            <svg className="w-4 h-4 sm:w-5 sm:h-5 sm:mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                                                            </svg>
                                                            <span className="font-bold hidden sm:inline">แก้ไข</span>
                                                        </Link>
                                                        <button
                                                            onClick={() => handleToggleStatus(product.id)}
                                                            className={`inline-flex items-center justify-center px-3 sm:px-4 py-1.5 sm:py-2 text-white rounded-lg sm:rounded-xl shadow-md transition-all hover:-translate-y-1 ${
                                                                product.is_deleted
                                                                    ? 'bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 hover:shadow-gray-500/40'
                                                                    : 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 hover:shadow-emerald-500/40'
                                                            }`}
                                                        >
                                                            {product.is_deleted ? (
                                                                <>
                                                                    <svg className="w-4 h-4 sm:w-5 sm:h-5 sm:mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"></path>
                                                                    </svg>
                                                                    <span className="font-bold hidden sm:inline">เลิกซ่อน</span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <svg className="w-4 h-4 sm:w-5 sm:h-5 sm:mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                                                                    </svg>
                                                                    <span className="font-bold hidden sm:inline">ซ่อน</span>
                                                                </>
                                                            )}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="5" className="px-4 sm:px-6 py-12 sm:py-24 text-center">
                                                <div className="flex flex-col items-center justify-center">
                                                    <div className="w-20 h-20 sm:w-32 sm:h-32 bg-indigo-50/50 rounded-full flex items-center justify-center mb-4 sm:mb-6 shadow-inner">
                                                        <svg className="h-10 w-10 sm:h-16 sm:w-16 text-indigo-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"></path>
                                                </svg>
                                                    </div>
                                                    <p className="text-lg sm:text-xl font-bold text-gray-800">ไม่พบสินค้า</p>
                                                    <p className="text-sm sm:text-base text-gray-500 mt-2">ลองเปลี่ยนคำค้นหา หรือเพิ่มสินค้าใหม่</p>
                                                    <button 
                                                        onClick={clearFilters}
                                                        className="mt-4 sm:mt-6 px-4 sm:px-6 py-2 sm:py-3 bg-white text-indigo-600 rounded-xl hover:bg-indigo-50 transition-all text-sm sm:text-base font-bold shadow-sm border border-indigo-100"
                                                    >
                                                        ล้างการค้นหาทั้งหมด
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="px-4 sm:px-8 py-4 sm:py-6 border-t border-white/40 bg-white/40 backdrop-blur-md">
                                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-6">
                                    <div className="text-sm sm:text-base text-gray-600 font-medium order-2 sm:order-1">
                                        {filteredProducts.length > 0 ? (
                                            <>แสดง <span className="text-indigo-700 font-bold text-base sm:text-lg">{startIndex + 1}</span> ถึง <span className="text-indigo-700 font-bold text-base sm:text-lg">{Math.min(endIndex, filteredProducts.length)}</span> จาก <span className="text-indigo-700 font-bold text-base sm:text-lg">{filteredProducts.length}</span> รายการ</>
                                        ) : (
                                            <>ไม่พบสินค้า</>
                                        )}
                                    </div>
                                    <div className="flex gap-2 flex-wrap justify-center order-1 sm:order-2">
                                        {/* Previous Button */}
                                        <button
                                            onClick={() => handlePageChange(currentPage - 1)}
                                            disabled={currentPage === 1}
                                            className={`px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base rounded-xl transition-all font-semibold ${
                                                currentPage === 1
                                                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                    : 'bg-white/80 text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 border border-gray-200 hover:border-indigo-200 shadow-sm'
                                            }`}
                                        >
                                            «
                                        </button>

                                        {/* Page Numbers */}
                                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                                            if (
                                                page === 1 ||
                                                page === totalPages ||
                                                (page >= currentPage - 1 && page <= currentPage + 1)
                                            ) {
                                                return (
                                                    <button
                                                        key={page}
                                                        onClick={() => handlePageChange(page)}
                                                        className={`w-9 h-9 sm:w-11 sm:h-11 flex items-center justify-center text-sm sm:text-base rounded-xl transition-all ${
                                                            page === currentPage
                                                                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-300 scale-110 font-bold z-10'
                                                                : 'bg-white/80 text-gray-600 hover:bg-indigo-50 hover:text-indigo-600 border border-gray-200 hover:border-indigo-200'
                                                        }`}
                                                    >
                                                        {page}
                                                    </button>
                                                );
                                            } else if (
                                                page === currentPage - 2 ||
                                                page === currentPage + 2
                                            ) {
                                                return (
                                                    <span
                                                        key={page}
                                                        className="px-1 sm:px-2 py-2 text-sm sm:text-base text-gray-400 font-bold self-end mb-1 sm:mb-2"
                                                    >
                                                        ...
                                                    </span>
                                                );
                                            }
                                            return null;
                                        })}

                                        {/* Next Button */}
                                        <button
                                            onClick={() => handlePageChange(currentPage + 1)}
                                            disabled={currentPage === totalPages}
                                            className={`px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base rounded-xl transition-all font-semibold ${
                                                currentPage === totalPages
                                                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                    : 'bg-white/80 text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 border border-gray-200 hover:border-indigo-200 shadow-sm'
                                                    }`}
                                        >
                                            »
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
