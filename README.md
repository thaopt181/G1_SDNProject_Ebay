# G1 SDN Project – eBay Clone (Nhóm 1 – Buyer)

Môn SDN302. Phân hệ **Người mua (Buyer)** của một sàn TMĐT kiểu eBay: đăng ký/đăng nhập, xem & tìm sản phẩm, giỏ hàng, đặt hàng & thanh toán, lịch sử đơn/đổi trả, đánh giá, mã giảm giá, thông báo.

## 1. Công nghệ

| Phần | Công nghệ | Ghi chú |
|---|---|---|
| Backend | Node.js, Express 4, Mongoose 8 (CommonJS) | Cấu trúc config / models / controllers / routes / middlewares / utils theo GivenProject của thầy |
| Database | MongoDB (local `127.0.0.1:27017`) | Dùng 13 collection theo `clone_ebay_mongoDB.pdf` |
| Auth | JWT trong cookie httpOnly `access_token` (header Bearer cũng được chấp nhận), bcryptjs | `tokenVersion` để vô hiệu token khi logout / đổi mật khẩu |
| Bảo mật | helmet, cors, CSRF double-submit (`csrf_token` + header `X-CSRF-Token`), express-rate-limit | HTTPS tuỳ chọn (xem mục 6) |
| Khác | multer (upload avatar), nodemailer (email xác thực), morgan + logger JSON (`backend/logs/`) | |
| Frontend | React 18 + Vite, react-router-dom 6, axios, Bootstrap 5 / react-bootstrap | Vite proxy `/api` và `/uploads` sang `localhost:9999` |

Đơn vị tiền là **USD**. Phí ship là **$5**, đơn từ **$100** được miễn phí ship.

## 2. Cấu trúc thư mục

```
backend/
  config/db.js            kết nối MongoDB
  models/                 13 model: User, Category, Product, Inventory, Cart, Address, Order,
                          OrderItem, Payment, ReturnRequest, Review, Coupon, Notification
  controllers/            xử lý nghiệp vụ, mỗi file ghi rõ thành viên phụ trách
  routes/                 định nghĩa API
  middlewares/            auth, csrf, errorHandler, rateLimiter, requestId, upload, validateObjectId
  utils/                  AppError, asyncHandler, logger, pagination, cart, coupon, pricing, inventory, ...
  seed/                   dữ liệu mẫu (npm run seed)
  scripts/smoke-test.js   kiểm thử tự động toàn bộ API (npm run smoke)
  app.js, server.js
frontend/
  src/api/                hàm gọi API (axios)
  src/context/            AuthContext, CartContext
  src/components/         Header, ProductCard, CouponBox, ReviewSection, ...
  src/pages/              auth, products, cart, address, checkout, orders, returns, notifications
```

Đầu mỗi file có comment ghi **thành viên phụ trách + mã FR**. Bên trong có comment tiếng Việt giải thích từng bước.

## 3. Phân công theo file

| TV | Người | Chức năng (FR) | Backend | Frontend |
|---|---|---|---|---|
| 1 | Cường | Đăng ký, xác thực email, đăng nhập/đăng xuất, hồ sơ, đổi mật khẩu (FR01–FR07) | `authController`, `userController`, `middlewares/auth.js`, `csrf.js`, `upload.js`, `utils/token.js`, `sendEmail.js`, model `User` | `pages/auth/*`, `AuthContext`, `ProtectedRoute` |
| 2 | Hà | Danh sách, tìm kiếm, lọc, sắp xếp, phân trang, chi tiết sản phẩm (FR08–FR15) | `productController`, `categoryController`, model `Product`, `Category`, `Inventory` | `pages/products/*`, `ProductCard`, `Paginator` |
| 3 | Hoàng Minh | Giỏ hàng (local + đồng bộ server), địa chỉ giao hàng (FR16–FR24) | `cartController`, `addressController`, `utils/cart.js`, model `Cart`, `Address` | `pages/cart/*`, `pages/address/*`, `CartContext`, `AddressFormModal`, `QuantityInput` |
| 4 | Hiếu | Checkout, tạo đơn, COD, PayPal giả lập (FR25–FR31) | `orderController`, `paymentController`, `utils/pricing.js`, `inventory.js`, model `Order`, `OrderItem`, `Payment` | `pages/checkout/*` |
| 5 | Bình | Lịch sử đơn, theo dõi đơn, yêu cầu đổi trả (FR32–FR37) | `orderHistoryController`, `returnController`, model `ReturnRequest` | `pages/orders/*`, `pages/returns/*`, `OrderStatusSteps` |
| 6 | Thảo | Đánh giá, mã giảm giá, thông báo (FR38–FR46) | `reviewController`, `couponController`, `notificationController`, `utils/coupon.js`, `notify.js`, model `Review`, `Coupon`, `Notification` | `ReviewSection`, `StarRating`, `CouponBox`, `pages/notifications/*` |

Phần dùng chung (`app.js`, `errorHandler`, `logger`, `pagination`, `Layout`, `Header`, `api/client.js`) nằm ở commit skeleton.

## 4. Cách chạy

Yêu cầu: Node.js 18 trở lên và MongoDB chạy ở `127.0.0.1:27017`.

```bash
# Backend
cd backend
cp .env.example .env        # sửa JWT_SECRET; SMTP để trống cũng được (link xác thực sẽ in ra log)
npm install
npm run seed                # tạo dữ liệu mẫu (XOÁ dữ liệu cũ trong DB ebay_buyer_g1)
npm run dev                 # http://localhost:9999

# Frontend (terminal khác)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Khi chưa cấu hình SMTP, API đăng ký sẽ trả thêm trường `devVerifyUrl` và trang đăng ký hiện link này để bấm xác thực ngay.

### Tài khoản mẫu (mật khẩu đều là `123456`)

| Email | Ghi chú |
|---|---|
| `buyer@ebay.local` | Tài khoản chính, có đủ đơn ở mọi trạng thái, địa chỉ, thông báo, yêu cầu đổi trả |
| `buyer2@ebay.local`, `buyer3@ebay.local` | Người mua khác (đã viết review) |
| `unverified@ebay.local` | Chưa xác thực email, dùng để test đăng nhập bị chặn |
| `seller1..3@ebay.local` | Người bán (chủ sản phẩm) |

### Mã giảm giá mẫu

| Mã | Điều kiện | Trạng thái |
|---|---|---|
| `WELCOME10` | Giảm 10%, đơn từ $20, mỗi người dùng 1 lần | Hợp lệ |
| `SAVE20` | Giảm 20% (tối đa $30), đơn từ $100 | Hợp lệ |
| `IPHONE15` | Giảm 15%, chỉ áp dụng cho iPhone 14 | Hợp lệ |
| `EXPIRED50` | | Hết hạn |
| `SOLDOUT30` | | Hết lượt |
| `TET2027` | | Chưa đến ngày |

Dữ liệu mẫu có thêm 1 sản phẩm hết hàng (stock 0) và 1 sản phẩm chỉ còn 2 cái để test kiểm tra tồn kho.

### Dùng chung 1 database cho cả nhóm (MongoDB Atlas)

Mặc định mỗi máy dùng MongoDB local riêng. Muốn cả nhóm thấy cùng một dữ liệu thì dùng MongoDB Atlas (miễn phí):

1. **Một người (trưởng nhóm)** tạo cluster **M0 Free** trên https://cloud.mongodb.com.
2. **Database Access** → tạo user (VD `g1_team`) với quyền *Read and write to any database*.
3. **Network Access** → *Add IP Address* → `0.0.0.0/0` (cho phép mọi máy; chỉ dùng cho bài tập).
4. **Connect → Drivers** → copy chuỗi kết nối, **thêm tên DB `/ebay_buyer_g1` trước dấu `?`**:
   ```
   mongodb+srv://g1_team:<mật khẩu>@cluster0.xxxxx.mongodb.net/ebay_buyer_g1?retryWrites=true&w=majority
   ```
5. Gửi chuỗi này cho nhóm **qua tin nhắn riêng** (không commit lên git). Mỗi người dán vào `MONGO_URI` trong `backend/.env`.
6. **Chỉ một người** chạy seed một lần: `npm run seed -- --force`
   (với DB không phải local, seed bắt buộc có `--force` để tránh lỡ tay xoá dữ liệu cả nhóm).

Lưu ý:
- Ảnh sản phẩm mẫu (`backend/uploads/products/`) đã có sẵn trong git nên máy nào cũng hiển thị được.
  Avatar người dùng tự upload thì chỉ nằm trên máy upload.
- `npm run smoke` dùng DB riêng `ebay_buyer_g1_smoke` (tự xoá sau khi chạy), không đụng DB chung;
  nhưng chạy với Atlas sẽ chậm → nên chạy smoke với DB local.
- Mật khẩu có ký tự đặc biệt (`@ : / ? #`) phải mã hoá URL (VD `@` → `%40`), hoặc đặt mật khẩu chỉ gồm chữ + số.

## 5. Danh sách API (prefix `/api`)

**TV1 – Cường**
- `GET /auth/csrf-token`
- `POST /auth/register`, `/auth/verify-email`, `/auth/resend-verification`*, `/auth/login`, `/auth/logout`
- `GET|PUT /users/profile` (multipart, có avatar), `PUT /users/change-password`

**TV2 – Hà**
- `GET /products` (query: `keyword`, `category`, `minPrice`, `maxPrice`, `sort` = newest | price_asc | price_desc | title_asc | title_desc | rating, `page`, `limit`)
- `GET /products/search`, `GET /products/:id`, `GET /categories`

**TV3 – Hoàng Minh**
- `GET|POST|DELETE /cart`, `PUT|DELETE /cart/:itemId`, `POST /cart/sync`*
- `GET|POST /addresses`, `PUT|DELETE /addresses/:id`, `PATCH /addresses/:id/default`

**TV4 – Hiếu**
- `POST /orders/preview`*, `POST /orders`, `GET /orders/:id`
- `POST /payments/cod`, `POST /payments/paypal`, `POST /payments/paypal/:id/confirm`*, `GET /payments/:id`

**TV5 – Bình**
- `GET /orders/my-orders` (lọc theo `status`, có số lượng đơn theo từng trạng thái)
- `POST|GET /returns`, `GET /returns/:id`

**TV6 – Thảo**
- `GET /products/:id/reviews`, `POST /reviews`, `PUT|DELETE /reviews/:id`
- `POST /coupons/validate`, `GET /coupons/available`
- `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`

`*` = API bổ sung ngoài danh sách gốc, cần để luồng chạy trọn vẹn (đồng bộ giỏ khi đăng nhập, xem trước tổng tiền, xác nhận PayPal giả lập, gửi lại email xác thực).

Mọi response đều có dạng `{ success, message, data, pagination? }`.

## 6. Yêu cầu phi chức năng (NFR)

| NFR | Cách làm |
|---|---|
| Bảo mật mật khẩu | bcrypt (salt 10), không bao giờ trả `password` / `tokenVersion` |
| Xác thực / phân quyền | JWT httpOnly cookie, middleware `verifyToken`, kiểm tra quyền sở hữu dữ liệu (đơn, địa chỉ, giỏ, đổi trả, thông báo) |
| CSRF / XSS / header | CSRF double-submit, cookie `sameSite`, helmet |
| Chống spam | Rate limit toàn bộ `/api` và riêng cho auth (`RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_MAX`) |
| Toàn vẹn dữ liệu | Trừ kho bằng cập nhật có điều kiện (`quantity >= n`) và hoàn kho khi lỗi; dùng mã giảm giá theo cách atomic; mỗi user chỉ có 1 địa chỉ mặc định (partial unique index) |
| Hiệu năng | Index cho text search, category, price, createdAt; phân trang mọi danh sách; `lean()` |
| Logging | Mỗi request có `requestId`, log JSON ở `backend/logs/app.log`, `error.log`, `access.log` |
| Xử lý lỗi | `errorHandler` tập trung, lỗi 5xx không lộ stack ra client |

### Bật HTTPS (tuỳ chọn)

```bash
cd backend && mkdir cert
openssl req -x509 -newkey rsa:2048 -nodes -keyout cert/key.pem -out cert/cert.pem -days 365 -subj "/CN=localhost"
```

Sau đó đặt trong `.env`: `SSL_KEY_PATH=cert/key.pem`, `SSL_CERT_PATH=cert/cert.pem`, `COOKIE_SECURE=true`. Nhớ sửa `target` của proxy trong `frontend/vite.config.js` sang `https://localhost:9999` (kèm `secure: false`).

## 7. Kiểm thử

```bash
cd backend
npm run smoke
```

Script tự seed vào DB riêng `ebay_buyer_g1_smoke`, chạy 95 kiểm tra qua toàn bộ module (auth, sản phẩm, giỏ, địa chỉ, coupon, đặt hàng, thanh toán, đặt hàng đồng thời khi kho thấp, đổi trả, review, thông báo), rồi xoá DB đó. Script trả mã thoát 1 nếu có kiểm tra nào lỗi.

## 8. Chưa làm

Phần **"Các yêu cầu khác"** (Nginx load balancing, CI/CD, Jira, JMeter / pentest, Kubernetes) chưa thực hiện. Hiện mới có rate limit ở mức ứng dụng.
