<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use App\Models\User;
use Inertia\Inertia;

class LoginController extends Controller
{
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
        ]);

        $user = User::where('username', $credentials['username'])->first();

        if (!$user) {
            return back()->withErrors(['username' => 'ไม่พบชื่อผู้ใช้งานนี้ในระบบ']);
        }

        if (!Hash::check($credentials['password'], $user->password)) {
            return back()->withErrors(['username' => 'รหัสผ่านไม่ถูกต้อง']);
        }

        if (!$user->is_active) {
            return back()->withErrors(['username' => 'บัญชีนี้ถูกระงับการใช้งาน']);
        }

        $remember = $request->boolean('remember', true);
        Auth::login($user, $remember);
        $request->session()->regenerate();
        $url = $request->isSecure()
            ? secure_url(route('admin.dashboard'))
            : route('admin.dashboard');
        return redirect($url);
    }

    public function logout(Request $request)
    {
        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        // ตรวจสอบว่า request มาจาก HTTPS หรือไม่
        $url = $request->isSecure() 
            ? secure_url(route('product.select'))
            : route('product.select');
        
        return redirect($url);
    }
}
