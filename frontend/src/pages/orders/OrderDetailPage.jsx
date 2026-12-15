/**
 * THÀNH VIÊN 5 - BÌNH | FR33, FR34, FR35, FR36 - Trang chi tiết đơn hàng
 * - Sản phẩm, số lượng, giá, địa chỉ, phương thức thanh toán, tiến trình trạng thái
 * - Hoàn trả: hiện yêu cầu đã gửi (trạng thái) hoặc form gửi yêu cầu nếu đủ điều kiện
 * - Đơn của người khác -> backend trả 403 (FR37) -> hiện thông báo lỗi
 */
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Col, Form, Image, ListGroup, Row } from 'react-bootstrap';
import { orderApi, returnApi } from '../../api/orders';
import Loading from '../../components/Loading';
import OrderStatusSteps from '../../components/OrderStatusSteps';
import { formatDate, formatPrice, imageUrl, onImgError, ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, RETURN_REASONS, RETURN_STATUS } from '../../utils/format';

const DAY = 24 * 60 * 60 * 1000;

export default function OrderDetailPage() {
    const { id } = useParams();
    const [order, setOrder] = useState(null);
    const [returns, setReturns] = useState({ items: [], returnWindowDays: 30 });
    const [error, setError] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ reason: 'damaged', description: '' });
    const [formMsg, setFormMsg] = useState(null);

    const load = useCallback(() => {
        Promise.all([orderApi.getById(id), returnApi.list({ orderId: id })])
            .then(([o, r]) => {
                setOrder(o.data);
                setReturns(r.data);
            })
            .catch((err) => setError(err.message));
    }, [id]);

    useEffect(() => {
        load();
    }, [load]);

    // FR35 - gửi yêu cầu hoàn trả
    const submitReturn = async (e) => {
        e.preventDefault();
        setFormMsg(null);
        try {
            await returnApi.create({ orderId: id, ...form });
            setShowForm(false);
            load();
        } catch (err) {
            setFormMsg(err.message);
        }
    };

    if (error) return <Alert variant="danger">{error}</Alert>;
    if (!order) return <Loading />;

    // Điều kiện hiển thị nút hoàn trả (backend vẫn kiểm tra lại)
    const activeReturn = returns.items.find((r) => r.status !== 'rejected');
    const completedAt = order.completedAt ? new Date(order.completedAt).getTime() : null;
    const withinWindow = completedAt && Date.now() - completedAt <= returns.returnWindowDays * DAY;
    const canReturn = order.status === 'completed' && withinWindow && !activeReturn;

    const pay = PAYMENT_STATUS[order.paymentStatus];

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <Link to="/orders" className="small">
                        ← Đơn hàng của tôi
                    </Link>
                    <h3 className="mb-0">Đơn hàng #{order.orderCode}</h3>
                    <small className="text-muted">Đặt lúc {formatDate(order.createdAt)}</small>
                </div>
                <Badge bg={ORDER_STATUS[order.status].variant} className="fs-6">
                    {ORDER_STATUS[order.status].label}
                </Badge>
            </div>

            <Card className="shadow-sm border-0 mb-3">
                <Card.Body>
                    <OrderStatusSteps status={order.status} />
                </Card.Body>
            </Card>

            <Row className="g-3">
                <Col lg={8}>
                    {/* ===== Sản phẩm ===== */}
                    <Card className="shadow-sm border-0 mb-3">
                        <Card.Header className="bg-white fw-semibold">Sản phẩm</Card.Header>
                        <ListGroup variant="flush">
                            {order.items.map((i) => (
                                <ListGroup.Item key={i._id} className="d-flex gap-3 align-items-center">
                                    <Image src={imageUrl(i.image)} className="thumb-sm" onError={onImgError} />
                                    <div className="flex-grow-1">
                                        <Link to={`/products/${i.productId}`} className="text-dark">
                                            {i.title}
                                        </Link>
                                        <div className="small text-muted">
                                            {formatPrice(i.unitPrice)} × {i.quantity}
                                        </div>
                                    </div>
                                    <div className="text-end">
                                        <strong>{formatPrice(i.unitPrice * i.quantity)}</strong>
                                        {/* TV6 - FR38: đơn đã hoàn thành -> cho phép đánh giá sản phẩm */}
                                        {order.status === 'completed' && (
                                            <div>
                                                <Link to={`/products/${i.productId}#reviews`} className="btn btn-sm btn-outline-warning mt-1">
                                                    ★ Đánh giá
                                                </Link>
                                            </div>
                                        )}
                                    </div>
                                </ListGroup.Item>
                            ))}
                        </ListGroup>
                    </Card>

                    {/* ===== Hoàn trả (FR35, FR36) ===== */}
                    <Card className="shadow-sm border-0">
                        <Card.Header className="bg-white fw-semibold">Hoàn trả</Card.Header>
                        <Card.Body>
                            {returns.items.map((r) => (
                                <div key={r._id} className="border rounded p-2 mb-2">
                                    <div className="d-flex justify-content-between">
                                        <span>
                                            <strong>{RETURN_REASONS[r.reason]}</strong> <small className="text-muted">· {formatDate(r.createdAt)}</small>
                                        </span>
                                        <Badge bg={RETURN_STATUS[r.status].variant}>{RETURN_STATUS[r.status].label}</Badge>
                                    </div>
                                    {r.description && <div className="small">{r.description}</div>}
                                    {r.resolutionNote && <div className="small text-success">Phản hồi: {r.resolutionNote}</div>}
                                    <Link to={`/returns/${r._id}`} className="small">
                                        Xem chi tiết
                                    </Link>
                                </div>
                            ))}

                            {canReturn && !showForm && (
                                <Button variant="outline-danger" onClick={() => setShowForm(true)}>
                                    Yêu cầu hoàn trả
                                </Button>
                            )}
                            {!canReturn && !activeReturn && (
                                <small className="text-muted">
                                    {order.status !== 'completed'
                                        ? 'Chỉ có thể yêu cầu hoàn trả khi đơn hàng đã hoàn thành.'
                                        : `Đã quá thời hạn hoàn trả ${returns.returnWindowDays} ngày.`}
                                </small>
                            )}

                            {showForm && (
                                <Form onSubmit={submitReturn} className="mt-2">
                                    {formMsg && <Alert variant="danger">{formMsg}</Alert>}
                                    <Form.Group className="mb-2">
                                        <Form.Label>Lý do hoàn trả</Form.Label>
                                        <Form.Select value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}>
                                            {Object.entries(RETURN_REASONS).map(([k, v]) => (
                                                <option key={k} value={k}>
                                                    {v}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                    <Form.Group className="mb-2">
                                        <Form.Label>Mô tả chi tiết {form.reason === 'other' && '*'}</Form.Label>
                                        <Form.Control as="textarea" rows={3} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required={form.reason === 'other'} />
                                    </Form.Group>
                                    <div className="d-flex gap-2">
                                        <Button type="submit" variant="danger">
                                            Gửi yêu cầu
                                        </Button>
                                        <Button variant="secondary" onClick={() => setShowForm(false)}>
                                            Huỷ
                                        </Button>
                                    </div>
                                </Form>
                            )}
                        </Card.Body>
                    </Card>
                </Col>

                <Col lg={4}>
                    {/* ===== Địa chỉ + thanh toán + tổng tiền ===== */}
                    <Card className="shadow-sm border-0 mb-3">
                        <Card.Body>
                            <h6 className="text-muted">Địa chỉ giao hàng</h6>
                            <strong>{order.shippingAddress.fullName}</strong>
                            <div>{order.shippingAddress.phone}</div>
                            <div className="small">
                                {order.shippingAddress.street}, {order.shippingAddress.state ? `${order.shippingAddress.state}, ` : ''}
                                {order.shippingAddress.city}, {order.shippingAddress.country}
                            </div>
                            {order.note && <div className="small text-muted mt-1">Ghi chú: {order.note}</div>}
                        </Card.Body>
                    </Card>
                    <Card className="shadow-sm border-0">
                        <Card.Body>
                            <h6 className="text-muted">Thanh toán</h6>
                            <div>{PAYMENT_METHOD[order.paymentMethod]}</div>
                            <Badge bg={pay.variant} className="mb-2">
                                {pay.label}
                            </Badge>
                            {order.payments?.[0]?.transactionId && <div className="small text-muted">Mã GD: {order.payments[0].transactionId}</div>}
                            {order.paymentMethod === 'PAYPAL' && order.paymentStatus !== 'paid' && order.status !== 'cancelled' && (
                                <Link to={`/order-success/${order._id}`} className="btn btn-sm btn-warning d-block mt-1">
                                    Thanh toán ngay
                                </Link>
                            )}
                            <hr />
                            <div className="d-flex justify-content-between">
                                <span>Tạm tính</span>
                                <span>{formatPrice(order.subtotal)}</span>
                            </div>
                            {order.discount > 0 && (
                                <div className="d-flex justify-content-between text-success">
                                    <span>Giảm giá ({order.couponCode})</span>
                                    <span>−{formatPrice(order.discount)}</span>
                                </div>
                            )}
                            <div className="d-flex justify-content-between">
                                <span>Phí giao hàng</span>
                                <span>{order.shippingFee === 0 ? 'Miễn phí' : formatPrice(order.shippingFee)}</span>
                            </div>
                            <div className="d-flex justify-content-between fs-5 mt-2">
                                <strong>Tổng cộng</strong>
                                <strong className="text-danger">{formatPrice(order.totalPrice)}</strong>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </>
    );
}
