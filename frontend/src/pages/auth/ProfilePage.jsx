/**
 * THÀNH VIÊN 1 - CƯỜNG | FR05 - Trang thông tin cá nhân
 * Cập nhật họ tên, số điện thoại, username, ảnh đại diện (upload file - multipart/form-data).
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Card, Col, Form, Image, Row } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/auth';

export default function ProfilePage() {
    const { user, setUser } = useAuth();
    const [form, setForm] = useState({ fullName: '', phone: '', username: '' });
    const [avatarFile, setAvatarFile] = useState(null);
    const [preview, setPreview] = useState('');
    const [alert, setAlert] = useState(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (user) setForm({ fullName: user.fullName || '', phone: user.phone || '', username: user.username || '' });
    }, [user]);

    // Xem trước ảnh vừa chọn
    useEffect(() => {
        if (!avatarFile) return undefined;
        const url = URL.createObjectURL(avatarFile);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [avatarFile]);

    const onSubmit = async (e) => {
        e.preventDefault();
        setAlert(null);
        setSaving(true);
        try {
            const formData = new FormData();
            Object.entries(form).forEach(([key, value]) => formData.append(key, value));
            if (avatarFile) formData.append('avatar', avatarFile);
            const res = await authApi.updateProfile(formData);
            setUser(res.data);
            setAvatarFile(null);
            setAlert({ variant: 'success', text: res.message });
        } catch (err) {
            const details = (err.data?.errors || []).map((x) => x.message).join(', ');
            setAlert({ variant: 'danger', text: details ? `${err.message}: ${details}` : err.message });
        } finally {
            setSaving(false);
        }
    };

    const avatarSrc = preview || user?.avatarURL || `https://placehold.co/160x160?text=${encodeURIComponent(user?.username?.[0] || 'U')}`;

    return (
        <Row className="justify-content-center">
            <Col lg={8}>
                <Card className="shadow-sm">
                    <Card.Body className="p-4">
                        <h3 className="mb-4">Thông tin cá nhân</h3>
                        {alert && <Alert variant={alert.variant}>{alert.text}</Alert>}
                        <Form onSubmit={onSubmit}>
                            <Row className="g-4">
                                <Col md={4} className="text-center">
                                    <Image src={avatarSrc} roundedCircle width={140} height={140} style={{ objectFit: 'cover' }} className="border mb-2" />
                                    <Form.Control type="file" accept="image/*" size="sm" onChange={(e) => setAvatarFile(e.target.files[0] || null)} />
                                    <Form.Text>JPG/PNG/WEBP, tối đa 2MB</Form.Text>
                                </Col>
                                <Col md={8}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Email</Form.Label>
                                        <Form.Control value={user?.email || ''} disabled />
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Tên đăng nhập</Form.Label>
                                        <Form.Control value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Họ và tên</Form.Label>
                                        <Form.Control value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Số điện thoại</Form.Label>
                                        <Form.Control value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                                    </Form.Group>
                                    <div className="d-flex gap-2 flex-wrap">
                                        <Button type="submit" disabled={saving}>
                                            {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                                        </Button>
                                        <Link to="/change-password" className="btn btn-outline-secondary">
                                            Đổi mật khẩu
                                        </Link>
                                    </div>
                                </Col>
                            </Row>
                        </Form>
                    </Card.Body>
                </Card>
            </Col>
        </Row>
    );
}
