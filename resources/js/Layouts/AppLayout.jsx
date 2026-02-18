import React, { useState, useEffect } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';

export default function AppLayout({ children, title, disableModernStyle = false }) {
    const page = usePage();
    const { auth } = page.props;
    // ใช้ window.location.pathname แทน url จาก props เพื่อให้ได้ pathname ที่ถูกต้อง
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : (page.url || '/');
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [loginForm, setLoginForm] = useState({ username: '', password: '' });
    const [loginError, setLoginError] = useState(null);
    const [isLoggingIn, setIsLoggingIn] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    // Debug logging
    useEffect(() => {
        console.log('AppLayout Mounted');
        console.log('Auth Props:', auth);
        console.log('Current Path:', currentPath);
        console.log('Page URL:', page.url);
    }, [auth, currentPath, page.url]);

    // Auto-focus username field when modal opens
    useEffect(() => {
        if (showLoginModal && !isLoggingIn) {
            // Delay เล็กน้อยเพื่อให้ modal render เสร็จก่อน
            setTimeout(() => {
                const usernameInput = document.getElementById('login-username');
                if (usernameInput) {
                    usernameInput.focus();
                }
            }, 100);
        }
    }, [showLoginModal, isLoggingIn]);

    const handleLoginSubmit = (e) => {
        e.preventDefault();
        setLoginError(null);
        
        // Validation
        if (!loginForm.username.trim() || !loginForm.password.trim()) {
            setLoginError('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน');
            return;
        }
        
        // แสดง skeleton loading ก่อนส่ง request (ให้เห็นชัดเจน)
        setIsLoggingIn(true);
        
        // Delay เล็กน้อยเพื่อให้เห็น skeleton
        setTimeout(() => {
            router.post('/login', loginForm, {
                onStart: () => {
                    setIsLoggingIn(true);
                },
                onSuccess: () => {
                    setShowLoginModal(false);
                    setLoginForm({ username: '', password: '' });
                    setIsLoggingIn(false);
                },
                onError: (errors) => {
                    setLoginError(errors.username || 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ');
                    setIsLoggingIn(false);
                },
                onFinish: () => {
                    setIsLoggingIn(false);
                }
            });
        }, 300); // 300ms delay เพื่อให้เห็น skeleton
    };

    const handleLogout = () => {
        setIsLoggingOut(true);
        
        // ตั้ง flag เพื่อบอก axios interceptor ว่าเรากำลัง logout
        sessionStorage.setItem('isLoggingOut', 'true');
        
        // ใช้ GET request แทน POST เพื่อหลีกเลี่ยงปัญหา CSRF token หมดอายุ
        // GET route จะตรวจสอบ auth ก่อน logout อยู่แล้ว
        window.location.href = '/logout';
    };

    return (
        <>
            <Head title={title} />
            <div className={`${disableModernStyle ? 'bg-gray-100 min-h-screen' : 'bg-modern-gradient'} text-gray-800 font-sans`}>
                {/* Navigation Menu */}
                <nav className={disableModernStyle ? 'bg-white border-b border-gray-100 sticky top-0 z-50' : 'glass-nav'}>
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex justify-between items-center h-14 sm:h-16">
                            <div className="flex space-x-2 sm:space-x-6 overflow-x-auto items-center flex-grow no-scrollbar pb-1 sm:pb-0">
                                {/* Logo/Home Link */}
                                <Link
                                    href="/"
                                    className="inline-flex items-center px-2 sm:px-3 py-2 text-base sm:text-lg font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 mr-2 sm:mr-4 transition-all hover:scale-105 whitespace-nowrap"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 sm:h-7 sm:w-7 mr-1 sm:mr-2 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                                    </svg>
                                    <span className="hidden sm:inline">ShopKanokpol</span>
                                </Link>
                                <Link
                                    href="/"
                                    className={`inline-flex items-center px-3 sm:px-4 py-1.5 sm:py-2 text-sm sm:text-base font-medium rounded-full transition-all duration-200 whitespace-nowrap ${
                                        currentPath === '/' || currentPath === ''
                                            ? 'bg-blue-100/50 text-blue-700 shadow-sm'
                                            : 'text-gray-600 hover:text-blue-600 hover:bg-white/50'
                                    }`}
                                >
                                    เลือกสินค้า
                                </Link>
                                <Link
                                    href="/orders"
                                    className={`inline-flex items-center px-3 sm:px-4 py-1.5 sm:py-2 text-sm sm:text-base font-medium rounded-full transition-all duration-200 whitespace-nowrap ${
                                        currentPath?.startsWith('/orders')
                                            ? 'bg-blue-100/50 text-blue-700 shadow-sm'
                                            : 'text-gray-600 hover:text-blue-600 hover:bg-white/50'
                                    }`}
                                >
                                    ออเดอร์
                                </Link>
                                {auth?.user && (
                                    <>
                                        <Link
                                            href="/products"
                                            className={`inline-flex items-center px-3 sm:px-4 py-1.5 sm:py-2 text-sm sm:text-base font-medium rounded-full transition-all duration-200 whitespace-nowrap ${
                                                currentPath?.startsWith('/products') && !currentPath?.startsWith('/products-search')
                                                    ? 'bg-indigo-100/50 text-indigo-700 shadow-sm'
                                                    : 'text-gray-600 hover:text-indigo-600 hover:bg-white/50'
                                            }`}
                                        >
                                            สินค้า
                                        </Link>
                                        {auth?.user?.role === 'admin' && (
                                            <>
                                                <Link
                                                    href="/admin/dashboard"
                                                    className={`inline-flex items-center px-3 sm:px-4 py-1.5 sm:py-2 text-sm sm:text-base font-medium rounded-full transition-all duration-200 whitespace-nowrap ${
                                                        currentPath === '/admin/dashboard'
                                                            ? 'bg-purple-100/50 text-purple-700 shadow-sm'
                                                            : 'text-gray-600 hover:text-purple-600 hover:bg-white/50'
                                                    }`}
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1 sm:mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                                                    </svg>
                                                    <span className="hidden sm:inline">Dashboard</span>
                                                </Link>
                                                <Link
                                                    href="/admin/customers"
                                                    className={`inline-flex items-center px-3 sm:px-4 py-1.5 sm:py-2 text-sm sm:text-base font-medium rounded-full transition-all duration-200 whitespace-nowrap ${
                                                        currentPath?.startsWith('/admin/customers')
                                                            ? 'bg-purple-100/50 text-purple-700 shadow-sm'
                                                            : 'text-gray-600 hover:text-purple-600 hover:bg-white/50'
                                                    }`}
                                                >
                                                    ลูกค้า
                                                </Link>
                                            </>
                                        )}
                                    </>
                                )}
                            </div>

                            {/* Login/Logout Button */}
                            <div className="flex-shrink-0 ml-2 sm:ml-4">
                                {auth?.user ? (
                                    <button 
                                        onClick={handleLogout} 
                                        disabled={isLoggingOut}
                                        className="text-gray-600 hover:text-red-600 font-medium px-2 sm:px-4 py-2 rounded-full hover:bg-red-50 transition-all flex items-center gap-1 sm:gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
                                    >
                                        {isLoggingOut ? (
                                            <>
                                                <svg className="animate-spin h-4 w-4 sm:h-5 sm:w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                <span className="hidden sm:inline">ออก</span>
                                            </>
                                        ) : (
                                            <>
                                                <span className="text-xs sm:text-sm font-semibold hidden md:inline-block text-gray-500 mr-2 max-w-[80px] truncate">
                                                    {auth.user.name}
                                                </span>
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                                    <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" />
                                                </svg>
                                                <span className="hidden sm:inline">Logout</span>
                                            </>
                                        )}
                                    </button>
                                ) : (
                                    <button 
                                        onClick={() => setShowLoginModal(true)} 
                                        className="bg-white/80 hover:bg-white text-gray-700 hover:text-blue-600 font-bold px-3 sm:px-5 py-1.5 sm:py-2 rounded-full shadow-sm hover:shadow-md border border-gray-100 transition-all flex items-center gap-1 sm:gap-2 text-sm sm:text-base"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                                        </svg>
                                        <span className="hidden sm:inline">Login</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </nav>

                <main className="pt-6 pb-12">
                    {isLoggingOut ? (
                        <div className="min-h-[80vh] flex items-center justify-center">
                            <div className="text-center glass-panel p-8 rounded-2xl animate-pulse">
                                <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-blue-600 mb-4"></div>
                                <p className="text-lg text-gray-600 font-medium">กำลังออกจากระบบ...</p>
                            </div>
                        </div>
                    ) : (
                        <div className="animate-fade-in-up">
                            {children}
                        </div>
                    )}
                </main>

                {/* Login Modal */}
                {showLoginModal && (
                    <div className="fixed inset-0 z-[100] overflow-y-auto">
                        <div className="flex items-start justify-center min-h-screen pt-4 sm:pt-16 px-4 pb-20 text-center sm:block sm:p-0">
                            <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-md transition-opacity" onClick={() => !isLoggingIn && setShowLoginModal(false)}></div>
                            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                            <div className="inline-block align-top mt-4 sm:mt-0 sm:align-middle glass-panel rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:max-w-lg w-full relative border border-white/40">
                                {isLoggingIn ? (
                                    // Skeleton Loading
                                    <div className="p-8">
                                        <div className="mb-6">
                                            <div className="h-8 bg-gray-200/50 rounded w-40 mb-4 animate-pulse"></div>
                                        </div>
                                        <div className="space-y-6">
                                            <div>
                                                <div className="h-5 bg-gray-200/50 rounded w-24 mb-2 animate-pulse"></div>
                                                <div className="h-12 bg-gray-200/50 rounded-xl animate-pulse"></div>
                                            </div>
                                            <div>
                                                <div className="h-5 bg-gray-200/50 rounded w-20 mb-2 animate-pulse"></div>
                                                <div className="h-12 bg-gray-200/50 rounded-xl animate-pulse"></div>
                                            </div>
                                            <div className="flex justify-end gap-3 mt-8">
                                                <div className="h-12 bg-gray-200/50 rounded-xl w-24 animate-pulse"></div>
                                                <div className="h-12 bg-blue-200/50 rounded-xl w-32 animate-pulse"></div>
                                            </div>
                                        </div>
                                        <div className="mt-8 text-center flex flex-col items-center">
                                            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-gray-200 border-t-blue-600"></div>
                                            <p className="text-base text-gray-600 mt-3 font-medium">กำลังตรวจสอบข้อมูล...</p>
                                        </div>
                                    </div>
                                ) : (
                                    <form onSubmit={handleLoginSubmit} className="p-8">
                                        <div className="flex justify-between items-center mb-6">
                                            <h3 className="text-2xl font-bold text-gray-800">เข้าสู่ระบบ Admin</h3>
                                            <button 
                                                type="button"
                                                onClick={() => setShowLoginModal(false)}
                                                className="text-gray-400 hover:text-gray-600 transition-colors"
                                            >
                                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                                            </button>
                                        </div>
                                        
                                        {loginError && (
                                            <div className="bg-red-50/80 backdrop-blur-sm border border-red-200 text-red-800 px-4 py-3 rounded-xl text-base mb-6 flex items-center animate-shake">
                                                <svg className="w-5 h-5 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                                {loginError}
                                            </div>
                                        )}
                                        
                                        <div className="mb-6">
                                            <label htmlFor="login-username" className="block text-base font-semibold text-gray-700 mb-2">
                                                Username
                                            </label>
                                            <input
                                                id="login-username"
                                                type="text"
                                                autoComplete="username"
                                                className="glass-input block w-full rounded-xl px-4 py-3 text-base"
                                                value={loginForm.username}
                                                onChange={e => setLoginForm({...loginForm, username: e.target.value})}
                                                disabled={isLoggingIn}
                                                autoFocus
                                                placeholder="กรอกชื่อผู้ใช้ของคุณ"
                                            />
                                        </div>
                                        <div className="mb-8">
                                            <label htmlFor="login-password" className="block text-base font-semibold text-gray-700 mb-2">
                                                Password
                                            </label>
                                            <input
                                                id="login-password"
                                                type="password"
                                                autoComplete="current-password"
                                                className="glass-input block w-full rounded-xl px-4 py-3 text-base"
                                                value={loginForm.password}
                                                onChange={e => setLoginForm({...loginForm, password: e.target.value})}
                                                disabled={isLoggingIn}
                                                placeholder="••••••••"
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' && !isLoggingIn) {
                                                        handleLoginSubmit(e);
                                                    }
                                                }}
                                            />
                                        </div>
                                        <div className="flex justify-end gap-3">
                                            <button 
                                                type="button" 
                                                onClick={() => setShowLoginModal(false)} 
                                                disabled={isLoggingIn}
                                                className="px-6 py-3 rounded-xl text-gray-700 font-medium hover:bg-gray-100/80 transition-all disabled:opacity-50"
                                            >
                                                ยกเลิก
                                            </button>
                                            <button 
                                                type="submit" 
                                                disabled={isLoggingIn || !loginForm.username.trim() || !loginForm.password.trim()}
                                                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-8 py-3 rounded-xl font-bold shadow-lg hover:shadow-indigo-500/30 transition-all transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                            >
                                                {isLoggingIn ? (
                                                    <>
                                                        <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                        กำลังเข้า...
                                                    </>
                                                ) : (
                                                    'เข้าสู่ระบบ'
                                                )}
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
