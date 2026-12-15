/**
 * THÀNH VIÊN 3 - HOÀNG MINH | FR21 - FR24 - Trang quản lý địa chỉ giao hàng
 * Thêm / sửa / xoá nhiều địa chỉ, chọn 1 địa chỉ mặc định.
 */
import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Row } from 'react-bootstrap';
import { addressApi } from '../../api/cart';
import AddressFormModal from '../../components/AddressFormModal';
import Loading from '../../components/Loading';

export default function AddressPage() {
    const [addresses, setAddresses] = useState(null);
    const [error, setError] = useState(null);
    const [modal, setModal] = useState({ show: false, address: null });

    const load = () =>
        addressApi
            .list()
            .then((res) => setAddresses(res.data))
            .catch((err) => setError(err.message));

    useEffect(() => {
        load();
    }, []);

    const run = async (action) => {
        setError(null);
        try {
            await action();
            await load();
        } catch (err) {
            setError(err.message);
        }
    };

    if (!addresses) return error ? <Alert variant="danger">{error}</Alert> : <Loading />;

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                <h3 className="mb-0">Địa chỉ giao hàng</h3>
                <Button onClick={() => setModal({ show: true, address: null })}>+ Thêm địa chỉ</Button>
            </div>
            {error && <Alert variant="danger">{error}</Alert>}
            {addresses.length === 0 && <Alert variant="light">Bạn chưa có địa chỉ nào.</Alert>}

            <Row xs={1} md={2} className="g-3">
                {addresses.map((a) => (
                    <Col key={a._id}>
                        <Card className={`h-100 shadow-sm ${a.isDefault ? 'border-primary' : 'border-0'}`}>
                            <Card.Body>
                                <div className="d-flex justify-content-between">
                                    <strong>{a.fullName}</strong>
                                    {a.isDefault && <Badge bg="primary">Mặc định</Badge>}
                                </div>
                                <div className="text-muted">{a.phone}</div>
                                <div>
                                    {a.street}, {a.state ? `${a.state}, ` : ''}
                                    {a.city}, {a.country}
                                </div>
                            </Card.Body>
                            <Card.Footer className="bg-white d-flex gap-2 flex-wrap">
                                <Button size="sm" variant="outline-primary" onClick={() => setModal({ show: true, address: a })}>
                                    Sửa
                                </Button>
                                {!a.isDefault && (
                                    <Button size="sm" variant="outline-success" onClick={() => run(() => addressApi.setDefault(a._id))}>
                                        Đặt mặc định
                                    </Button>
                                )}
                                <Button size="sm" variant="outline-danger" onClick={() => window.confirm('Xoá địa chỉ này?') && run(() => addressApi.remove(a._id))}>
                                    Xoá
                                </Button>
                            </Card.Footer>
                        </Card>
                    </Col>
                ))}
            </Row>

            <AddressFormModal
                show={modal.show}
                address={modal.address}
                onHide={() => setModal({ show: false, address: null })}
                onSaved={() => {
                    setModal({ show: false, address: null });
                    load();
                }}
            />
        </>
    );
}
