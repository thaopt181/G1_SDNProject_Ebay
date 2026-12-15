/**
 * Footer chuẩn eBay (tham khảo SDN302_M1_BL5_Group-2) - 100% Tiếng Việt
 */
import { Link } from 'react-router-dom';

export default function Footer() {
    return (
        <footer className="site-footer">
            <div className="footer-grid page-container">
                <div>
                    <h6>Mua hàng</h6>
                    <Link to="/register">Đăng ký tài khoản</Link>
                    <Link to="/products">Tất cả sản phẩm</Link>
                    <Link to="/auctions">Đấu giá trực tuyến</Link>
                    <Link to="/wishlist">Danh sách theo dõi</Link>
                    <Link to="/products?sort=rating">Ưu đãi nổi bật</Link>
                </div>
                <div>
                    <h6>Tài khoản của tôi</h6>
                    <Link to="/my-ebay">Tổng quan My eBay</Link>
                    <Link to="/orders">Lịch sử mua hàng</Link>
                    <Link to="/my-ebay/bids">Phiên đấu giá của tôi</Link>
                    <Link to="/addresses">Sổ địa chỉ giao hàng</Link>
                    <Link to="/notifications">Thông báo</Link>
                </div>
                <div>
                    <h6>Chính sách &amp; Thanh toán</h6>
                    <Link to="/cart">Giỏ hàng</Link>
                    <Link to="/checkout">Thanh toán COD &amp; PayPal</Link>
                    <Link to="/returns">Bảo đảm hoàn tiền eBay</Link>
                    <Link to="/products">Miễn phí giao từ $100</Link>
                </div>
                <div>
                    <h6>Về eBay Clone</h6>
                    <Link to="/">Trang chủ</Link>
                    <Link to="/products?sort=newest">Sản phẩm mới nhất</Link>
                    <Link to="/products?sort=price_asc">Giá tốt mỗi ngày</Link>
                    <Link to="/profile">Quản lý hồ sơ</Link>
                </div>
                <div>
                    <h6>Hỗ trợ &amp; Liên hệ</h6>
                    <Link to="/returns">Yêu cầu hoàn trả</Link>
                    <Link to="/orders">Theo dõi đơn hàng</Link>
                    <Link to="/change-password">Bảo mật tài khoản</Link>
                    <span>Hotline hỗ trợ: 1900 1234 (demo)</span>
                </div>
            </div>
            <div className="footer-bottom page-container">
                Bản quyền © 1995–2026 eBay Clone (Nhóm 1 - SDN302). Dự án học tập phân hệ Người mua (Buyer).
            </div>
        </footer>
    );
}
