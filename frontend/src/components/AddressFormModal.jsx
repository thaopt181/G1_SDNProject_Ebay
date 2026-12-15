/**
 * THÀNH VIÊN 3 - HOÀNG MINH | FR21, FR22 - Form thêm / sửa địa chỉ (dạng modal)
 * Dùng ở trang Địa chỉ và trang Checkout (TV4 thêm nhanh địa chỉ khi đặt hàng).
 */
import { useEffect, useState } from 'react';
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap';
import { addressApi } from '../api/cart';

const EMPTY = { fullName: '', phone: '', street: '', city: '', state: '', country: 'Vietnam', isDefault: false };

export default function AddressFormModal({ show, address, onHide, onSaved }) {
    const [form, setForm] = useState(EMPTY);
    const [error, setError] = useState(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setForm(address ? { ...EMPTY, ...address } : EMPTY);
        setError(null);
    }, [address, show]);

    const onChange = (e) => {
        const { name, value, type, checked } = e.target;
        setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        try {
            const payload = { fullName: form.fullName, phone: form.phone, street: form.street, city: form.city, state: form.state, country: form.country, isDefault: form.isDefault };
            const res = address ? await addressApi.update(address._id, payload) : await addressApi.create(payload);
            onSaved(res.data);
        } catch (err) {
            const details = (err.data?.errors || []).map((x) => x.message).join(', ');
            setError(details ? `${err.message}: ${details}` : err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal show={show} onHide={onHide} centered>
            <Form onSubmit={onSubmit}>
                <Modal.Header closeButton>
                    <Modal.Title>{address ? 'Sửa địa chỉ' : 'Thêm địa chỉ mới'}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {error && <Alert variant="danger">{error}</Alert>}
                    <Row className="g-2">
                        <Col sm={6}>
                            <Form.Label>Họ tên người nhận *</Form.Label>
                            <Form.Control name="fullName" value={form.fullName} onChange={onChange} required />
                        </Col>
                        <Col sm={6}>
                            <Form.Label>Số điện thoại *</Form.Label>
                            <Form.Control name="phone" value={form.phone} onChange={onChange} required />
                        </Col>
                        <Col xs={12}>
                            <Form.Label>Địa chỉ (số nhà, đường) *</Form.Label>
                            <Form.Control name="street" value={form.street} onChange={onChange} required />
                        </Col>
                        <Col sm={4}>
                            <Form.Label>Tỉnh / Thành phố *</Form.Label>
                            <Form.Control name="city" value={form.city} onChange={onChange} required />
                        </Col>
                        <Col sm={4}>
                            <Form.Label>Quận / Huyện</Form.Label>
                            <Form.Control name="state" value={form.state} onChange={onChange} />
                        </Col>
                        <Col sm={4}>
                            <Form.Label>Quốc gia</Form.Label>
                            <Form.Control name="country" value={form.country} onChange={onChange} />
                        </Col>
                        {!address?.isDefault && (
                            <Col xs={12}>
                                <Form.Check name="isDefault" checked={form.isDefault} onChange={onChange} label="Đặt làm địa chỉ mặc định" className="mt-2" />
                            </Col>
                        )}
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide}>
                        Huỷ
                    </Button>
                    <Button type="submit" disabled={saving}>
                        {saving ? 'Đang lưu...' : 'Lưu địa chỉ'}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
}
