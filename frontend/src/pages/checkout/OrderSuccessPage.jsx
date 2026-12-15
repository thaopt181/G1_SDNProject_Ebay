/**
 * THÀNH VIÊN 4 - HIẾU | FR31 - Trang xác nhận đặt hàng
 * Hiển thị mã đơn, sản phẩm, địa chỉ, tổng tiền, phương thức + trạng thái thanh toán.
 * Đơn PayPal chưa thanh toán (vừa huỷ) -> cho phép thanh toán lại.
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Col, Image, ListGroup, Row } from 'react-bootstrap';
import { orderApi, paymentApi } from '../../api/orders';
import Loading from '../../components/Loading';
import { formatPrice, imageUrl, PAYMENT_METHOD, PAYMENT_STATUS } from '../../utils/format';

export default function OrderSuccessPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [order, setOrder] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        orderApi
            .getById(id)
            .then((res) => setOrder(res.data))
            .catch((err) => setError(err.message));
    }, [id]);

    const retryPaypal = async () => {
        try {
            const res = await paymentApi.paypal(order._id);
            navigate(res.data.approvalUrl);
        } catch (err) {
            setError(err.message);
        }
    };

    if (error && !order) return <Alert variant="danger">{error}</Alert>;
    if (!order) return <Loading />;

    const paid = order.paymentStatus === 'paid';
    const paypalUnpaid = order.paymentMethod === 'PAYPAL' && !paid && order.status !== 'cancelled';
    const payStatus = PAYMENT_STATUS[order.paymentStatus];

    return (
        <Row className="justify-content-center">
            <Col lg={8}>
                {paypalUnpaid ? (
                    <Alert variant="warning">
                        <Alert.Heading>Đơn hàng đã được tạo nhưng chưa thanh toán</Alert.Heading>
                        Thanh toán PayPal chưa hoàn tất. Bạn có thể thanh toán lại ngay.
                        <div className="mt-2">
                            <Button variant="warning" onClick={retryPaypal}>
                                Thanh toán lại với PayPal
                            </Button>
                        </div>
                    </Alert>
                ) : (
                    <Alert variant="success" className="text-center">
                        <div className="display-6">✓</div>
                        <Alert.Heading>Đặt hàng thành công!</Alert.Heading>
                        Cảm ơn bạn đã mua hàng. Mã đơn hàng: <strong>#{order.orderCode}</strong>
                    </Alert>
                )}
                {error && <Alert variant="danger">{error}</Alert>}

                <Card className="shadow-sm border-0">
                    <Card.Body>
                        <Row className="g-3 mb-3">
                            <Col md={6}>
                                <h6 className="text-muted">Giao đến</h6>
                                <strong>{order.shippingAddress.fullName}</strong> · {order.shippingAddress.phone}
                                <div className="small">
                                    {order.shippingAddress.street}, {order.shippingAddress.state ? `${order.shippingAddress.state}, ` : ''}
                                    {order.shippingAddress.city}, {order.shippingAddress.country}
                                </div>
                            </Col>
                            <Col md={6}>
                                <h6 className="text-muted">Thanh toán</h6>
                                <div>{PAYMENT_METHOD[order.paymentMethod]}</div>
                                <Badge bg={payStatus.variant}>{payStatus.label}</Badge>
                                {order.payments?.[0]?.transactionId && <div className="small text-muted">Mã GD: {order.payments[0].transactionId}</div>}
                            </Col>
                        </Row>

                        <ListGroup variant="flush">
                            {order.items.map((i) => (
                                <ListGroup.Item key={i._id} className="d-flex gap-2 align-items-center px-0">
                                    <Image src={imageUrl(i.image)} className="thumb-sm" />
                                    <div className="flex-grow-1">
                                        {i.title}
                                        <div className="small text-muted">
                                            {formatPrice(i.unitPrice)} × {i.quantity}
                                        </div>
                                    </div>
                                    <strong>{formatPrice(i.unitPrice * i.quantity)}</strong>
                                </ListGroup.Item>
                            ))}
                        </ListGroup>

                        <div className="ms-auto mt-3" style={{ maxWidth: 320 }}>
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
                            <div className="d-flex justify-content-between fs-5 border-top mt-2 pt-2">
                                <strong>Tổng cộng</strong>
                                <strong className="text-danger">{formatPrice(order.totalPrice)}</strong>
                            </div>
                        </div>
                    </Card.Body>
                </Card>

                <div className="d-flex gap-2 justify-content-center mt-3 flex-wrap">
                    <Link to={`/orders/${order._id}`} className="btn btn-outline-primary">
                        Xem chi tiết đơn hàng
                    </Link>
                    <Link to="/" className="btn btn-primary">
                        Tiếp tục mua sắm
                    </Link>
                </div>
            </Col>
        </Row>
    );
}
