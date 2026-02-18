import axios from 'axios';
window.axios = axios;

window.axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';

// ===== CSRF Token Management =====
// ฟังก์ชันดึง CSRF token
const getCsrfToken = () => {
    const metaToken = document.querySelector('meta[name="csrf-token"]')?.content;
    if (metaToken) return metaToken;
    
    // Fallback: ลองดึงจาก cookie (Laravel ใช้ XSRF-TOKEN)
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
        const [name, value] = cookie.trim().split('=');
        if (name === 'XSRF-TOKEN') {
            return decodeURIComponent(value);
        }
    }
    
    return '';
};

// ตั้งค่า CSRF token ใน axios default headers
const updateCsrfToken = () => {
    const token = getCsrfToken();
    if (token) {
        window.axios.defaults.headers.common['X-CSRF-TOKEN'] = token;
        window.axios.defaults.headers.common['X-XSRF-TOKEN'] = token;
    }
};

// อัพเดท CSRF token ทันที
updateCsrfToken();

// อัพเดท CSRF token ทุกครั้งที่มีการเปลี่ยน meta tag
const metaObserver = new MutationObserver(() => {
    updateCsrfToken();
});

const metaTag = document.querySelector('meta[name="csrf-token"]');
if (metaTag) {
    metaObserver.observe(metaTag, {
        attributes: true,
        attributeFilter: ['content']
    });
}

// ฟังก์ชัน refresh CSRF token - ใช้ร่วมกันทั้ง auto refresh และ manual refresh
const refreshCsrfToken = async (silent = false) => {
    try {
        const response = await fetch('/api/csrf-refresh', {
            method: 'GET',
            credentials: 'same-origin',
            headers: {
                'Accept': 'application/json',
            }
        });
        
            if (response.ok) {
            const data = await response.json();
            // อัพเดท CSRF token จาก response
            if (data.csrf_token) {
                const metaTag = document.querySelector('meta[name="csrf-token"]');
                if (metaTag) {
                    metaTag.setAttribute('content', data.csrf_token);
                }
            }
            updateCsrfToken();
            if (!silent) {
            console.log('[CSRF] Token refreshed automatically');
            }
            return true;
        }
        throw new Error('Failed to refresh CSRF token');
    } catch (error) {
        if (!silent) {
            console.warn('[CSRF] Failed to refresh token:', error);
        }
        return false;
    }
};

// Export ฟังก์ชัน refresh สำหรับใช้ภายนอก
window.refreshCsrfToken = refreshCsrfToken;

// ===== Auto Refresh Token =====
// Refresh token ทันทีเมื่อโหลดหน้าเว็บ (แบบ silent)
refreshCsrfToken(true);

// Refresh CSRF token อัตโนมัติทุก 15 นาที (เพื่อรักษา session ให้ active)
const refreshInterval = setInterval(() => {
    refreshCsrfToken(false);
}, 15 * 60 * 1000); // 15 นาที
    
    // เก็บ interval ID ไว้ใน window เพื่อสามารถ clear ได้ถ้าต้องการ
    window.csrfRefreshInterval = refreshInterval;

// ===== Visibility Change Handler =====
// Refresh token เมื่อกลับมาใช้งานหน้าเว็บ (เช่น กลับจาก tab อื่น หรือเปิดจาก sleep)
let lastActivityTime = Date.now();
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        const timeSinceLastActivity = Date.now() - lastActivityTime;
        // ถ้าไม่ได้ใช้งานมากกว่า 5 นาที ให้ refresh token
        if (timeSinceLastActivity > 5 * 60 * 1000) {
            console.log('[CSRF] Page became visible after inactivity, refreshing token...');
            refreshCsrfToken(false);
        }
        lastActivityTime = Date.now();
    }
});

// อัพเดท lastActivityTime เมื่อมีการใช้งาน
['click', 'keypress', 'scroll', 'mousemove'].forEach(event => {
    document.addEventListener(event, () => {
        lastActivityTime = Date.now();
    }, { passive: true });
});

// ===== Axios Interceptor =====
// Axios interceptor: จัดการ CSRF token mismatch (419)
let isRefreshing419 = false;
window.axios.interceptors.response.use(
    response => response,
    async error => {
        if (error.response && error.response.status === 419 && !isRefreshing419) {
            isRefreshing419 = true;
            
            // ลอง refresh token ก่อน
            const refreshed = await refreshCsrfToken(true);
            
            if (refreshed) {
                // ถ้า refresh สำเร็จ ให้ลอง retry request เดิม
                console.log('[CSRF] Token refreshed, retrying request...');
                isRefreshing419 = false;
                
                // อัพเดท token ใน original request
                const originalRequest = error.config;
                originalRequest.headers['X-CSRF-TOKEN'] = getCsrfToken();
                originalRequest.headers['X-XSRF-TOKEN'] = getCsrfToken();
                
                return axios(originalRequest);
            }
            
            isRefreshing419 = false;
            
            // ถ้า refresh ไม่สำเร็จ แสดง confirm
            const isLoginPage = window.location.pathname === '/' || 
                               window.location.pathname.includes('login') ||
                               document.getElementById('loginModal') ||
                               document.getElementById('loginForm');
            
            const isLoggingOut = document.querySelector('form[action="/logout"]') !== null ||
                                sessionStorage.getItem('isLoggingOut') === 'true';
            
            if (isLoginPage || isLoggingOut) {
                console.warn('[CSRF] Session expired, refreshing...');
                sessionStorage.removeItem('isLoggingOut');
                window.location.reload();
            } else {
                if (confirm('Session หมดอายุ กรุณา refresh หน้าเว็บเพื่อดึง token ใหม่')) {
                    window.location.reload();
                }
            }
        }
        return Promise.reject(error);
    }
);
