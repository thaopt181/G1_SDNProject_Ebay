/**
 * THÀNH VIÊN 2 - HÀ | FR11 - Danh mục sản phẩm
 * GET /api/categories -> danh sách danh mục + số sản phẩm đang bán trong mỗi danh mục (hiển thị ở bộ lọc)
 */
const Category = require('../models/Category');
const Product = require('../models/Product');

exports.getCategories = async (req, res) => {
    const [categories, counts] = await Promise.all([
        Category.find().select('name description').sort({ name: 1 }).lean(),
        Product.aggregate([{ $match: { status: 'active' } }, { $group: { _id: '$categoryId', count: { $sum: 1 } } }]),
    ]);

    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    // Danh mục ít thay đổi -> cho trình duyệt cache 5 phút (NFR05)
    res.set('Cache-Control', 'public, max-age=300');
    res.json({
        success: true,
        data: categories.map((c) => ({ ...c, productCount: countMap.get(String(c._id)) || 0 })),
    });
};
