import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
    
    plugins: [react({
        jsxRuntime: 'automatic',
    }), laravel({
        input: ['resources/css/app.css', 'resources/js/app.jsx'],
        refresh: true,
    }), tailwindcss(), cloudflare()],
    build: {
        target: ['es2015', 'edge88', 'firefox78', 'chrome87', 'safari14'],
        minify: 'esbuild', // Use esbuild instead of terser (faster, no extra dependency)
        rollupOptions: {
            output: {
                manualChunks: (id) => {
                    // Manual chunking strategy to avoid circular dependencies
                    // Strategy: Put all vendor libraries in a single chunk
                    // This completely eliminates circular dependencies
                    // Trade-off: Slightly larger vendor chunk, but better than circular deps
                    
                    if (id.includes('node_modules')) {
                        // All vendor libraries go into one chunk
                        // This includes: React, React-DOM, Inertia, lodash, axios, etc.
                        // No circular dependencies because everything is in one chunk
                        return 'vendor';
                    }
                },
                // Use consistent chunk naming
                chunkFileNames: 'assets/chunk-[name]-[hash].js',
                entryFileNames: 'assets/[name]-[hash].js',
                assetFileNames: 'assets/[name]-[hash].[ext]',
            },
        },
        // Clear output directory before build
        emptyOutDir: true,
        // Prevent duplicate chunks
        chunkSizeWarningLimit: 1000,
    },
    server: {
      host: "0.0.0.0",
      port: 5173,
      strictPort: false,
      // Detect origin based on request
      origin: process.env.VITE_DEV_SERVER_ORIGIN || "http://localhost:5173",
      cors: {
        origin: [
          "http://192.168.1.222:8000", 
          "http://127.0.0.1:8000", 
          "http://localhost:8000",
          "http://192.168.1.222:80",
          "http://127.0.0.1:80",
          "http://localhost:80",
          "http://192.168.1.222:5173",
          "http://127.0.0.1:5173",
          "http://localhost:5173",
          "http://192.168.1.222",
          "http://localhost",
          "http://127.0.0.1"
        ],
        credentials: true,
      },
      hmr: {
        // Use client hostname for HMR
        host: process.env.VITE_HMR_HOST || "192.168.1.222",
        protocol: 'ws',
        clientPort: 5173,
      },
    },
});