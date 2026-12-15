/**
 * THÀNH VIÊN 1 - CƯỜNG | FR06 - Trang đổi mật khẩu
 */
import { useState } from 'react';
import { Alert, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { authApi } from '../../api/auth';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

export default function ChangePasswordPage() {
    const [form, setForm] = useState(EMPTY);
    const [alert, setAlert] = useState(null);
    const [saving, setSaving] = useState(false);

    const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const onSubmit = async (e) => {
        e.preventDefault();
        if (form.newPassword !== form.confirmPassword) {
            setAlert({ variant: 'danger', text: 'Mật khẩu xác nhận không khớp' });
            return;
        }
        setSaving(true);
        try {
            const res = await authApi.changePassword(form);
            setAlert({ variant: 'success', text: res.message });
            setForm(EMPTY);
        } catch (err) {
            setAlert({ variant: 'danger', text: err.message });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Row className="justify-content-center">
            <Col md={8} lg={5}>
                <Card className="shadow-sm">
                    <Card.Body className="p-4">
                        <h3 className="mb-3">Đổi mật khẩu</h3>
                        {alert && <Alert variant={alert.variant}>{alert.text}</Alert>}
                        <Form onSubmit={onSubmit}>
                            <Form.Group className="mb-3">
                                <Form.Label>Mật khẩu hiện tại</Form.Label>
                                <Form.Control type="password" name="currentPassword" value={form.currentPassword} onChange={onChange} required />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Mật khẩu mới (tối thiểu 6 ký tự)</Form.Label>
                                <Form.Control type="password" name="newPassword" value={form.newPassword} onChange={onChange} required minLength={6} />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Nhập lại mật khẩu mới</Form.Label>
                                <Form.Control type="password" name="confirmPassword" value={form.confirmPassword} onChange={onChange} required />
                            </Form.Group>
                            <Button type="submit" className="w-100" disabled={saving}>
                                {saving ? 'Đang lưu...' : 'Đổi mật khẩu'}
                            </Button>
                        </Form>
                    </Card.Body>
                </Card>
            </Col>
        </Row>
    );
}
