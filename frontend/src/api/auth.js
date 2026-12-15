// THÀNH VIÊN 1 - CƯỜNG | Gọi API tài khoản (/api/auth, /api/users)
import client from './client';

export const authApi = {
    register: (data) => client.post('/auth/register', data), // FR01
    verifyEmail: (token) => client.post('/auth/verify-email', { token }), // FR02
    resendVerification: (email) => client.post('/auth/resend-verification', { email }), // FR02
    login: (email, password) => client.post('/auth/login', { email, password }), // FR03
    logout: () => client.post('/auth/logout'), // FR04
    getProfile: () => client.get('/users/profile'), // FR05
    // FR05: gửi multipart/form-data để upload được ảnh đại diện
    updateProfile: (formData) => client.put('/users/profile', formData),
    changePassword: (data) => client.put('/users/change-password', data), // FR06
};
