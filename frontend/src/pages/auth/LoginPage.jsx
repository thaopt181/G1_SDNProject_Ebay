/**
 * THÀNH VIÊN 1 - CƯỜNG | FR03 - Trang đăng nhập
 * Đăng nhập xong quay về trang người dùng đang muốn vào (state.from) hoặc trang chủ.
 * Nếu tài khoản chưa xác nhận email -> hiện nút gửi lại email xác nhận.
 */
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/auth';

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [form, setForm] = useState({ email: '', password: '' });
    const [error, setError] = useState(null);
    const [notVerified, setNotVerified] = useState(false);
    const [info, setInfo] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const onSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setInfo(null);
        setNotVerified(false);
        setSubmitting(true);
        try {
            await login(form.email, form.password);
            navigate(location.state?.from || '/', { replace: true });
        } catch (err) {
            setError(err.message);
            setNotVerified(err.data?.errors?.[0]?.code === 'EMAIL_NOT_VERIFIED');
        } finally {
            setSubmitting(false);
        }
    };

    const onResend = async () => {
        const res = await authApi.resendVerification(form.email);
        setInfo({ text: res.message, url: res.devVerifyUrl });
    };

    return (
        <Row className="login-page justify-content-center align-items-stretch g-0">
            <Col lg={6} className="login-promo d-none d-lg-flex">
                <div><span className="eyebrow">CHÀO MỪNG TRỞ LẠI</span><h1>Mua sắm tiếp, không bỏ lỡ món đồ bạn yêu thích.</h1><p>Đăng nhập để quản lý giỏ hàng, theo dõi đơn mua và nhận những ưu đãi dành riêng cho bạn.</p></div>
            </Col>
            <Col md={8} lg={5} className="login-form-col">
                <Card className="login-card border-0">
                    <Card.Body className="p-4">
                        <div className="mb-4"><h2 className="mb-1">Đăng nhập tài khoản Người mua</h2><p className="text-muted">Rất vui được gặp lại bạn.</p></div>
                        {error && (
                            <Alert variant="danger">
                                {error}
                                {notVerified && (
                                    <div className="mt-2">
                                        <Button size="sm" variant="outline-danger" onClick={onResend}>
                                            Gửi lại email xác nhận
                                        </Button>
                                    </div>
                                )}
                            </Alert>
                        )}
                        {info && (
                            <Alert variant="info">
                                {info.text}
                                {info.url && (
                                    <div className="small">
                                        (dev) <a href={info.url}>Link xác nhận</a>
                                    </div>
                                )}
                            </Alert>
                        )}
                        <Form onSubmit={onSubmit}>
                            <Form.Group className="mb-3">
                                <Form.Label>Email</Form.Label>
                                <Form.Control type="email" name="email" value={form.email} onChange={onChange} required autoFocus />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Mật khẩu</Form.Label>
                                <Form.Control type="password" name="password" value={form.password} onChange={onChange} required />
                            </Form.Group>
                            <Button type="submit" className="w-100 ebay-primary-btn" disabled={submitting}>
                                {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
                            </Button>
                        </Form>
                        <div className="text-center mt-3 small">
                            Chưa có tài khoản? <Link to="/register">Đăng ký</Link>
                        </div>
                        <div className="demo-account mt-4"><strong>Tài khoản Buyer mẫu</strong><span>buyer@ebay.local / 123456</span></div>
                    </Card.Body>
                </Card>
            </Col>
        </Row>
    );
}
