// THÀNH VIÊN 6 - THẢO | Gọi API coupon, thông báo, đánh giá
import client from './client';

export const couponApi = {
    validate: (code) => client.post('/coupons/validate', { code }), // FR42 - FR44
    available: () => client.get('/coupons/available'),
};

export const notificationApi = {
    list: (params) => client.get('/notifications', { params }), // FR45
    markRead: (id) => client.patch(`/notifications/${id}/read`), // FR46
    markAllRead: () => client.patch('/notifications/read-all'), // FR46
};
