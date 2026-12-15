// THÀNH VIÊN 4 - HIẾU (đặt hàng, thanh toán) + THÀNH VIÊN 5 - BÌNH (lịch sử, hoàn trả)
import client from './client';

export const orderApi = {
    preview: (data) => client.post('/orders/preview', data), // TV4 - FR30
    create: (data) => client.post('/orders', data), // TV4 - FR25, FR26
    getById: (id) => client.get(`/orders/${id}`), // TV4 - FR31 / TV5 - FR33
};

export const paymentApi = {
    cod: (orderId) => client.post('/payments/cod', { orderId }), // TV4 - FR28
    paypal: (orderId) => client.post('/payments/paypal', { orderId }), // TV4 - FR29 (B1)
    confirmPaypal: (paymentId, action, payerEmail) => client.post(`/payments/paypal/${paymentId}/confirm`, { action, payerEmail }), // FR29 (B3)
    getById: (id) => client.get(`/payments/${id}`),
};
