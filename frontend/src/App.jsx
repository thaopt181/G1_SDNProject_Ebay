/**
 * PHẦN CHUNG - Khai báo route của toàn bộ ứng dụng (React Router v6)
 * Mỗi thành viên thêm route trang của mình vào đúng nhóm bên dưới.
 */
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import NotFoundPage from './pages/NotFoundPage';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';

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

export default function App() {
    return (
        <AuthProvider>
            {/* CartProvider nằm trong AuthProvider vì cần biết user để chọn giỏ local / server */}
            <CartProvider>
                <Routes>
                    <Route element={<Layout />}>
                        {/* ===== Trang công khai ===== */}
                        <Route index element={<ProductListPage />} />
                        <Route path="/products/:id" element={<ProductDetailPage />} />
                        <Route path="/cart" element={<CartPage />} />
                        <Route path="/register" element={<RegisterPage />} />
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/verify-email" element={<VerifyEmailPage />} />

                        {/* ===== Trang cần đăng nhập ===== */}
                        <Route element={<ProtectedRoute />}>
                            <Route path="/profile" element={<ProfilePage />} />
                            <Route path="/change-password" element={<ChangePasswordPage />} />
                            <Route path="/addresses" element={<AddressPage />} />
                            <Route path="/checkout" element={<CheckoutPage />} />
                            <Route path="/paypal/checkout/:paymentId" element={<PaypalMockPage />} />
                            <Route path="/order-success/:id" element={<OrderSuccessPage />} />
                            <Route path="/orders" element={<OrderHistoryPage />} />
                            <Route path="/orders/:id" element={<OrderDetailPage />} />
                            <Route path="/returns" element={<ReturnListPage />} />
                            <Route path="/returns/:id" element={<ReturnDetailPage />} />
                            <Route path="/notifications" element={<NotificationPage />} />
                        </Route>

                        <Route path="*" element={<NotFoundPage />} />
                    </Route>
                </Routes>
            </CartProvider>
        </AuthProvider>
    );
}
