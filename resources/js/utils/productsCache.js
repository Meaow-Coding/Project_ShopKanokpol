/**
 * Products Cache Utility
 * เก็บข้อมูลสินค้าไว้ใน localStorage และ memory เพื่อไม่ต้องโหลดใหม่ทุกครั้ง
 */

const CACHE_KEY = 'products_cache';
const CACHE_TIMESTAMP_KEY = 'products_cache_timestamp';
const CACHE_VERSION_KEY = 'products_cache_version'; // เก็บ dataVersion (ETag)
const CACHE_EXPIRY = 5 * 60 * 1000; // 5 นาที (300,000 ms)

// Memory cache (เร็วกว่า localStorage)
let memoryCache = null;
let memoryCacheTimestamp = null;
let memoryCacheVersion = null; // เก็บ dataVersion

/**
 * เก็บข้อมูลสินค้าไว้ใน cache
 * @param {Array} products - ข้อมูลสินค้า
 * @param {string} dataVersion - Version/ETag ของข้อมูล (จาก server)
 */
export function setProductsCache(products, dataVersion = null) {
    try {
        const data = {
            products: products,
            timestamp: Date.now(),
            dataVersion: dataVersion, // เก็บ version ด้วย
        };
        
        // เก็บใน memory
        memoryCache = products;
        memoryCacheTimestamp = Date.now();
        memoryCacheVersion = dataVersion;
        
        // เก็บใน localStorage
        localStorage.setItem(CACHE_KEY, JSON.stringify(data));
        localStorage.setItem(CACHE_TIMESTAMP_KEY, Date.now().toString());
        if (dataVersion) {
            localStorage.setItem(CACHE_VERSION_KEY, dataVersion);
        }
        
        console.log('✅ Products cached:', products.length, 'items', dataVersion ? `(version: ${dataVersion.substring(0, 8)}...)` : '');
    } catch (error) {
        console.error('❌ Error caching products:', error);
        // ถ้า localStorage เต็มหรือมีปัญหา ให้ใช้แค่ memory cache
        memoryCache = products;
        memoryCacheTimestamp = Date.now();
        memoryCacheVersion = dataVersion;
    }
}

/**
 * ดึงข้อมูลสินค้าจาก cache
 * @returns {Array|null} ข้อมูลสินค้าหรือ null
 */
export function getProductsCache() {
    // ตรวจสอบ memory cache ก่อน (เร็วกว่า)
    if (memoryCache && memoryCacheTimestamp) {
        const age = Date.now() - memoryCacheTimestamp;
        if (age < CACHE_EXPIRY) {
            console.log('✅ Using memory cache (age:', Math.round(age / 1000), 'seconds)', memoryCacheVersion ? `(version: ${memoryCacheVersion.substring(0, 8)}...)` : '');
            return memoryCache;
        }
    }
    
    // ตรวจสอบ localStorage
    try {
        const cachedData = localStorage.getItem(CACHE_KEY);
        const cachedTimestamp = localStorage.getItem(CACHE_TIMESTAMP_KEY);
        
        if (cachedData && cachedTimestamp) {
            const data = JSON.parse(cachedData);
            const age = Date.now() - parseInt(cachedTimestamp);
            
            if (age < CACHE_EXPIRY) {
                // อัพเดท memory cache
                memoryCache = data.products;
                memoryCacheTimestamp = parseInt(cachedTimestamp);
                memoryCacheVersion = data.dataVersion || localStorage.getItem(CACHE_VERSION_KEY);
                
                console.log('✅ Using localStorage cache (age:', Math.round(age / 1000), 'seconds)', memoryCacheVersion ? `(version: ${memoryCacheVersion.substring(0, 8)}...)` : '');
                return data.products;
            } else {
                // Cache หมดอายุ
                console.log('⚠️ Cache expired, clearing...');
                clearProductsCache();
            }
        }
    } catch (error) {
        console.error('❌ Error reading cache:', error);
        clearProductsCache();
    }
    
    return null;
}

/**
 * ดึง dataVersion จาก cache
 * @returns {string|null} dataVersion หรือ null
 */
export function getCacheVersion() {
    if (memoryCacheVersion) {
        return memoryCacheVersion;
    }
    
    try {
        const cachedData = localStorage.getItem(CACHE_KEY);
        if (cachedData) {
            const data = JSON.parse(cachedData);
            return data.dataVersion || localStorage.getItem(CACHE_VERSION_KEY);
        }
    } catch (error) {
        // ignore
    }
    
    return null;
}

/**
 * เปรียบเทียบ cache version กับ server version
 * @param {string} serverVersion - Version จาก server
 * @returns {boolean} true ถ้า version ตรงกัน (cache ยังใช้ได้)
 */
export function isCacheVersionValid(serverVersion) {
    if (!serverVersion) {
        return false; // ถ้า server ไม่ส่ง version มา ให้ถือว่า cache ไม่ valid
    }
    
    const cacheVersion = getCacheVersion();
    if (!cacheVersion) {
        return false; // ถ้าไม่มี cache version ให้ถือว่าไม่ valid
    }
    
    return cacheVersion === serverVersion;
}

/**
 * ลบ cache ทั้งหมด
 */
export function clearProductsCache() {
    try {
        localStorage.removeItem(CACHE_KEY);
        localStorage.removeItem(CACHE_TIMESTAMP_KEY);
        localStorage.removeItem(CACHE_VERSION_KEY);
        memoryCache = null;
        memoryCacheTimestamp = null;
        memoryCacheVersion = null;
        console.log('✅ Products cache cleared');
    } catch (error) {
        console.error('❌ Error clearing cache:', error);
    }
}

/**
 * อัพเดทสินค้าเฉพาะตัวใน cache (เมื่อแก้ไข)
 * @param {number} productId - ID ของสินค้า
 * @param {object} updatedProduct - ข้อมูลสินค้าที่อัพเดท
 * @param {string} newDataVersion - Version ใหม่ (ถ้ามี)
 */
export function updateProductInCache(productId, updatedProduct, newDataVersion = null) {
    const cached = getProductsCache();
    if (cached && Array.isArray(cached)) {
        const index = cached.findIndex(p => p.id === productId);
        if (index !== -1) {
            cached[index] = {
                ...cached[index],
                ...updatedProduct,
            };
            // ใช้ version ใหม่ถ้ามี หรือใช้ version เดิม
            const version = newDataVersion || getCacheVersion();
            setProductsCache(cached, version);
            console.log('✅ Product updated in cache:', productId);
        }
    }
}

/**
 * เพิ่มสินค้าใหม่ใน cache
 */
export function addProductToCache(newProduct) {
    const cached = getProductsCache();
    if (cached && Array.isArray(cached)) {
        cached.unshift(newProduct); // เพิ่มที่ต้น array
        setProductsCache(cached);
        console.log('✅ Product added to cache:', newProduct.id);
    }
}

/**
 * ลบสินค้าจาก cache (soft delete - mark as deleted)
 */
export function removeProductFromCache(productId) {
    const cached = getProductsCache();
    if (cached && Array.isArray(cached)) {
        const index = cached.findIndex(p => p.id === productId);
        if (index !== -1) {
            cached[index] = {
                ...cached[index],
                is_deleted: true,
            };
            setProductsCache(cached);
            console.log('✅ Product marked as deleted in cache:', productId);
        }
    }
}

/**
 * ตรวจสอบว่า cache ยังใช้ได้หรือไม่
 */
export function isCacheValid() {
    if (memoryCache && memoryCacheTimestamp) {
        const age = Date.now() - memoryCacheTimestamp;
        return age < CACHE_EXPIRY;
    }
    
    try {
        const cachedTimestamp = localStorage.getItem(CACHE_TIMESTAMP_KEY);
        if (cachedTimestamp) {
            const age = Date.now() - parseInt(cachedTimestamp);
            return age < CACHE_EXPIRY;
        }
    } catch (error) {
        // ignore
    }
    
    return false;
}
