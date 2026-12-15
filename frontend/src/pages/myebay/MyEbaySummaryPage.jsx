/**
 * Trang Tổng quan My eBay (tham khảo Summary.jsx của Ebay_Buyer_Style2) - 100% Tiếng Việt
 */
import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Image, ListGroup, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { orderApi, returnApi } from '../../api/orders';
import { auctionApi, notificationApi } from '../../api/engagement';
import Loading from '../../components/Loading';
import ProductCard from '../../components/ProductCard';
import { formatDate, formatPrice, getRecentlyViewed, imageUrl, onImgError, ORDER_STATUS } from '../../utils/format';

export default function MyEbaySummaryPage() {
    const { user } = useAuth();
    const { count: wishlistCount } = useWishlist();
    const [ordersData, setOrdersData] = useState(null);
    const [returnsCount, setReturnsCount] = useState(0);
    const [bidsCount, setBidsCount] = useState(0);
    const [notifs, setNotifs] = useState([]);
    const [recentViewed, setRecentViewed] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        setRecentViewed(getRecentlyViewed());
        Promise.all([
            orderApi.myOrders({ limit: 5 }),
            returnApi.list().catch(() => ({ data: { items: [] } })),
            auctionApi.myBids().catch(() => ({ data: { items: [] } })),
            notificationApi.list({ limit: 4 }).catch(() => ({ data: { items: [] } })),
        ])
            .then(([ordRes, retRes, bidRes, notifRes]) => {
                setOrdersData(ordRes.data);
                setReturnsCount(retRes.data?.items?.length || 0);
                setBidsCount(bidRes.data?.items?.length || 0);
                setNotifs(notifRes.data?.items || []);
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <Loading />;
    if (error) return <Alert variant="danger">{error}</Alert>;

    const counts = ordersData?.counts || {};
    const recentOrders = ordersData?.items || [];

    return (
        <div className="d-flex flex-column gap-4">
            <Card className="border-0 shadow-sm bg-light">
                <Card.Body className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                    <div>
                        <h3 className="mb-1">Xin chào, {user?.fullName || user?.username}!</h3>
                        <p className="text-muted mb-0">Theo dõi nhanh đơn hàng, phiên đấu giá, danh sách yêu thích và thông báo của bạn.</p>
                    </div>
                    <Link to="/products" className="btn btn-primary rounded-pill px-4">
                        Tiếp tục mua sắm
                    </Link>
                </Card.Body>
            </Card>

            {/* Thống kê nhanh */}
            <Row xs={2} md={4} className="g-3">
                <Col>
                    <Card as={Link} to="/orders" className="text-decoration-none border shadow-sm h-100">
                        <Card.Body>
                            <div className="text-muted small">Tổng đơn hàng</div>
                            <div className="fs-3 fw-bold text-dark">{counts.all || 0}</div>
                            <div className="small text-primary">Đang giao: {counts.shipping || 0}</div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col>
                    <Card as={Link} to="/my-ebay/bids" className="text-decoration-none border shadow-sm h-100">
                        <Card.Body>
                            <div className="text-muted small">Đấu giá tham gia</div>
                            <div className="fs-3 fw-bold text-dark">{bidsCount}</div>
                            <div className="small text-primary">Xem phiên đấu giá</div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col>
                    <Card as={Link} to="/wishlist" className="text-decoration-none border shadow-sm h-100">
                        <Card.Body>
                            <div className="text-muted small">Đang theo dõi</div>
                            <div className="fs-3 fw-bold text-dark">{wishlistCount}</div>
                            <div className="small text-primary">Mở danh sách</div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col>
                    <Card as={Link} to="/returns" className="text-decoration-none border shadow-sm h-100">
                        <Card.Body>
                            <div className="text-muted small">Yêu cầu hoàn trả</div>
                            <div className="fs-3 fw-bold text-dark">{returnsCount}</div>
                            <div className="small text-primary">Xem trạng thái</div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Đơn hàng gần đây */}
            <Card className="border shadow-sm">
                <Card.Header className="bg-white d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">Đơn hàng gần đây</h5>
                    <Link to="/orders" className="small text-decoration-none">
                        Xem tất cả →
                    </Link>
                </Card.Header>
                {recentOrders.length === 0 ? (
                    <Card.Body className="text-center text-muted py-4">
                        Bạn chưa có đơn hàng nào. <Link to="/products">Mua sắm ngay</Link>
                    </Card.Body>
                ) : (
                    <ListGroup variant="flush">
                        {recentOrders.slice(0, 4).map((o) => (
                            <ListGroup.Item key={o._id} className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <div className="d-flex align-items-center gap-3">
                                    <Image src={imageUrl(o.firstItem?.image)} className="thumb-sm" onError={onImgError} />
                                    <div>
                                        <div className="fw-semibold">{o.firstItem?.title || `Đơn #${o.orderCode}`}</div>
                                        <small className="text-muted">
                                            #{o.orderCode} · {formatDate(o.createdAt)} · {o.totalQuantity} sản phẩm
                                        </small>
                                    </div>
                                </div>
                                <div className="d-flex align-items-center gap-3">
                                    <Badge bg={ORDER_STATUS[o.status]?.variant || 'secondary'}>
                                        {ORDER_STATUS[o.status]?.label || o.status}
                                    </Badge>
                                    <strong className="text-danger">{formatPrice(o.totalPrice)}</strong>
                                    <Link to={`/orders/${o._id}`} className="btn btn-sm btn-outline-primary">
                                        Chi tiết
                                    </Link>
                                </div>
                            </ListGroup.Item>
                        ))}
                    </ListGroup>
                )}
            </Card>

            {/* Hoạt động & Thông báo gần đây */}
            <Card className="border shadow-sm">
                <Card.Header className="bg-white d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">Thông báo &amp; Hoạt động gần đây</h5>
                    <Link to="/notifications" className="small text-decoration-none">
                        Xem tất cả →
                    </Link>
                </Card.Header>
                {notifs.length === 0 ? (
                    <Card.Body className="text-muted small">Chưa có hoạt động nào gần đây.</Card.Body>
                ) : (
                    <ListGroup variant="flush">
                        {notifs.map((n) => (
                            <ListGroup.Item key={n._id} className="d-flex justify-content-between align-items-start gap-2">
                                <div>
                                    <div className={n.isRead ? '' : 'fw-bold'}>{n.title}</div>
                                    {n.message && <div className="small text-muted">{n.message}</div>}
                                </div>
                                <small className="text-muted text-nowrap">{formatDate(n.createdAt)}</small>
                            </ListGroup.Item>
                        ))}
                    </ListGroup>
                )}
            </Card>

            {/* Sản phẩm đã xem gần đây */}
            {recentViewed.length > 0 && (
                <Card className="border shadow-sm">
                    <Card.Header className="bg-white">
                        <h5 className="mb-0">Sản phẩm bạn vừa xem</h5>
                    </Card.Header>
                    <Card.Body>
                        <Row xs={2} md={4} className="g-3">
                            {recentViewed.slice(0, 4).map((p) => (
                                <Col key={p._id}>
                                    <ProductCard product={p} />
                                </Col>
                            ))}
                        </Row>
                    </Card.Body>
                </Card>
            )}
        </div>
    );
}
