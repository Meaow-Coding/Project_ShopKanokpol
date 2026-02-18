<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // TrustProxies ต้องอยู่ก่อน middleware อื่นๆ เพื่อรับ X-Forwarded-Proto จาก nginx
        $middleware->trustProxies(at: '*');
        $middleware->validateCsrfTokens(except: ['login']);
        $middleware->web(append: [
            \App\Http\Middleware\RemoveDeletedAtFromRequest::class,
            \App\Http\Middleware\HandleInertiaRequests::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
