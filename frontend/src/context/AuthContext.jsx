/**
 * THÀNH VIÊN 1 - CƯỜNG | Context lưu trạng thái đăng nhập cho toàn app
 *
 * - Khi mở web: gọi GET /api/users/profile. Cookie JWT còn hạn -> có user; không thì user = null.
 * - JWT nằm trong cookie httpOnly do backend quản lý -> frontend KHÔNG lưu token vào localStorage (chống XSS).
 * - Các component dùng: const { user, login, logout } = useAuth();
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true); // đang kiểm tra phiên đăng nhập lúc mở web

    useEffect(() => {
        authApi
            .getProfile()
            .then((res) => setUser(res.data))
            .catch(() => setUser(null)) // 401 = chưa đăng nhập, không phải lỗi
            .finally(() => setLoading(false));
    }, []);

    const login = useCallback(async (email, password) => {
        const res = await authApi.login(email, password);
        setUser(res.data.user);
        return res.data.user;
    }, []);

    const logout = useCallback(async () => {
        try {
            await authApi.logout();
        } finally {
            setUser(null);
        }
    }, []);

    const value = useMemo(() => ({ user, setUser, loading, login, logout }), [user, loading, login, logout]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
