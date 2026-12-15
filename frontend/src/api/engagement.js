// THÀNH VIÊN 6 - THẢO | Gọi API coupon, thông báo, đánh giá
import client from './client';

export const couponApi = {
    validate: (code) => client.post('/coupons/validate', { code }), // FR42 - FR44
    available: () => client.get('/coupons/available'),
};

export const reviewApi = {
    listByProduct: (productId, params) => client.get(`/products/${productId}/reviews`, { params }), // FR41
    create: (data) => client.post('/reviews', data), // FR38 - FR40
    update: (id, data) => client.put(`/reviews/${id}`, data),
    remove: (id) => client.delete(`/reviews/${id}`),
};

export const notificationApi = {
    list: (params) => client.get('/notifications', { params }), // FR45
    markRead: (id) => client.patch(`/notifications/${id}/read`), // FR46
    markAllRead: () => client.patch('/notifications/read-all'), // FR46
};
