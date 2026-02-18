<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', config('app.name', 'Laravel'))</title>
    
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    @livewireStyles
    @stack('styles')
    <style>
        /* Responsive สำหรับหน้าจอ 390px */
        @media (max-width: 390px) {
            /* Navigation */
            nav .max-w-7xl {
                padding-left: 0.5rem;
                padding-right: 0.5rem;
            }
            
            nav .flex.space-x-4 {
                gap: 0.25rem;
            }
            
            nav a {
                padding: 0.375rem 0.5rem;
                font-size: 0.75rem;
            }
            
            nav button {
                padding: 0.375rem 0.75rem;
                font-size: 0.75rem;
            }
            
            nav .text-sm {
                font-size: 0.7rem;
            }
            
            /* Login Modal */
            #loginModal .bg-white {
                padding: 1rem;
                margin: 0.5rem;
                max-width: calc(100% - 1rem);
            }
            
            #loginModal h2 {
                font-size: 1.25rem;
            }
            
            #loginModal input {
                padding: 0.625rem 0.75rem;
                font-size: 0.875rem;
            }
            
            #loginModal label {
                font-size: 0.875rem;
                margin-bottom: 0.375rem;
            }
            
            #loginModal button[type="submit"] {
                padding: 0.625rem;
                font-size: 0.875rem;
            }
            
            #loginModal .mb-4 {
                margin-bottom: 0.75rem;
            }
            
            #loginModal .mb-6 {
                margin-bottom: 1rem;
            }
            
            /* User info */
            nav .flex.items-center.space-x-2 {
                gap: 0.25rem;
            }
            
            nav .flex.items-center.space-x-4 {
                gap: 0.5rem;
            }
        }
    </style>
</head>
<body class="antialiased">
    <div class="min-h-screen bg-gray-100">
        <!-- Navigation Menu -->
        <nav class="bg-white shadow-sm border-b border-gray-200">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="flex justify-between items-center h-14 min-h-[3.5rem]">
                    <div class="flex space-x-2 sm:space-x-4 overflow-x-auto items-center">
                        <!-- Logo/Home Link -->
                        <a href="{{ route('product.select') }}" class="inline-flex items-center px-2 sm:px-3 py-2 text-sm sm:text-base font-bold text-blue-600 hover:text-blue-700 mr-2 sm:mr-4">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 sm:h-6 sm:w-6 mr-1 sm:mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                            <span class="hidden sm:inline">Shop</span>
                        </a>
                        <a href="{{ route('product.select') }}" class="inline-flex items-center px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium whitespace-nowrap {{ request()->routeIs('product.select') ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-700 hover:text-blue-600' }}">
                            เลือกสินค้า
                        </a>
                        <a href="{{ route('orders.index') }}" class="inline-flex items-center px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium whitespace-nowrap {{ request()->routeIs('orders.*') ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-700 hover:text-blue-600' }}">
                            รายการออเดอร์
                        </a>
                        <a href="{{ route('products.index') }}" class="inline-flex items-center px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium whitespace-nowrap {{ request()->routeIs('products.*') ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-700 hover:text-blue-600' }}">
                            จัดการสินค้า
                        </a>
                    </div>
                    
                    <!-- User Info & Logout / Login Button -->
                    @auth
                    <div class="flex items-center space-x-2 sm:space-x-4 flex-shrink-0">
                        <div class="hidden sm:flex items-center space-x-2 text-xs sm:text-sm text-gray-700">
                            <svg class="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                            </svg>
                            <span class="font-medium hidden md:inline">{{ auth()->user()->name }}</span>
                            <span class="text-gray-400 hidden lg:inline">({{ auth()->user()->role }})</span>
                        </div>
                        <form method="POST" action="{{ route('logout') }}" class="inline">
                            @csrf
                            <button type="submit" class="inline-flex items-center px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors">
                                <svg class="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
                                </svg>
                                <span class="hidden sm:inline">ออกจากระบบ</span>
                            </button>
                        </form>
                    </div>
                    @else
                    <div class="flex-shrink-0">
                        <button onclick="openLoginModal()" class="inline-flex items-center px-2 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors">
                            <svg class="w-3 h-3 sm:w-4 sm:h-4 sm:mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"></path>
                            </svg>
                            <span class="hidden sm:inline">เข้าสู่ระบบ</span>
                        </button>
                    </div>
                    @endauth
                </div>
            </div>
        </nav>

        @yield('header')

        <main>
            @yield('content')
        </main>
    </div>

    <!-- Login Modal -->
    <div id="loginModal" class="fixed inset-0 bg-black bg-opacity-50 hidden items-center justify-center z-50 p-2 sm:p-4">
        <div class="bg-white rounded-xl sm:rounded-2xl shadow-xl p-4 sm:p-8 w-full max-w-md mx-auto">
            <!-- Modal Header -->
            <div class="flex justify-between items-center mb-4 sm:mb-6">
                <h2 class="text-xl sm:text-2xl font-bold text-gray-900">เข้าสู่ระบบ</h2>
                <button onclick="closeLoginModal()" class="text-gray-400 hover:text-gray-600 p-1">
                    <svg class="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                </button>
            </div>

            <!-- Error Message -->
            <div id="loginError" class="hidden mb-3 sm:mb-4 bg-red-50 border border-red-200 text-red-800 px-3 sm:px-4 py-2 sm:py-3 rounded-lg text-sm">
                <p id="loginErrorMessage"></p>
            </div>

            <!-- Login Form -->
            <form id="loginForm" onsubmit="handleLogin(event)">
                @csrf
                <!-- Username -->
                <div class="mb-3 sm:mb-4">
                    <label for="modal_username" class="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">ชื่อผู้ใช้</label>
                    <input 
                        type="text" 
                        name="username" 
                        id="modal_username"
                        autocomplete="username"
                        class="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        placeholder="กรอกชื่อผู้ใช้"
                        required
                    >
                </div>

                <!-- Password -->
                <div class="mb-4 sm:mb-6">
                    <label for="modal_password" class="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">รหัสผ่าน</label>
                    <input 
                        type="password" 
                        name="password" 
                        id="modal_password"
                        autocomplete="current-password"
                        class="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        placeholder="กรอกรหัสผ่าน"
                        required
                        onkeydown="if(event.key === 'Enter' && !document.getElementById('loginForm').querySelector('[disabled]')) { handleLogin(event); }"
                    >
                </div>

                <!-- Submit Button -->
                <button 
                    type="submit"
                    id="loginSubmitBtn"
                    class="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 sm:py-3 text-sm sm:text-base rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <svg id="loginSubmitIcon" class="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"></path>
                    </svg>
                    <span id="loginSubmitText">เข้าสู่ระบบ</span>
                </button>
            </form>
            
            <!-- Skeleton Loading (ซ่อนไว้ก่อน) -->
            <div id="loginSkeleton" class="hidden p-4 sm:p-6">
                <div class="mb-4">
                    <div class="h-6 bg-gray-200 rounded w-32 mb-4 animate-pulse"></div>
                </div>
                <div class="space-y-4">
                    <div>
                        <div class="h-4 bg-gray-200 rounded w-20 mb-2 animate-pulse"></div>
                        <div class="h-10 bg-gray-200 rounded animate-pulse"></div>
                    </div>
                    <div>
                        <div class="h-4 bg-gray-200 rounded w-16 mb-2 animate-pulse"></div>
                        <div class="h-10 bg-gray-200 rounded animate-pulse"></div>
                    </div>
                    <div class="flex justify-end gap-2 mt-6">
                        <div class="h-10 bg-gray-200 rounded w-20 animate-pulse"></div>
                        <div class="h-10 bg-blue-200 rounded w-24 animate-pulse"></div>
                    </div>
                </div>
                <div class="mt-4 text-center">
                    <div class="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                    <p class="text-sm text-gray-600 mt-2">กำลังตรวจสอบข้อมูล...</p>
                </div>
            </div>
        </div>
    </div>

    <script>
        function openLoginModal() {
            document.getElementById('loginModal').classList.remove('hidden');
            document.getElementById('loginModal').classList.add('flex');
            document.getElementById('modal_username').focus();
        }

        function closeLoginModal() {
            document.getElementById('loginModal').classList.add('hidden');
            document.getElementById('loginModal').classList.remove('flex');
            document.getElementById('loginError').classList.add('hidden');
            document.getElementById('loginForm').reset();
            hideLoginSkeleton();
            setLoginLoading(false);
        }

        let isLoggingIn = false;
        
        function showLoginSkeleton() {
            const form = document.getElementById('loginForm');
            const skeleton = document.getElementById('loginSkeleton');
            if (form && skeleton) {
                form.classList.add('hidden');
                skeleton.classList.remove('hidden');
            }
        }
        
        function hideLoginSkeleton() {
            const form = document.getElementById('loginForm');
            const skeleton = document.getElementById('loginSkeleton');
            if (form && skeleton) {
                form.classList.remove('hidden');
                skeleton.classList.add('hidden');
            }
        }
        
        function setLoginLoading(loading) {
            isLoggingIn = loading;
            const submitBtn = document.getElementById('loginSubmitBtn');
            const submitIcon = document.getElementById('loginSubmitIcon');
            const submitText = document.getElementById('loginSubmitText');
            const usernameInput = document.getElementById('modal_username');
            const passwordInput = document.getElementById('modal_password');
            
            if (submitBtn) {
                submitBtn.disabled = loading;
            }
            if (usernameInput) {
                usernameInput.disabled = loading;
            }
            if (passwordInput) {
                passwordInput.disabled = loading;
            }
            
            if (loading && submitIcon && submitText) {
                submitIcon.innerHTML = '<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>';
                submitIcon.classList.add('animate-spin');
                submitText.textContent = 'กำลังเข้าสู่ระบบ...';
            } else if (submitIcon && submitText) {
                submitIcon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"></path>';
                submitIcon.classList.remove('animate-spin');
                submitText.textContent = 'เข้าสู่ระบบ';
            }
        }
        
        function handleLogin(event) {
            event.preventDefault();
            
            if (isLoggingIn) return;
            
            const form = event.target;
            const formData = new FormData(form);
            
            // Validation
            const username = formData.get('username')?.trim();
            const password = formData.get('password')?.trim();
            
            if (!username || !password) {
                document.getElementById('loginErrorMessage').textContent = 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน';
                document.getElementById('loginError').classList.remove('hidden');
                return;
            }
            
            // ดึง CSRF token จาก meta tag
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
            
            // ถ้าไม่มี CSRF token ให้ refresh หน้าเว็บเพื่อดึง token ใหม่
            if (!csrfToken) {
                alert('กรุณา refresh หน้าเว็บเพื่อดึง session ใหม่');
                window.location.reload();
                return;
            }
            
            // แสดง skeleton loading ก่อนส่ง request
            setLoginLoading(true);
            showLoginSkeleton();
            
            // Delay เล็กน้อยเพื่อให้เห็น skeleton (300ms)
            setTimeout(() => {
                fetch('{{ route("login.post") }}', {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken
                    },
                    credentials: 'same-origin'
                })
                .then(response => {
                    // ตรวจสอบ status code ก่อน parse JSON
                    if (response.status === 419) {
                        // CSRF token mismatch - refresh หน้าเว็บ
                        alert('Session หมดอายุ กรุณา refresh หน้าเว็บ');
                        window.location.reload();
                        return;
                    }
                    return response.json();
                })
                .then(data => {
                    if (!data) return; // ถ้า response เป็น 419 จะไม่มี data
                    
                    if (data.success || data.redirect) {
                        window.location.href = data.redirect || '{{ route("admin.dashboard") }}';
                    } else {
                        hideLoginSkeleton();
                        setLoginLoading(false);
                        document.getElementById('loginErrorMessage').textContent = data.message || data.errors?.username?.[0] || 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
                        document.getElementById('loginError').classList.remove('hidden');
                    }
                })
                .catch(error => {
                    console.error('Error:', error);
                    hideLoginSkeleton();
                    setLoginLoading(false);
                    document.getElementById('loginErrorMessage').textContent = 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง';
                    document.getElementById('loginError').classList.remove('hidden');
                });
            }, 300); // 300ms delay เพื่อให้เห็น skeleton
        }

        // Close modal when clicking outside
        document.getElementById('loginModal')?.addEventListener('click', function(e) {
            if (e.target === this) {
                closeLoginModal();
            }
        });

        // Close modal with Escape key
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                closeLoginModal();
            }
        });

        // เปิด modal อัตโนมัติถ้า URL มี ?login=required
        if (window.location.search.includes('login=required')) {
            openLoginModal();
        }

        // Document Scan Modal Functions
        function openDocumentScanModal() {
            document.getElementById('documentScanModal').classList.remove('hidden');
            document.getElementById('documentScanModal').classList.add('flex');
        }

        function closeDocumentScanModal() {
            document.getElementById('documentScanModal').classList.add('hidden');
            document.getElementById('documentScanModal').classList.remove('flex');
            const form = document.getElementById('documentScanForm');
            form.reset();
            form.style.display = 'block'; // แสดง form กลับมา
            document.getElementById('documentScanError').classList.add('hidden');
            document.getElementById('documentScanResult').innerHTML = '';
        }

        function handleDocumentScan(event) {
            event.preventDefault();
            
            const form = event.target;
            const formData = new FormData(form);
            const submitBtn = form.querySelector('button[type="submit"]');
            const errorDiv = document.getElementById('documentScanError');
            const resultDiv = document.getElementById('documentScanResult');
            
            // Reset
            errorDiv.classList.add('hidden');
            resultDiv.innerHTML = '';
            submitBtn.disabled = true;
            submitBtn.textContent = 'กำลังแสกน...';
            
            fetch('{{ route("document-scan.scan") }}', {
                method: 'POST',
                body: formData,
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success && data.html) {
                    resultDiv.innerHTML = data.html;
                    form.style.display = 'none'; // ซ่อน form เมื่อแสดงผลลัพธ์
                } else {
                    throw new Error(data.message || 'เกิดข้อผิดพลาดในการแสกนเอกสาร');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                errorDiv.textContent = error.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง';
                errorDiv.classList.remove('hidden');
            })
            .finally(() => {
                submitBtn.disabled = false;
                submitBtn.textContent = 'แสกนเอกสาร';
            });
        }

        // Close document scan modal when clicking outside
        document.getElementById('documentScanModal')?.addEventListener('click', function(e) {
            if (e.target === this) {
                closeDocumentScanModal();
            }
        });

        // Close document scan modal with Escape key
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                const modal = document.getElementById('documentScanModal');
                if (modal && !modal.classList.contains('hidden')) {
                    closeDocumentScanModal();
                }
            }
        });
    </script>

    <!-- Document Scan Modal -->
    <div id="documentScanModal" class="fixed inset-0 z-50 overflow-y-auto hidden items-center justify-center" style="z-index: 10000;">
        <div class="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div class="fixed inset-0 bg-gray-500 bg-opacity-75" onclick="closeDocumentScanModal()"></div>
            <div class="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl w-full relative">
                <div class="p-6">
                    <div class="flex justify-between items-center mb-4">
                        <h3 class="text-2xl font-bold text-gray-900">แสกนเอกสารด้วย AI</h3>
                        <button onclick="closeDocumentScanModal()" class="text-gray-400 hover:text-gray-600">
                            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    <div id="documentScanResult"></div>

                    <form id="documentScanForm" onsubmit="handleDocumentScan(event)" class="space-y-6">
                        <div>
                            <label for="scan-image" class="block text-sm font-medium text-gray-700 mb-2">
                                อัพโหลดรูปภาพเอกสาร
                            </label>
                            <input
                                type="file"
                                id="scan-image"
                                name="image"
                                accept="image/*"
                                required
                                class="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                            >
                            <p class="mt-2 text-sm text-gray-500">รองรับไฟล์: JPEG, PNG, JPG, GIF (สูงสุด 10MB)</p>
                        </div>

                        <div id="documentScanError" class="hidden bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg"></div>

                        <div class="flex justify-end gap-2">
                            <button
                                type="button"
                                onclick="closeDocumentScanModal()"
                                class="bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold px-6 py-3 rounded-lg transition-colors"
                            >
                                ยกเลิก
                            </button>
                            <button
                                type="submit"
                                class="bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors shadow-md hover:shadow-lg"
                            >
                                แสกนเอกสาร
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </div>

    @livewireScripts
</body>
</html>

