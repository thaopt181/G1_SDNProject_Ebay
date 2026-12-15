/**
 * THÀNH VIÊN 1 - CƯỜNG | Chặn trang cần đăng nhập
 * Chưa đăng nhập -> chuyển sang /login, nhớ trang đang muốn vào (state.from) để login xong quay lại.
 */
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loading from './Loading';

export default function ProtectedRoute() {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) return <Loading />;
    if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
    return <Outlet />;
}
