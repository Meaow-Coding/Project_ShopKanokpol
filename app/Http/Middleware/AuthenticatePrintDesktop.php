<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthenticatePrintDesktop
{
    /**
     * ตรวจสอบ HTTP Basic Auth สำหรับ Desktop UI (ดึงงานปริ้น / .txt)
     * ใช้ user/pass จาก config api.print_desktop_username / print_desktop_password
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = config('api.print_desktop_username');
        $pass = config('api.print_desktop_password');

        if ($user === '' || $pass === '') {
            return response()->json([
                'success' => false,
                'message' => 'Desktop API ไม่ได้ตั้งค่า user/pass',
            ], 503);
        }

        $authUser = $request->getUser();
        $authPass = $request->getPassword();

        if ($authUser !== $user || $authPass !== $pass) {
            return response()->json([
                'success' => false,
                'message' => 'ยืนยันตัวตนไม่สำเร็จ',
            ], 401)->header('WWW-Authenticate', 'Basic realm="Print Desktop API"');
        }

        return $next($request);
    }
}
