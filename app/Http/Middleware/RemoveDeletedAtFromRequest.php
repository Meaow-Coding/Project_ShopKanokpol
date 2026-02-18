<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RemoveDeletedAtFromRequest
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // ลบ deleted_at จาก request เพื่อป้องกัน parsing error
        // ลบจากทุกที่ที่อาจมี deleted_at
        $request->query->remove('deleted_at');
        $request->request->remove('deleted_at');
        
        // ลบจาก all() เพื่อความแน่ใจ
        $all = $request->all();
        if (isset($all['deleted_at'])) {
            unset($all['deleted_at']);
            $request->merge($all);
        }
        
        // ลบจาก query string ใน URL
        $query = $request->server->get('QUERY_STRING');
        if ($query && strpos($query, 'deleted_at') !== false) {
            parse_str($query, $params);
            unset($params['deleted_at']);
            $request->server->set('QUERY_STRING', http_build_query($params));
        }
        
        return $next($request);
    }
}
