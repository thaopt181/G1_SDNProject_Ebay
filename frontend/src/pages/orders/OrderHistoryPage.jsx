/**
 * THÀNH VIÊN 5 - BÌNH | FR32, FR34 - Trang lịch sử mua hàng (nâng cấp tìm kiếm + lọc thời gian theo Style2)
 * Tab lọc theo trạng thái (có số lượng), tìm theo mã đơn / tên sản phẩm, lọc khoảng ngày, xem chi tiết.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Badge, Card, Col, Form, Image, Nav, Row } from 'react-bootstrap';
import { orderApi } from '../../api/orders';
import Paginator from '../../components/Paginator';
import Loading from '../../components/Loading';
import { formatDate, formatPrice, imageUrl, onImgError, ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from '../../utils/format';

const TABS = [
    { key: '', label: 'Tất cả', countKey: 'all' },
    ...Object.entries(ORDER_STATUS).map(([key, v]) => ({ key, label: v.label, countKey: key })),
];

const DATE_RANGES = [
    { value: '0', label: 'Tất cả thời gian' },
    { value: '30', label: '30 ngày gần đây' },
    { value: '60', label: '60 ngày gần đây' },
    { value: '180', label: '6 tháng gần đây' },
];

export default function OrderHistoryPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const status = searchParams.get('status') || '';
    const page = Number(searchParams.get('page')) || 1;
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [daysFilter, setDaysFilter] = useState('0');

    useEffect(() => {
        orderApi
            .myOrders({ status: status || undefined, page, limit: 10 })
            .then((res) => setData(res.data))
            .catch((err) => setError(err.message));
    }, [status, page]);

    const filteredItems = useMemo(() => {
        if (!data?.items) return [];
        const q = searchTerm.trim().toLowerCase();
        const days = Number(daysFilter);
        const cutoff = days > 0 ? Date.now() - days * 24 * 60 * 60 * 1000 : 0;

        return data.items.filter((o) => {
            if (cutoff && new Date(o.createdAt).getTime() < cutoff) return false;
            if (q) {
                const matchCode = o.orderCode?.toLowerCase().includes(q);
                const matchTitle = o.firstItem?.title?.toLowerCase().includes(q);
                if (!matchCode && !matchTitle) return false;
            }
            return true;
        });
    }, [data, searchTerm, daysFilter]);

    const go = (params) => setSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v)));

    if (!data) return error ? <Alert variant="danger">{error}</Alert> : <Loading />;

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <h3 className="mb-0">Lịch sử mua hàng</h3>
                <div className="d-flex gap-2 flex-wrap">
                    <Form.Control
                        size="sm"
                        placeholder="Tìm mã đơn hoặc tên sản phẩm..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{ minWidth: 220 }}
                    />
                    <Form.Select size="sm" value={daysFilter} onChange={(e) => setDaysFilter(e.target.value)} style={{ width: 'auto' }}>
                        {DATE_RANGES.map((r) => (
                            <option key={r.value} value={r.value}>
                                {r.label}
                            </option>
                        ))}
                    </Form.Select>
                </div>
            </div>

            {/* Tab trạng thái - cuộn ngang trên mobile */}
            <Nav variant="tabs" className="mb-3 flex-nowrap overflow-auto text-nowrap">
                {TABS.map((t) => (
                    <Nav.Item key={t.key}>
                        <Nav.Link active={status === t.key} onClick={() => go({ status: t.key })}>
                            {t.label}{' '}
                            <Badge bg="light" text="dark" className="border">
                                {data.counts[t.countKey] || 0}
                            </Badge>
                        </Nav.Link>
                    </Nav.Item>
                ))}
            </Nav>

            {filteredItems.length === 0 ? (
                <Alert variant="light" className="border text-center py-4">
                    Không có đơn hàng phù hợp. <Link to="/products">Mua sắm ngay</Link>
                </Alert>
            ) : (
                filteredItems.map((o) => (
                    <Card key={o._id} className="shadow-sm border mb-3">
                        <Card.Header className="bg-light d-flex flex-wrap justify-content-between gap-2">
                            <span>
                                <strong>Đơn #{o.orderCode}</strong> <small className="text-muted">· Đặt lúc {formatDate(o.createdAt)}</small>
                            </span>
                            <span className="d-flex gap-1">
                                <Badge bg={PAYMENT_STATUS[o.paymentStatus]?.variant || 'secondary'}>
                                    {PAYMENT_STATUS[o.paymentStatus]?.label || o.paymentStatus}
                                </Badge>
                                <Badge bg={ORDER_STATUS[o.status]?.variant || 'secondary'}>
                                    {ORDER_STATUS[o.status]?.label || o.status}
                                </Badge>
                            </span>
                        </Card.Header>
                        <Card.Body>
                            <Row className="align-items-center g-2">
                                <Col xs={3} md={1}>
                                    <Image src={imageUrl(o.firstItem?.image)} className="thumb-sm" onError={onImgError} />
                                </Col>
                                <Col xs={9} md={7}>
                                    <div className="fw-semibold">{o.firstItem?.title}</div>
                                    {o.itemCount > 1 && <small className="text-muted">và {o.itemCount - 1} sản phẩm khác</small>}
                                    <div className="small text-muted">
                                        {o.totalQuantity} sản phẩm · {PAYMENT_METHOD[o.paymentMethod] || o.paymentMethod}
                                    </div>
                                </Col>
                                <Col xs={6} md={2} className="text-md-end">
                                    <div className="small text-muted">Tổng tiền</div>
                                    <strong className="text-danger">{formatPrice(o.totalPrice)}</strong>
                                </Col>
                                <Col xs={6} md={2} className="text-end">
                                    <Link to={`/orders/${o._id}`} className="btn btn-sm btn-outline-primary rounded-pill px-3">
                                        Xem chi tiết
                                    </Link>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>
                ))
            )}
            <Paginator page={page} totalPages={data.pagination.totalPages} onChange={(p) => go({ status, page: p })} />
        </>
    );
}
