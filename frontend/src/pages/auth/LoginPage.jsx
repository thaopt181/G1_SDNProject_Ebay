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
        <Row className="justify-content-center">
            <Col md={8} lg={5}>
                <Card className="shadow-sm">
                    <Card.Body className="p-4">
                        <h3 className="mb-3">Đăng nhập</h3>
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
                            <Button type="submit" className="w-100" disabled={submitting}>
                                {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
                            </Button>
                        </Form>
                        <div className="text-center mt-3 small">
                            Chưa có tài khoản? <Link to="/register">Đăng ký</Link>
                        </div>
                    </Card.Body>
                </Card>
            </Col>
        </Row>
    );
}
