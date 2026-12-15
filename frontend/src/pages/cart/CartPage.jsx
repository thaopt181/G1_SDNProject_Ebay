/**
 * THÀNH VIÊN 3 - HOÀNG MINH | FR17, FR18, FR19 - Trang giỏ hàng
 * Hiển thị sản phẩm, số lượng, tạm tính; sửa số lượng; xoá sản phẩm.
 * Chưa đăng nhập vẫn xem/sửa được (giỏ local); bấm đặt hàng -> yêu cầu đăng nhập -> giỏ tự đồng bộ (FR20).
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, Card, Col, Image, ListGroup, Row } from 'react-bootstrap';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import QuantityInput from '../../components/QuantityInput';
import { formatPrice, imageUrl, onImgError } from '../../utils/format';

export default function CartPage() {
    const { cart, updateItem, removeItem, clearCart, syncWarnings, clearSyncWarnings } = useCart();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState(null);
    const [busyId, setBusyId] = useState(null);

    // Gọi thao tác giỏ hàng + hiện lỗi (vd: vượt tồn kho)
    const run = async (id, action) => {
        setError(null);
        setBusyId(id);
        try {
            await action();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyId(null);
        }
    };

    if (cart.items.length === 0) {
        return (
            <div className="text-center py-5">
                <h4>Giỏ hàng của bạn đang trống</h4>
                <Link to="/" className="btn btn-primary mt-2">
                    Tiếp tục mua sắm
                </Link>
            </div>
        );
    }

    return (
        <>
            <h3 className="mb-3">Giỏ hàng ({cart.totalQuantity} sản phẩm)</h3>
            {syncWarnings.length > 0 && (
                <Alert variant="warning" dismissible onClose={clearSyncWarnings}>
                    Giỏ hàng đã được đồng bộ, một số sản phẩm được điều chỉnh:
                    <ul className="mb-0">
                        {syncWarnings.map((w) => (
                            <li key={w}>{w}</li>
                        ))}
                    </ul>
                </Alert>
            )}
            {error && (
                <Alert variant="danger" dismissible onClose={() => setError(null)}>
                    {error}
                </Alert>
            )}

            <Row className="g-3">
                <Col lg={8}>
                    <ListGroup className="shadow-sm">
                        {cart.items.map((item) => (
                            <ListGroup.Item key={item._id} className="py-3">
                                <Row className="align-items-center g-2">
                                    <Col xs={3} md={2}>
                                        <Link to={`/products/${item.productId}`}>
                                            <Image src={imageUrl(item.image)} className="thumb rounded" onError={onImgError} />
                                        </Link>
                                    </Col>
                                    <Col xs={9} md={5}>
                                        <Link to={`/products/${item.productId}`} className="text-dark text-decoration-none fw-semibold">
                                            {item.title}
                                        </Link>
                                        <div className="text-muted small">{formatPrice(item.price)} / sản phẩm</div>
                                        {item.issue && <div className="text-danger small">⚠ {item.issue}</div>}
                                    </Col>
                                    <Col xs={6} md={3}>
                                        <QuantityInput
                                            value={item.quantity}
                                            max={Math.max(item.stock || 99, item.quantity)}
                                            disabled={busyId === item._id}
                                            onChange={(q) => run(item._id, () => updateItem(item._id, q))}
                                        />
                                    </Col>
                                    <Col xs={6} md={2} className="text-end">
                                        <div className="fw-bold">{formatPrice(item.lineTotal)}</div>
                                        <Button variant="link" size="sm" className="text-danger p-0" onClick={() => run(item._id, () => removeItem(item._id))}>
                                            Xoá
                                        </Button>
                                    </Col>
                                </Row>
                            </ListGroup.Item>
                        ))}
                    </ListGroup>
                    <Button variant="outline-danger" size="sm" className="mt-2" onClick={() => window.confirm('Xoá toàn bộ giỏ hàng?') && run('all', clearCart)}>
                        Xoá toàn bộ giỏ hàng
                    </Button>
                </Col>

                <Col lg={4}>
                    <Card className="shadow-sm border-0">
                        <Card.Body>
                            <div className="d-flex justify-content-between mb-2">
                                <span>Tạm tính</span>
                                <strong>{formatPrice(cart.subtotal)}</strong>
                            </div>
                            <div className="text-muted small mb-3">Phí giao hàng và mã giảm giá được tính ở bước đặt hàng.</div>
                            {cart.hasIssues && <Alert variant="warning" className="small py-2">Vui lòng điều chỉnh các sản phẩm có cảnh báo trước khi đặt hàng.</Alert>}
                            <Button className="w-100" size="lg" disabled={cart.hasIssues} onClick={() => navigate('/checkout')}>
                                {user ? 'Tiến hành đặt hàng' : 'Đăng nhập để đặt hàng'}
                            </Button>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </>
    );
}
