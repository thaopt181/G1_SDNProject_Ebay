// PHẦN CHUNG - trang 404
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
    return (
        <div className="text-center py-5">
            <h1 className="display-4">404</h1>
            <p className="text-muted">Không tìm thấy trang bạn yêu cầu.</p>
            <Link to="/" className="btn btn-primary">
                Về trang chủ
            </Link>
        </div>
    );
}
