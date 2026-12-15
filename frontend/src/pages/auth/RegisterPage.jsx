/**
 * THÀNH VIÊN 1 - CƯỜNG | FR01 - Trang đăng ký (email + mật khẩu)
 * Đăng ký xong -> backend gửi email xác nhận (FR02). Khi dev chưa cấu hình SMTP, backend trả devVerifyUrl để bấm thử.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { authApi } from '../../api/auth';

export default function RegisterPage() {
    const [form, setForm] = useState({ email: '', username: '', password: '', confirmPassword: '' });
    const [error, setError] = useState(null);
    const [fieldErrors, setFieldErrors] = useState({});
    const [success, setSuccess] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const onSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setFieldErrors({});

        // Kiểm tra nhanh phía client (backend vẫn kiểm tra lại)
        if (form.password !== form.confirmPassword) {
            setFieldErrors({ confirmPassword: 'Mật khẩu xác nhận không khớp' });
            return;
        }

        setSubmitting(true);
        try {
            const payload = { ...form };
            if (!payload.username) delete payload.username;
            const res = await authApi.register(payload);
            setSuccess(res);
        } catch (err) {
            setError(err.message);
            // Hiện lỗi dưới từng ô input nếu backend trả danh sách lỗi theo field
            const errs = {};
            (err.data?.errors || []).forEach((x) => {
                if (x.field) errs[x.field] = x.message;
            });
            setFieldErrors(errs);
        } finally {
            setSubmitting(false);
        }
    };

    if (success) {
        return (
            <Row className="justify-content-center">
                <Col md={8} lg={6}>
                    <Alert variant="success">
                        <Alert.Heading>Đăng ký thành công!</Alert.Heading>
                        <p className="mb-2">{success.message}</p>
                        {success.devVerifyUrl && (
                            <p className="mb-0 small">
                                (Môi trường dev - chưa cấu hình email) Link xác nhận:{' '}
                                <a href={success.devVerifyUrl}>Bấm để xác nhận email</a>
                            </p>
                        )}
                    </Alert>
                    <Link to="/login">Đến trang đăng nhập</Link>
                </Col>
            </Row>
        );
    }

    return (
        <Row className="justify-content-center">
            <Col md={8} lg={5}>
                <Card className="shadow-sm">
                    <Card.Body className="p-4">
                        <h3 className="mb-3">Tạo tài khoản</h3>
                        {error && <Alert variant="danger">{error}</Alert>}
                        <Form onSubmit={onSubmit} noValidate>
                            <Form.Group className="mb-3">
                                <Form.Label>Email *</Form.Label>
                                <Form.Control type="email" name="email" value={form.email} onChange={onChange} isInvalid={!!fieldErrors.email} required />
                                <Form.Control.Feedback type="invalid">{fieldErrors.email}</Form.Control.Feedback>
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Tên đăng nhập (không bắt buộc)</Form.Label>
                                <Form.Control name="username" value={form.username} onChange={onChange} isInvalid={!!fieldErrors.username} placeholder="Tự tạo từ email nếu bỏ trống" />
                                <Form.Control.Feedback type="invalid">{fieldErrors.username}</Form.Control.Feedback>
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Mật khẩu * (tối thiểu 6 ký tự)</Form.Label>
                                <Form.Control type="password" name="password" value={form.password} onChange={onChange} isInvalid={!!fieldErrors.password} required minLength={6} />
                                <Form.Control.Feedback type="invalid">{fieldErrors.password}</Form.Control.Feedback>
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Nhập lại mật khẩu *</Form.Label>
                                <Form.Control type="password" name="confirmPassword" value={form.confirmPassword} onChange={onChange} isInvalid={!!fieldErrors.confirmPassword} required />
                                <Form.Control.Feedback type="invalid">{fieldErrors.confirmPassword}</Form.Control.Feedback>
                            </Form.Group>
                            <Button type="submit" className="w-100" disabled={submitting}>
                                {submitting ? 'Đang đăng ký...' : 'Đăng ký'}
                            </Button>
                        </Form>
                        <div className="text-center mt-3 small">
                            Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
                        </div>
                    </Card.Body>
                </Card>
            </Col>
        </Row>
    );
}
