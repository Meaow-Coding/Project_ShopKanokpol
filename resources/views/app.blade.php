<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="mobile-web-app-capable" content="yes">
    
    {{-- Prevent mobile browser cache --}}
    <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
    <meta http-equiv="Pragma" content="no-cache">
    <meta http-equiv="Expires" content="0">
    
    <title inertia>{{ config('app.name', 'Laravel') }}</title>
    
    {{-- 
        Manual Asset Loader (Fix for Mobile White Screen)
        แทนที่ @vite directive เพื่อบังคับให้โหลดไฟล์จาก build/manifest.json โดยตรง
        แก้ปัญหา Laravel พยายามเรียก Port 5173 ใน Production
    --}}
    @php
        $manifestPath = public_path('build/manifest.json');
        $jsFile = null;
        $cssFile = null;
        
        if (file_exists($manifestPath)) {
            $manifest = json_decode(file_get_contents($manifestPath), true);
            // Find the entry point
            foreach ($manifest as $key => $entry) {
                if (isset($entry['isEntry']) && $entry['isEntry']) {
                    // Prefer JS entry
                    if (str_ends_with($entry['file'], '.js')) {
                        $jsFile = $entry['file'];
                        if (isset($entry['css'])) {
                            $cssFile = $entry['css'][0];
                        }
                        break;
                    }
                }
            }
            
            // Fallback search if strict entry not found
            if (!$jsFile) {
                foreach ($manifest as $key => $entry) {
                    if (str_contains($key, 'app.jsx') || str_contains($key, 'app.js')) {
                        $jsFile = $entry['file'];
                        if (isset($entry['css'])) {
                            $cssFile = $entry['css'][0];
                        }
                        break;
                    }
                }
            }
        }
    @endphp

    @if($cssFile)
        <link rel="stylesheet" href="/build/{{ $cssFile }}">
    @endif

    @if($jsFile)
        <script type="module" src="/build/{{ $jsFile }}"></script>
    @else
        <script>console.error('Manifest not found or entry point missing');</script>
    @endif

    @inertiaHead
</head>
<body class="antialiased">
    <noscript>
        <div style="padding: 20px; text-align: center; background: #f0f0f0;">
            <h1>JavaScript ถูกปิดใช้งาน</h1>
            <p>กรุณาเปิดใช้งาน JavaScript เพื่อใช้งานเว็บไซต์นี้</p>
        </div>
    </noscript>
    
    @inertia
    
    <script>
        // Check if Inertia loaded
        window.addEventListener('load', function() {
            setTimeout(function() {
                var appContent = document.querySelector('[data-page]');
                if (!appContent) {
                    console.error('Inertia app failed to mount');
                    document.body.innerHTML += '<div style="position:fixed; top:0; left:0; width:100%; padding:20px; background:red; color:white; text-align:center;">Error: Application failed to load. Please refresh.</div>';
                }
            }, 3000);
        });
    </script>
</body>
</html>