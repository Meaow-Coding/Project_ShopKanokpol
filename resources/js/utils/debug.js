// Debug helper for mobile issues
export const initDebug = () => {
    if (typeof window === 'undefined') return;

    // Log environment info
    console.log('=== Debug Info ===');
    console.log('User Agent:', navigator.userAgent);
    console.log('Viewport:', window.innerWidth, 'x', window.innerHeight);
    console.log('URL:', window.location.href);
    console.log('Protocol:', window.location.protocol);
    console.log('Host:', window.location.host);

    // Check if Inertia is loaded (note: Inertia.js doesn't expose window.Inertia by default)
    // Instead, check if the app has been initialized by looking for the Inertia element
    const inertiaEl = document.querySelector('[data-page]');
    if (inertiaEl) {
        console.log('✅ Inertia element found (app may be loading)');
        // Check if Inertia router is available (after app loads)
        setTimeout(() => {
            if (window.__INERTIA__) {
                console.log('✅ Inertia.js is loaded and initialized');
            } else {
                console.log('⚠️ Inertia.js may still be loading (this is normal during initial load)');
            }
        }, 1000);
    } else {
        console.error('❌ Inertia element NOT found');
    }

    // Check if React is loaded
    if (window.React) {
        console.log('✅ React is loaded');
    } else {
        console.log('⚠️ React is not in window object (may be normal)');
    }

    // Check for Vite
    if (import.meta.env.DEV) {
        console.log('✅ Running in development mode');
        console.log('Vite Dev Server:', import.meta.env.VITE_DEV_SERVER_URL || 'Not configured');
    }

    // Monitor errors
    window.addEventListener('error', (event) => {
        console.error('❌ JavaScript Error:', {
            message: event.message,
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
            error: event.error
        });
    });

    window.addEventListener('unhandledrejection', (event) => {
        console.error('❌ Unhandled Promise Rejection:', event.reason);
    });

    // Check DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            console.log('✅ DOM Content Loaded');
            checkInertiaElement();
        });
    } else {
        console.log('✅ DOM Already Loaded');
        checkInertiaElement();
    }

    function checkInertiaElement() {
        const inertiaEl = document.querySelector('[data-page]');
        if (inertiaEl) {
            console.log('✅ Inertia element found');
            try {
                const pageData = JSON.parse(inertiaEl.getAttribute('data-page') || '{}');
                console.log('Page Component:', pageData.component || 'Not found');
            } catch (e) {
                console.error('❌ Failed to parse page data:', e);
            }
        } else {
            console.error('❌ Inertia element NOT found');
        }
    }
};
