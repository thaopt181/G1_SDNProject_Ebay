/** Cập nhật riêng ảnh sản phẩm seed, không xoá hoặc tạo lại dữ liệu khác. */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const Product = require('../models/Product');
const { products } = require('../seed/data');
const productImages = require('../seed/productImages');

async function run() {
    if (!process.env.MONGO_URI) throw new Error('Thiếu MONGO_URI trong backend/.env');
    await mongoose.connect(process.env.MONGO_URI);
    let updated = 0;
    for (const [index, [title]] of products.entries()) {
        const result = await Product.updateOne({ title }, { $set: { images: productImages[index] } });
        updated += result.modifiedCount;
    }
    console.log(`Đã cập nhật ảnh thật cho ${updated}/${products.length} sản phẩm.`);
    await mongoose.disconnect();
}

run().catch(async (error) => {
    console.error(error.message);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
});
