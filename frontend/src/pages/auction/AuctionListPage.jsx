/**
 * Trang Danh sách Phiên đấu giá trực tuyến (tham khảo Ebay_Buyer_V2) - 100% Tiếng Việt
 */
import { useEffect, useState } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { auctionApi } from '../../api/engagement';
import ProductCard from '../../components/ProductCard';
import Paginator from '../../components/Paginator';
import Loading from '../../components/Loading';

export default function AuctionListPage() {
    const [data, setData] = useState(null);
    const [page, setPage] = useState(1);
    const [error, setError] = useState('');
    const [, setTick] = useState(0);

    useEffect(() => {
        auctionApi
            .list({ page, limit: 12, onlyLive: 'true' })
            .then((res) => setData(res.data))
            .catch((err) => setError(err.message));
    }, [page]);

    // Cập nhật bộ đếm thời gian mỗi giây
    useEffect(() => {
        const timer = setInterval(() => setTick((t) => t + 1), 1000);
        return () => clearInterval(timer);
    }, []);

    if (error) return <Alert variant="danger">{error}</Alert>;
    if (!data) return <Loading />;

    return (
        <div>
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
                <div>
                    <h3 className="mb-1">Đấu giá trực tuyến</h3>
                    <p className="text-muted mb-0">Đặt giá để sở hữu sản phẩm với mức giá tốt nhất hoặc chọn Mua ngay.</p>
                </div>
                <span className="text-muted small">{data.pagination.total} phiên đấu giá</span>
            </div>

            {data.items.length === 0 ? (
                <Alert variant="light" className="border text-center py-4">
                    Hiện chưa có phiên đấu giá nào đang diễn ra.
                </Alert>
            ) : (
                <Row xs={2} md={3} xl={4} className="g-3">
                    {data.items.map((p) => (
                        <Col key={p._id}>
                            <ProductCard product={p} />
                        </Col>
                    ))}
                </Row>
            )}

            <Paginator page={page} totalPages={data.pagination.totalPages} onChange={setPage} />
        </div>
    );
}
