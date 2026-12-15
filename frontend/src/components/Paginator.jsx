// PHẦN CHUNG - thanh phân trang (dùng cho sản phẩm, đơn hàng, thông báo, đánh giá)
import { Pagination } from 'react-bootstrap';

export default function Paginator({ page, totalPages, onChange }) {
    if (!totalPages || totalPages <= 1) return null;

    // Chỉ hiện tối đa 5 số trang quanh trang hiện tại
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, start + 4);
    const pages = [];
    for (let p = start; p <= end; p++) pages.push(p);

    return (
        <Pagination className="justify-content-center flex-wrap mt-3">
            <Pagination.Prev disabled={page <= 1} onClick={() => onChange(page - 1)} />
            {pages.map((p) => (
                <Pagination.Item key={p} active={p === page} onClick={() => onChange(p)}>
                    {p}
                </Pagination.Item>
            ))}
            <Pagination.Next disabled={page >= totalPages} onClick={() => onChange(page + 1)} />
        </Pagination>
    );
}
