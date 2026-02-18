<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     * ใช้ timestamp เพื่อบังคับให้ mobile browser โหลดใหม่ทุกครั้ง
     */
    public function version(Request $request): string|null
    {
        // ใช้ Hash จากไฟล์ manifest.json เพื่อระบุเวอร์ชัน (เปลี่ยนเฉพาะตอน Build)
        $manifestPath = public_path('build/manifest.json');
        
        if (file_exists($manifestPath)) {
            return md5_file($manifestPath);
        }
        
        return parent::version($request);
    }

    /**
     * Handle Inertia requests.
     */
    public function handle(Request $request, \Closure $next)
    {
        $response = parent::handle($request, $next);
        
        // Prevent mobile browser cache
        $response->headers->set('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
        $response->headers->set('Pragma', 'no-cache');
        $response->headers->set('Expires', '0');
        
        return $response;
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user(),
            ],
            'flash' => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
            ],
            'errors' => $request->session()->get('errors') ? (object) $request->session()->get('errors')->toArray() : (object) [],
            'print_api_prefix' => config('api.print_path_prefix'),
        ];
    }
}
