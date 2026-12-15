// THÀNH VIÊN 3 - HOÀNG MINH | Gọi API giỏ hàng + địa chỉ
import client from './client';

export const cartApi = {
    get: () => client.get('/cart'), // FR19
    add: (productId, quantity) => client.post('/cart', { productId, quantity }), // FR16
    update: (itemId, quantity) => client.put(`/cart/${itemId}`, { quantity }), // FR17
    remove: (itemId) => client.delete(`/cart/${itemId}`), // FR18
    clear: () => client.delete('/cart'),
    sync: (items) => client.post('/cart/sync', { items }), // FR20
};

export const addressApi = {
    list: () => client.get('/addresses'),
    create: (data) => client.post('/addresses', data), // FR21
    update: (id, data) => client.put(`/addresses/${id}`, data), // FR22
    remove: (id) => client.delete(`/addresses/${id}`), // FR23
    setDefault: (id) => client.patch(`/addresses/${id}/default`), // FR24
};
