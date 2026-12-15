/**
 * PHẦN CHUNG - axios instance dùng cho mọi API
 *
 *  - baseURL '/api': Vite proxy chuyển sang backend (xem vite.config.js)
 *  - withCredentials: gửi kèm cookie JWT (httpOnly) - frontend KHÔNG tự lưu token -> an toàn hơn localStorage
 *  - NFR04 (TV1): tự gắn header X-CSRF-Token (đọc từ cookie csrf_token) cho POST/PUT/PATCH/DELETE
 *  - Chuẩn hoá lỗi: mọi lỗi trả về Error có .message (tiếng Việt từ backend) + .status (4xx / 5xx)
 */
import axios from 'axios';

const client = axios.create({ baseURL: '/api', withCredentials: true, timeout: 15000 });

const getCookie = (name) => {
    const match = document.cookie.split('; ').find((row) => row.startsWith(`${name}=`));
    return match ? decodeURIComponent(match.split('=')[1]) : null;
};

client.interceptors.request.use(async (config) => {
    const method = (config.method || 'get').toUpperCase();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
        let token = getCookie('csrf_token');
        if (!token) {
            // Chưa có cookie CSRF -> gọi 1 request GET để server phát cookie
            await axios.get('/api/auth/csrf-token', { withCredentials: true });
            token = getCookie('csrf_token');
        }
        config.headers['X-CSRF-Token'] = token;
    }
    return config;
});

client.interceptors.response.use(
    // Backend luôn trả { success, data, message } -> lấy thẳng body
    (response) => response.data,
    (error) => {
        const status = error.response?.status;
        const message =
            error.response?.data?.message ||
            (error.request && !error.response ? 'Không kết nối được máy chủ' : error.message);
        const err = new Error(message);
        err.status = status;
        err.data = error.response?.data;
        return Promise.reject(err);
    }
);

export default client;
