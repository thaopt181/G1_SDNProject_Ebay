/**
 * PHẦN CHUNG - Dữ liệu mẫu cho script seed (npm run seed)
 * Giá tính bằng USD.
 */

const categories = [
    { name: 'Electronics', description: 'Điện thoại, laptop, tai nghe, phụ kiện công nghệ', color: '#0064d2' },
    { name: 'Fashion', description: 'Quần áo, giày dép, túi xách, đồng hồ', color: '#e53238' },
    { name: 'Home & Garden', description: 'Đồ gia dụng, nội thất, dụng cụ làm vườn', color: '#86b817' },
    { name: 'Sports', description: 'Dụng cụ thể thao, đồ tập, dã ngoại', color: '#f5af02' },
    { name: 'Toys & Hobbies', description: 'Đồ chơi, mô hình, board game', color: '#7b3fe4' },
    { name: 'Books', description: 'Sách, truyện, tài liệu học tập', color: '#5b4636' },
];

// [title, price, category, description]
const products = [
    ['Apple iPhone 14 128GB - Midnight (Unlocked)', 599.99, 'Electronics', 'iPhone 14 bản quốc tế, máy đẹp 98%, pin 92%, đầy đủ phụ kiện.'],
    ['Samsung Galaxy S23 Ultra 256GB - Phantom Black', 849.0, 'Electronics', 'Màn hình 6.8 inch, camera 200MP, bút S Pen, bảo hành 6 tháng.'],
    ['Sony WH-1000XM5 Wireless Noise Canceling Headphones', 298.0, 'Electronics', 'Tai nghe chống ồn hàng đầu, pin 30 giờ, sạc nhanh USB-C.'],
    ['Apple MacBook Air M2 13-inch 8GB/256GB', 899.0, 'Electronics', 'Chip Apple M2, màn hình Liquid Retina, nặng 1.24kg.'],
    ['Logitech MX Master 3S Wireless Mouse', 89.99, 'Electronics', 'Chuột không dây cao cấp, cảm biến 8K DPI, click yên lặng.'],
    ['Anker 737 Power Bank 24000mAh 140W', 109.99, 'Electronics', 'Sạc dự phòng dung lượng lớn, sạc được laptop, màn hình hiển thị.'],
    ['Nike Air Force 1 07 Men Sneakers - White', 110.0, 'Fashion', 'Giày sneaker kinh điển, da thật, đế cao su bền.'],
    ['Levi’s 501 Original Fit Jeans', 59.5, 'Fashion', 'Quần jean dáng straight huyền thoại, 100% cotton.'],
    ['Casio G-Shock GA-2100 Analog-Digital Watch', 99.0, 'Fashion', 'Đồng hồ chống nước 200m, chống sốc, thiết kế bát giác.'],
    ['The North Face Nuptse Puffer Jacket', 320.0, 'Fashion', 'Áo phao lông vũ 700-fill, giữ ấm cực tốt, gấp gọn.'],
    ['Ray-Ban Wayfarer Classic Sunglasses', 163.0, 'Fashion', 'Kính mát chống UV400, gọng acetate, tròng G-15.'],
    ['Herschel Little America Backpack 25L', 109.99, 'Fashion', 'Balo vải bền, ngăn laptop 15 inch, phong cách vintage.'],
    ['Instant Pot Duo 7-in-1 Electric Pressure Cooker 6Qt', 89.0, 'Home & Garden', 'Nồi áp suất điện đa năng: hầm, hấp, nấu cơm, làm sữa chua.'],
    ['Dyson V11 Cordless Vacuum Cleaner', 469.99, 'Home & Garden', 'Máy hút bụi không dây, lực hút mạnh, pin 60 phút.'],
    ['Philips Hue White and Color Starter Kit', 179.99, 'Home & Garden', 'Bộ đèn thông minh 16 triệu màu, điều khiển bằng giọng nói.'],
    ['Lodge Cast Iron Skillet 12-inch', 34.9, 'Home & Garden', 'Chảo gang tráng sẵn, giữ nhiệt tốt, dùng được trên mọi loại bếp.'],
    ['Fiskars Garden Pruning Shears', 19.99, 'Home & Garden', 'Kéo cắt tỉa cành lưỡi thép không gỉ, tay cầm chống trượt.'],
    ['IKEA MARKUS Office Chair - Black', 229.0, 'Home & Garden', 'Ghế văn phòng lưng lưới, tựa đầu, bảo hành 10 năm.'],
    ['Wilson Evolution Indoor Basketball Size 7', 79.99, 'Sports', 'Bóng rổ thi đấu trong nhà, da composite bám tay.'],
    ['Yonex Astrox 88D Pro Badminton Racket', 219.0, 'Sports', 'Vợt cầu lông thiên công, khung carbon, độ cứng cao.'],
    ['Manduka PRO Yoga Mat 6mm', 129.0, 'Sports', 'Thảm yoga dày dặn, chống trượt, bền trọn đời.'],
    ['Coleman Sundome 4-Person Camping Tent', 89.99, 'Sports', 'Lều cắm trại 4 người, dựng trong 10 phút, chống mưa.'],
    ['Garmin Forerunner 255 GPS Running Watch', 349.99, 'Sports', 'Đồng hồ chạy bộ GPS, đo nhịp tim, pin 14 ngày.'],
    ['Bowflex SelectTech 552 Adjustable Dumbbells', 429.0, 'Sports', 'Cặp tạ điều chỉnh 2-24kg, thay thế 15 bộ tạ.'],
    ['LEGO Technic Lamborghini Sian FKP 37', 449.99, 'Toys & Hobbies', 'Mô hình LEGO 3696 mảnh, tỉ lệ 1:8, hộp số hoạt động được.'],
    ['Nintendo Switch OLED Console - White', 349.99, 'Toys & Hobbies', 'Máy chơi game màn hình OLED 7 inch, bộ nhớ 64GB.'],
    ['Catan Board Game (5th Edition)', 49.0, 'Toys & Hobbies', 'Board game chiến thuật kinh điển cho 3-4 người.'],
    ['Rubik’s Cube 3x3 Speed Cube', 12.99, 'Toys & Hobbies', 'Rubik quay mượt, nam châm định vị, dành cho speedcuber.'],
    ['Hot Wheels 20-Car Gift Pack', 21.99, 'Toys & Hobbies', 'Bộ 20 xe mô hình tỉ lệ 1:64, mẫu ngẫu nhiên.'],
    ['DJI Mini 3 Drone with RC', 559.0, 'Toys & Hobbies', 'Flycam dưới 249g, quay 4K HDR, bay 38 phút.'],
    ['Clean Code - Robert C. Martin (Paperback)', 37.99, 'Books', 'Sách kinh điển về viết code sạch cho lập trình viên.'],
    ['Atomic Habits - James Clear (Hardcover)', 16.99, 'Books', 'Thay đổi tí hon, hiệu quả bất ngờ - sách bán chạy toàn cầu.'],
    ['Harry Potter Complete Box Set (7 Books)', 69.99, 'Books', 'Trọn bộ 7 tập Harry Potter bìa mềm, hộp sưu tầm.'],
    ['Designing Data-Intensive Applications', 44.5, 'Books', 'Sách về hệ thống dữ liệu lớn, phân tán, khả năng mở rộng.'],
    ['Node.js Design Patterns - 3rd Edition', 49.99, 'Books', 'Các mẫu thiết kế và kỹ thuật nâng cao với Node.js.'],
    ['The Pragmatic Programmer - 20th Anniversary', 41.0, 'Books', 'Hành trình trở thành lập trình viên chuyên nghiệp.'],
];

module.exports = { categories, products };
