<?php
// mobile-debug.php - Tool for debugging mobile white screens (Fixed JS detection & PHP 8 comp.)
$manifestPath = __DIR__ . '/build/manifest.json';
$jsFile = '';
$cssFile = '';

// Helper for PHP 8.0 compatibility (Only define if not exists)
if (!function_exists('str_ends_with')) {
    function str_ends_with($haystack, $needle) {
        return substr($haystack, -strlen($needle)) === $needle;
    }
}

if (!function_exists('str_contains')) {
    function str_contains($haystack, $needle) {
        return $needle !== '' && mb_strpos($haystack, $needle) !== false;
    }
}

if (file_exists($manifestPath)) {
    $manifest = json_decode(file_get_contents($manifestPath), true);
    
    // Strategy 1: Find entry point that is definitely a JS file
    foreach ($manifest as $key => $entry) {
        if (isset($entry['isEntry']) && $entry['isEntry'] === true) {
            if (str_ends_with($entry['file'], '.js')) {
                $jsFile = '/build/' . $entry['file'];
                if (isset($entry['css'])) {
                    $cssFile = '/build/' . $entry['css'][0];
                }
                break; 
            }
        }
    }
    
    // Strategy 2: If Strategy 1 failed, try finding any JS file derived from app.jsx/app.js
    if (!$jsFile) {
        foreach ($manifest as $key => $entry) {
            if (str_contains($key, 'app.jsx') || str_contains($key, 'app.js')) {
                if (str_ends_with($entry['file'], '.js')) {
                    $jsFile = '/build/' . $entry['file'];
                    break;
                }
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="th">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mobile Debugger V3 (Real Page)</title>
    <style>
        body { margin: 0; padding: 20px; font-family: monospace; background: #f8fafc; }
        #error-log { 
            background: #fee2e2; 
            border: 2px solid #ef4444; 
            color: #b91c1c; 
            padding: 15px; 
            border-radius: 8px; 
            margin-bottom: 20px;
            display: none;
            white-space: pre-wrap;
            word-break: break-word;
            box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
            z-index: 9999;
            position: relative;
        }
        #status {
            background: #dcfce7;
            color: #166534;
            padding: 15px;
            border-radius: 8px;
            margin-bottom: 20px;
            border: 1px solid #86efac;
        }
        .loading {
            padding: 40px;
            text-align: center;
            color: #64748b;
            background: white;
            border-radius: 8px;
            border: 1px dashed #cbd5e1;
        }
    </style>
    
    <!-- Trap Errors -->
    <script>
        window.onerror = function(msg, url, line, col, error) {
            var log = document.getElementById('error-log');
            log.style.display = 'block';
            log.innerHTML += "🔴 <b>JS Error:</b> " + msg + "\n" + 
                             "📍 " + (url ? url.split('/').pop() : 'unknown') + ":" + line + ":" + col + "\n" +
                             "--------------------------------\n";
            // return false; // Let error propagate so React ErrorBoundary might catch it too
        };

        window.addEventListener('unhandledrejection', function(event) {
            var log = document.getElementById('error-log');
            log.style.display = 'block';
            log.innerHTML += "🟠 <b>Promise Error:</b> " + (event.reason ? (event.reason.message || event.reason) : 'Unknown') + "\n" +
                             "--------------------------------\n";
        });
    </script>
</head>
<body>
    <div id="status">
        ✅ Mobile Debugger V3<br>
        Target: <b>ProductSelect</b> (หน้าแรก)<br>
    </div>

    <div id="error-log"></div>

    <!-- Inertia App Root - Pointing to REAL Component -->
    <div id="app" data-page='{"component":"ProductSelect","props":{"errors":{},"flash":{}},"url":"/","version":"debug"}'>
        <div class="loading">
            ⏳ กำลังโหลดหน้า ProductSelect...<br>
            (ดู Error ด้านบนถ้ามี)
        </div>
    </div>

    <?php if ($cssFile): ?>
        <link rel="stylesheet" href="<?php echo $cssFile; ?>">
    <?php endif; ?>

    <?php if ($jsFile): ?>
        <script type="module" src="<?php echo $jsFile; ?>"></script>
    <?php endif; ?>
</body>
</html>