import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Proxy /api và /uploads sang backend (port 9999)
// -> frontend và backend coi như cùng origin: cookie JWT + CSRF hoạt động đơn giản, không lỗi CORS
export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        proxy: {
            '/api': { target: 'http://localhost:9999', changeOrigin: true },
            '/uploads': { target: 'http://localhost:9999', changeOrigin: true },
        },
    },
});
