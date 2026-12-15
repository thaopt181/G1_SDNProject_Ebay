/**
 * Trang Danh sách theo dõi / Yêu thích (tham khảo Ebay_Buyer_V2 wishlist/page.js) - 100% Tiếng Việt
 */
import { useState } from 'react';
import { Alert, Badge, Button, Card, Col, Image, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import Icon from '../../components/Icon';
import { categoryLabel, formatCountdown, formatPrice, imageUrl, onImgError } from '../../utils/format';

export default function WishlistPage() {
    const { items, removeItem } = useWishlist();
    const { addItem } = useCart();
    const [msg, setMsg] = useState(null);

    const onAddCart = async (product) => {
        setMsg(null);
        try {
            const text = await addItem(product, 1);
            setMsg({ variant: 'success', text });
        } catch (err) {
            setMsg({ variant: 'danger', text: err.message });
        }
    };

    return (
        <div>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                    <h3 className="mb-1">Danh sách theo dõi ({items.length})</h3>
                    <p className="text-muted small mb-0">Lưu lại các sản phẩm bạn quan tâm để theo dõi giá và mua khi sẵn sàng.</p>
                </div>
                <Link to="/products" className="btn btn-outline-primary btn-sm">
                    Khám phá thêm
                </Link>
            </div>

            {msg && (
                <Alert variant={msg.variant} dismissible onClose={() => setMsg(null)}>
                    {msg.text}
                </Alert>
            )}

            {items.length === 0 ? (
                <Card className="border text-center py-5">
                    <Card.Body>
                        <Icon name="heart" size={40} className="text-muted mb-2" />
                        <h5>Danh sách theo dõi đang trống</h5>
                        <p className="text-muted">Bấm biểu tượng trái tim trên sản phẩm bất kỳ để lưu vào đây.</p>
                        <Link to="/products" className="btn btn-primary rounded-pill px-4">
                            Mua sắm ngay
                        </Link>
                    </Card.Body>
                </Card>
            ) : (
                <div className="d-flex flex-column gap-3">
                    {items.map((product) => {
                        const isAuction = !!product.isAuction;
                        const displayPrice = isAuction ? product.currentBid ?? product.startingPrice ?? product.price : product.price;
                        return (
                            <Card key={product._id} className="border shadow-sm">
                                <Card.Body>
                                    <Row className="g-3 align-items-center">
                                        <Col xs={4} sm={3} md={2}>
                                            <Link to={`/products/${product._id}`}>
                                                <Image src={imageUrl(product.images?.[0])} alt={product.title} className="thumb rounded border" onError={onImgError} />
                                            </Link>
                                        </Col>
                                        <Col xs={8} sm={9} md={7}>
                                            <Link to={`/products/${product._id}`} className="fw-bold fs-6 text-decoration-none text-dark">
                                                {product.title}
                                            </Link>
                                            <div className="small text-muted mt-1">
                                                {product.categoryId?.name && <span>{categoryLabel(product.categoryId.name)} · </span>}
                                                {product.stock > 0 ? (
                                                    <span className="text-success fw-semibold">Còn {product.stock} sản phẩm</span>
                                                ) : (
                                                    <Badge bg="secondary">Hết hàng</Badge>
                                                )}
                                            </div>
                                            <div className="mt-2 d-flex align-items-center gap-2 flex-wrap">
                                                <span className="fs-5 fw-bold text-dark">{formatPrice(displayPrice)}</span>
                                                {isAuction && (
                                                    <Badge bg="dark">
                                                        Đấu giá · Còn {formatCountdown(product.auctionEndTime)}
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="small text-muted mt-1">
                                                {displayPrice >= 100 ? 'Miễn phí vận chuyển' : 'Phí ship $5 (Miễn phí cho đơn từ $100)'}
                                            </div>
                                        </Col>
                                        <Col md={3} className="d-flex flex-column gap-2">
                                            {isAuction ? (
                                                <Link to={`/products/${product._id}`} className="btn btn-primary btn-sm">
                                                    Tham gia đấu giá
                                                </Link>
                                            ) : (
                                                <Button
                                                    size="sm"
                                                    variant="primary"
                                                    disabled={product.stock <= 0}
                                                    onClick={() => onAddCart(product)}
                                                >
                                                    Thêm vào giỏ hàng
                                                </Button>
                                            )}
                                            <Button size="sm" variant="outline-danger" onClick={() => removeItem(product._id)}>
                                                Bỏ theo dõi
                                            </Button>
                                        </Col>
                                    </Row>
                                </Card.Body>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
