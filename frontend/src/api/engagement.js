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

export const wishlistApi = {
    list: () => client.get('/wishlist'),
    add: (productId) => client.post('/wishlist', { productId }),
    remove: (productId) => client.delete(`/wishlist/${productId}`),
    sync: (productIds) => client.post('/wishlist/sync', { productIds }),
};

export const auctionApi = {
    list: (params) => client.get('/auctions', { params }),
    bids: (productId) => client.get(`/auctions/${productId}/bids`),
    placeBid: (productId, bidAmount) => client.post(`/auctions/${productId}/bids`, { bidAmount }),
    myBids: () => client.get('/auctions/my-bids'),
};

export const offerApi = {
    create: (data) => client.post('/offers', data),
    myOffers: () => client.get('/offers/my-offers'),
    getById: (id) => client.get(`/offers/${id}`),
    acceptCounter: (id) => client.patch(`/offers/${id}/accept-counter`),
    counter: (id, offerPrice) => client.patch(`/offers/${id}/counter`, { offerPrice }),
    declineCounter: (id) => client.patch(`/offers/${id}/decline-counter`),
    cancel: (id) => client.patch(`/offers/${id}/cancel`),
};
