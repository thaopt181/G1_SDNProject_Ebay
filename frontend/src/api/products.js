// THÀNH VIÊN 2 - HÀ | Gọi API sản phẩm + danh mục
import client from './client';

export const productApi = {
    // params: { page, limit, keyword, category, minPrice, maxPrice, sort } - FR08 - FR13
    list: (params) => client.get('/products', { params }),
    search: (params) => client.get('/products/search', { params }), // FR10
    getById: (id) => client.get(`/products/${id}`), // FR14
    categories: () => client.get('/categories'), // FR11
};
