/**
 * THÀNH VIÊN 4 - HIẾU | FR29 - Trang thanh toán PayPal GIẢ LẬP (sandbox)
 * Mô phỏng bước người dùng đăng nhập PayPal và bấm "Pay Now" / "Cancel".
 * Không gửi dữ liệu thật đi đâu, chỉ gọi POST /api/payments/paypal/:id/confirm của hệ thống mình.
 */
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Card, Col, Form, Row, Spinner } from 'react-bootstrap';
import { paymentApi } from '../../api/orders';
import { useAuth } from '../../context/AuthContext';
import Loading from '../../components/Loading';
import { formatPrice } from '../../utils/format';

export default function PaypalMockPage() {
    const { paymentId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [payment, setPayment] = useState(null);
    const [email, setEmail] = useState(user?.email || '');
    const [error, setError] = useState(null);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        paymentApi
            .getById(paymentId)
            .then((res) => setPayment(res.data))
            .catch((err) => setError(err.message));
    }, [paymentId]);

    const confirm = async (action) => {
        setProcessing(true);
        setError(null);
        try {
            await new Promise((r) => setTimeout(r, 600)); // giả lập thời gian xử lý của cổng thanh toán
            const res = await paymentApi.confirmPaypal(paymentId, action, email);
            navigate(`/order-success/${res.data.order._id}`, { replace: true });
        } catch (err) {
            setError(err.message);
            setProcessing(false);
        }
    };

    if (error && !payment) return <Alert variant="danger">{error}</Alert>;
    if (!payment) return <Loading />;

    const alreadyDone = payment.status !== 'pending';

    return (
        <Row className="justify-content-center">
            <Col md={8} lg={5}>
                <Card className="shadow border-0">
                    <Card.Header className="text-white text-center py-3" style={{ background: '#003087' }}>
                        <div className="fs-4 fw-bold">Cổng thanh toán PayPal (Giả lập)</div>
                        <small>Môi trường thử nghiệm - không trừ tiền thật</small>
                    </Card.Header>
                    <Card.Body className="p-4">
                        {error && <Alert variant="danger">{error}</Alert>}
                        <div className="text-center mb-4">
                            <div className="text-muted">Số tiền thanh toán</div>
                            <div className="display-6 fw-bold">{formatPrice(payment.amount)}</div>
                            <small className="text-muted">Đơn hàng #{String(payment.orderId?._id || payment.orderId).slice(-8).toUpperCase()}</small>
                        </div>
                        {alreadyDone ? (
                            <Alert variant="info">Giao dịch này đã được xử lý ({payment.status}).</Alert>
                        ) : (
                            <>
                                <Form.Group className="mb-3">
                                    <Form.Label>Email tài khoản PayPal (sandbox)</Form.Label>
                                    <Form.Control type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                                </Form.Group>
                                <Button className="w-100 mb-2" size="lg" style={{ background: '#ffc439', borderColor: '#ffc439', color: '#111' }} disabled={processing} onClick={() => confirm('approve')}>
                                    {processing ? <Spinner size="sm" /> : 'Thanh toán ngay'}
                                </Button>
                                <Button variant="link" className="w-100 text-muted" disabled={processing} onClick={() => confirm('cancel')}>
                                    Huỷ và quay lại cửa hàng
                                </Button>
                            </>
                        )}
                    </Card.Body>
                </Card>
            </Col>
        </Row>
    );
}
