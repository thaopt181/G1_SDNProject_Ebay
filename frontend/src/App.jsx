/**
 * PHẦN CHUNG - Khai báo route của toàn bộ ứng dụng (React Router v6)
 * Mỗi thành viên thêm route trang của mình vào đúng nhóm bên dưới.
 */
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
    return (
        <Routes>
            <Route element={<Layout />}>
                <Route path="*" element={<NotFoundPage />} />
            </Route>
        </Routes>
    );
}
