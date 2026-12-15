/**
 * THÀNH VIÊN 5 - BÌNH | FR32, FR34 - Trang lịch sử mua hàng
 * Tab lọc theo trạng thái (có số lượng), mỗi đơn hiện ảnh sản phẩm đầu tiên, tổng tiền, trạng thái.
 */
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Badge, Card, Col, Image, Nav, Row } from 'react-bootstrap';
import { orderApi } from '../../api/orders';
import Paginator from '../../components/Paginator';
import Loading from '../../components/Loading';
import { formatDate, formatPrice, imageUrl, ORDER_STATUS, PAYMENT_STATUS } from '../../utils/format';

const TABS = [{ key: '', label: 'Tất cả', countKey: 'all' }, ...Object.entries(ORDER_STATUS).map(([key, v]) => ({ key, label: v.label, countKey: key }))];

export default function OrderHistoryPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const status = searchParams.get('status') || '';
    const page = Number(searchParams.get('page')) || 1;
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        orderApi
            .myOrders({ status: status || undefined, page, limit: 10 })
            .then((res) => setData(res.data))
            .catch((err) => setError(err.message));
    }, [status, page]);

    const go = (params) => setSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v)));

    if (!data) return error ? <Alert variant="danger">{error}</Alert> : <Loading />;

    return (
        <>
            <h3 className="mb-3">Đơn hàng của tôi</h3>
            {/* Tab trạng thái - cuộn ngang trên mobile */}
            <Nav variant="tabs" className="mb-3 flex-nowrap overflow-auto text-nowrap">
                {TABS.map((t) => (
                    <Nav.Item key={t.key}>
                        <Nav.Link active={status === t.key} onClick={() => go({ status: t.key })}>
                            {t.label} <Badge bg="light" text="dark">{data.counts[t.countKey] || 0}</Badge>
                        </Nav.Link>
                    </Nav.Item>
                ))}
            </Nav>

            {data.items.length === 0 ? (
                <Alert variant="light" className="text-center">
                    Chưa có đơn hàng nào. <Link to="/">Mua sắm ngay</Link>
                </Alert>
            ) : (
                data.items.map((o) => (
                    <Card key={o._id} className="shadow-sm border-0 mb-3">
                        <Card.Header className="bg-white d-flex flex-wrap justify-content-between gap-2">
                            <span>
                                <strong>#{o.orderCode}</strong> <small className="text-muted">· {formatDate(o.createdAt)}</small>
                            </span>
                            <span className="d-flex gap-1">
                                <Badge bg={PAYMENT_STATUS[o.paymentStatus].variant}>{PAYMENT_STATUS[o.paymentStatus].label}</Badge>
                                <Badge bg={ORDER_STATUS[o.status].variant}>{ORDER_STATUS[o.status].label}</Badge>
                            </span>
                        </Card.Header>
                        <Card.Body>
                            <Row className="align-items-center g-2">
                                <Col xs={3} md={1}>
                                    <Image src={imageUrl(o.firstItem?.image)} className="thumb-sm" />
                                </Col>
                                <Col xs={9} md={7}>
                                    <div className="fw-semibold">{o.firstItem?.title}</div>
                                    {o.itemCount > 1 && <small className="text-muted">và {o.itemCount - 1} sản phẩm khác</small>}
                                    <div className="small text-muted">{o.totalQuantity} sản phẩm · {o.paymentMethod}</div>
                                </Col>
                                <Col xs={6} md={2} className="text-md-end">
                                    <div className="small text-muted">Tổng tiền</div>
                                    <strong className="text-danger">{formatPrice(o.totalPrice)}</strong>
                                </Col>
                                <Col xs={6} md={2} className="text-end">
                                    <Link to={`/orders/${o._id}`} className="btn btn-sm btn-outline-primary">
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
