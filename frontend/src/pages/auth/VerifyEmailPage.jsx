/**
 * THÀNH VIÊN 1 - CƯỜNG | FR02 - Trang xác nhận email
 * Người dùng bấm link trong email -> mở /verify-email?token=... -> trang tự gọi API xác nhận.
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Button, Col, Form, Row } from 'react-bootstrap';
import { authApi } from '../../api/auth';
import Loading from '../../components/Loading';

export default function VerifyEmailPage() {
    const [params] = useSearchParams();
    const token = params.get('token');
    const [status, setStatus] = useState('loading'); // loading | success | error
    const [message, setMessage] = useState('');
    const [email, setEmail] = useState('');
    const [resendMsg, setResendMsg] = useState(null);
    const calledRef = useRef(false); // React StrictMode gọi effect 2 lần -> chặn gọi API lần 2 (token chỉ dùng 1 lần)

    useEffect(() => {
        if (calledRef.current) return;
        calledRef.current = true;
        if (!token) {
            setStatus('error');
            setMessage('Thiếu token xác nhận');
            return;
        }
        authApi
            .verifyEmail(token)
            .then((res) => {
                setStatus('success');
                setMessage(res.message);
            })
            .catch((err) => {
                setStatus('error');
                setMessage(err.message);
            });
    }, [token]);

    const onResend = async (e) => {
        e.preventDefault();
        try {
            const res = await authApi.resendVerification(email);
            setResendMsg({ variant: 'info', text: res.message, url: res.devVerifyUrl });
        } catch (err) {
            setResendMsg({ variant: 'danger', text: err.message });
        }
    };

    if (status === 'loading') return <Loading text="Đang xác nhận email..." />;

    return (
        <Row className="justify-content-center">
            <Col md={8} lg={6}>
                <Alert variant={status === 'success' ? 'success' : 'danger'}>{message}</Alert>
                {status === 'success' ? (
                    <Link to="/login" className="btn btn-primary">
                        Đăng nhập ngay
                    </Link>
                ) : (
                    <Form onSubmit={onResend} className="d-flex gap-2 flex-wrap">
                        <Form.Control type="email" placeholder="Nhập email để gửi lại link" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ maxWidth: 320 }} />
                        <Button type="submit" variant="outline-primary">
                            Gửi lại link
                        </Button>
                    </Form>
                )}
                {resendMsg && (
                    <Alert variant={resendMsg.variant} className="mt-3">
                        {resendMsg.text}
                        {resendMsg.url && (
                            <div className="small mt-1">
                                (dev) <a href={resendMsg.url}>Link xác nhận</a>
                            </div>
                        )}
                    </Alert>
                )}
            </Col>
        </Row>
    );
}
