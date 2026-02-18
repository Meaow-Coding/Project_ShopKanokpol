import './bootstrap';
import '../css/app.css';
import React from 'react';
import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import ErrorBoundary from './components/ErrorBoundary';
import { initDebug } from './utils/debug';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

// Check for required browser features
function checkBrowserSupport() {
    const requiredFeatures = {
        'Promise': typeof Promise !== 'undefined',
        'fetch': typeof fetch !== 'undefined',
        'Object.assign': typeof Object.assign !== 'undefined',
        'Array.from': typeof Array.from !== 'undefined',
    };

    const missingFeatures = Object.entries(requiredFeatures)
        .filter(([_, supported]) => !supported)
        .map(([feature]) => feature);

    if (missingFeatures.length > 0) {
        console.error('Missing browser features:', missingFeatures);
        const fallback = document.getElementById('loading-fallback');
        if (fallback) {
            fallback.innerHTML = `
                <div style="text-align: center; padding: 20px;">
                    <h2 style="color: #ef4444; margin-bottom: 10px;">เบราว์เซอร์ไม่รองรับ</h2>
                    <p style="color: #6b7280; margin-bottom: 20px;">
                        กรุณาใช้เบราว์เซอร์เวอร์ชันใหม่กว่า เช่น Chrome, Firefox, Safari, หรือ Edge
                    </p>
                    <p style="color: #6b7280; font-size: 12px;">
                        Missing features: ${missingFeatures.join(', ')}
                    </p>
                </div>
            `;
        }
        return false;
    }
    return true;
}

// Initialize debug helpers (only in development)
if (import.meta.env.DEV) {
    initDebug();
}

// Global error handler
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    const fallback = document.getElementById('loading-fallback');
    if (fallback && !fallback.querySelector('h2')) {
        fallback.innerHTML = `
            <div style="text-align: center; padding: 20px;">
                <h2 style="color: #ef4444; margin-bottom: 10px;">เกิดข้อผิดพลาด</h2>
                <p style="color: #6b7280; margin-bottom: 20px;">${event.message || 'เกิดข้อผิดพลาดในการโหลดหน้าเว็บ'}</p>
                <button onclick="window.location.reload()" style="background: #3b82f6; color: white; padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer;">ลองอีกครั้ง</button>
            </div>
        `;
    }
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
});

// Check browser support before initializing
if (!checkBrowserSupport()) {
    console.error('Browser does not support required features');
} else {
    console.log('✅ Browser support check passed');
    console.log('✅ Starting Inertia app initialization...');
    
    try {
        console.log('✅ Calling createInertiaApp...');
        createInertiaApp({
            title: (title) => `${title} - ${appName}`,
            resolve: (name) => resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx')),
            setup({ el, App, props }) {
                console.log('✅ Inertia setup() called');
                console.log('Element:', el);
                console.log('App component:', App);
                console.log('Props:', props);
                
                // Hide loading fallback
                const fallback = document.getElementById('loading-fallback');
                if (fallback) {
                    fallback.style.display = 'none';
                    console.log('✅ Loading fallback hidden');
                }
                
                if (!el) {
                    console.error('❌ Inertia app element not found');
                    return;
                }

                try {
                    console.log('✅ Creating React root...');
                    const root = createRoot(el);
                    console.log('✅ Rendering React app...');
                    root.render(
                        <ErrorBoundary>
                            <App {...props} />
                        </ErrorBoundary>
                    );
                    console.log('✅ React app rendered successfully');
                } catch (error) {
                    console.error('❌ Error rendering React app:', error);
                    if (fallback) {
                        fallback.style.display = 'block';
                        fallback.innerHTML = `
                            <div style="text-align: center; padding: 20px;">
                                <h2 style="color: #ef4444; margin-bottom: 10px;">เกิดข้อผิดพลาดในการแสดงผล</h2>
                                <p style="color: #6b7280; margin-bottom: 20px;">${error.message || 'เกิดข้อผิดพลาด'}</p>
                                <button onclick="window.location.reload()" style="background: #3b82f6; color: white; padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer;">ลองอีกครั้ง</button>
                            </div>
                        `;
                    }
                }
            },
            progress: {
                color: '#4B5563',
            },
        });
        console.log('✅ createInertiaApp() called successfully');
    } catch (error) {
        console.error('❌ Error initializing Inertia app:', error);
        console.error('Error stack:', error.stack);
        const fallback = document.getElementById('loading-fallback');
        if (fallback) {
            fallback.style.display = 'block';
            fallback.innerHTML = `
                <div style="text-align: center; padding: 20px;">
                    <h2 style="color: #ef4444; margin-bottom: 10px;">เกิดข้อผิดพลาดในการเริ่มต้นแอป</h2>
                    <p style="color: #6b7280; margin-bottom: 20px;">${error.message || 'เกิดข้อผิดพลาด'}</p>
                    <pre style="background: #f3f4f6; padding: 10px; border-radius: 4px; font-size: 12px; text-align: left; overflow: auto; max-height: 200px;">${error.stack || ''}</pre>
                    <button onclick="window.location.reload()" style="background: #3b82f6; color: white; padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer; margin-top: 10px;">ลองอีกครั้ง</button>
                </div>
            `;
        }
    }
}
