/**
 * PHẦN CHUNG - Khai báo route của toàn bộ ứng dụng (React Router v6)
 * Kết hợp Layout chính, My eBay Sidebar (Style2), Wishlist & Auction (V2).
 */
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import MyEbayLayout from './components/MyEbayLayout';
import ProtectedRoute from './components/ProtectedRoute';
import NotFoundPage from './pages/NotFoundPage';
import HomePage from './pages/HomePage';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';

// TV1 - Cường
import RegisterPage from './pages/auth/RegisterPage';
import LoginPage from './pages/auth/LoginPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import ProfilePage from './pages/auth/ProfilePage';
import ChangePasswordPage from './pages/auth/ChangePasswordPage';
// TV2 - Hà
import ProductListPage from './pages/products/ProductListPage';
import ProductDetailPage from './pages/products/ProductDetailPage';
// TV3 - Hoàng Minh
import CartPage from './pages/cart/CartPage';
import AddressPage from './pages/address/AddressPage';
// TV4 - Hiếu
import CheckoutPage from './pages/checkout/CheckoutPage';
import PaypalMockPage from './pages/checkout/PaypalMockPage';
import OrderSuccessPage from './pages/checkout/OrderSuccessPage';
// TV5 - Bình
import OrderHistoryPage from './pages/orders/OrderHistoryPage';
import OrderDetailPage from './pages/orders/OrderDetailPage';
import ReturnListPage from './pages/returns/ReturnListPage';
import ReturnDetailPage from './pages/returns/ReturnDetailPage';
// TV6 - Thảo
import NotificationPage from './pages/notifications/NotificationPage';
// Mở rộng: My eBay, Wishlist, Auction
import MyEbaySummaryPage from './pages/myebay/MyEbaySummaryPage';
import MyBidsPage from './pages/myebay/MyBidsPage';
import MyOffersPage from './pages/myebay/MyOffersPage';
import WishlistPage from './pages/wishlist/WishlistPage';
import AuctionListPage from './pages/auction/AuctionListPage';

export default function App() {
    return (
        <AuthProvider>
            {/* CartProvider & WishlistProvider nằm trong AuthProvider để tự đồng bộ khi đăng nhập */}
            <CartProvider>
                <WishlistProvider>
                    <Routes>
                        <Route element={<Layout />}>
                            {/* ===== Trang công khai ===== */}
                            <Route index element={<HomePage />} />
                            <Route path="/products" element={<ProductListPage />} />
                            <Route path="/products/:id" element={<ProductDetailPage />} />
                            <Route path="/auctions" element={<AuctionListPage />} />
                            <Route path="/wishlist" element={<WishlistPage />} />
                            <Route path="/cart" element={<CartPage />} />
                            <Route path="/register" element={<RegisterPage />} />
                            <Route path="/login" element={<LoginPage />} />
                            <Route path="/verify-email" element={<VerifyEmailPage />} />

                            {/* ===== Trang cần đăng nhập ===== */}
                            <Route element={<ProtectedRoute />}>
                                <Route path="/checkout" element={<CheckoutPage />} />
                                <Route path="/paypal/checkout/:paymentId" element={<PaypalMockPage />} />
                                <Route path="/order-success/:id" element={<OrderSuccessPage />} />

                                {/* Khung My eBay có Sidebar */}
                                <Route element={<MyEbayLayout />}>
                                    <Route path="/my-ebay" element={<MyEbaySummaryPage />} />
                                    <Route path="/my-ebay/bids" element={<MyBidsPage />} />
                                    <Route path="/my-ebay/offers" element={<MyOffersPage />} />
                                    <Route path="/profile" element={<ProfilePage />} />
                                    <Route path="/change-password" element={<ChangePasswordPage />} />
                                    <Route path="/addresses" element={<AddressPage />} />
                                    <Route path="/orders" element={<OrderHistoryPage />} />
                                    <Route path="/orders/:id" element={<OrderDetailPage />} />
                                    <Route path="/returns" element={<ReturnListPage />} />
                                    <Route path="/returns/:id" element={<ReturnDetailPage />} />
                                    <Route path="/notifications" element={<NotificationPage />} />
                                </Route>
                            </Route>

                            <Route path="*" element={<NotFoundPage />} />
                        </Route>
                    </Routes>
                </WishlistProvider>
            </CartProvider>
        </AuthProvider>
    );
}
