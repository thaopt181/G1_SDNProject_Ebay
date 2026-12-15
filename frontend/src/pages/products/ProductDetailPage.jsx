/**
 * THÀNH VIÊN 2 - HÀ | FR14 - Trang chi tiết sản phẩm
 * TV3 (Minh) - FR16: chọn số lượng + thêm vào giỏ hàng / mua ngay
 * TV6 (Thảo) - FR15/FR41: khu vực đánh giá (ReviewSection)
 * Mở rộng: Wishlist, Đấu giá (Proxy Auto-bid + chốt thắng đấu giá), Best Offer (Trả giá)
 */
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Col, Form, Image, Modal, Row, Table } from 'react-bootstrap';
import { productApi } from '../../api/products';
import { auctionApi, offerApi } from '../../api/engagement';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import Loading from '../../components/Loading';
import StarRating from '../../components/StarRating';
import QuantityInput from '../../components/QuantityInput';
import ReviewSection from '../../components/ReviewSection';
import Icon from '../../components/Icon';
import { categoryLabel, formatCountdown, formatDate, formatPrice, getBidIncrement, imageUrl, onImgError, saveRecentlyViewed } from '../../utils/format';

export default function ProductDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { addItem } = useCart();
    const { hasItem, toggleItem } = useWishlist();

    const [product, setProduct] = useState(null);
    const [error, setError] = useState(null);
    const [activeImage, setActiveImage] = useState(0);
    const [quantity, setQuantity] = useState(1);
    const [cartMsg, setCartMsg] = useState(null);

    // State đấu giá proxy: giá buyer nhập luôn là giá tối đa ẩn.
    const [auctionInfo, setAuctionInfo] = useState(null);
    const [bidAmount, setBidAmount] = useState('');
    const [bidMsg, setBidMsg] = useState(null);
    const [bidding, setBidding] = useState(false);
    const [nowMs, setNowMs] = useState(Date.now());

    // State Best Offer
    const [showOfferModal, setShowOfferModal] = useState(false);
    const [offerForm, setOfferForm] = useState({ offerPrice: '', quantity: 1, message: '' });
    const [offerSubmitting, setOfferSubmitting] = useState(false);
    const [offerResult, setOfferResult] = useState(null);
    const [offerError, setOfferError] = useState('');

    const loadProduct = useCallback(() => {
        return productApi.getById(id).then((res) => {
            setProduct(res.data);
            saveRecentlyViewed(res.data);
            return res.data;
        });
    }, [id]);

    const loadBids = useCallback(() => {
        return auctionApi.bids(id).then((res) => setAuctionInfo(res.data)).catch(() => {});
    }, [id]);

    useEffect(() => {
        setProduct(null);
        setError(null);
        setActiveImage(0);
        setQuantity(1);
        setCartMsg(null);
        setBidMsg(null);
        setAuctionInfo(null);
        setOfferResult(null);
        setOfferError('');

        loadProduct()
            .then((p) => {
                if (p?.isAuction) loadBids();
            })
            .catch((err) => setError(err.message));
    }, [id, loadProduct, loadBids]);

    useEffect(() => {
        if (!product?.isAuction) return undefined;
        const timer = setInterval(() => setNowMs(Date.now()), 1000);
        return () => clearInterval(timer);
    }, [product?.isAuction]);

    const onAddToCart = async (buyNow = false) => {
        setCartMsg(null);
        try {
            const message = await addItem(product, quantity);
            if (buyNow) navigate('/cart');
            else setCartMsg({ variant: 'success', text: message });
        } catch (err) {
            setCartMsg({ variant: 'danger', text: err.message });
        }
    };

    const onToggleWatch = async () => {
        await toggleItem(product).catch(() => {});
    };

    const onPlaceBid = async (e) => {
        e.preventDefault();
        setBidMsg(null);
        if (!user) {
            navigate('/login', { state: { from: `/products/${id}` } });
            return;
        }
        setBidding(true);
        try {
            const res = await auctionApi.placeBid(id, Number(bidAmount));
            setBidMsg({ variant: res.outbidImmediately ? 'warning' : 'success', text: res.message });
            setBidAmount('');
            await Promise.all([loadProduct(), loadBids()]);
        } catch (err) {
            setBidMsg({ variant: 'danger', text: err.message });
        } finally {
            setBidding(false);
        }
    };

    const openOfferModal = () => {
        if (!user) {
            navigate('/login', { state: { from: `/products/${id}` } });
            return;
        }
        setOfferError('');
        setOfferResult(null);
        setOfferForm({ offerPrice: String(Math.round(product.price * 0.88 * 100) / 100), quantity, message: '' });
        setShowOfferModal(true);
    };

    const onSubmitOffer = async (e) => {
        e.preventDefault();
        setOfferError('');
        setOfferSubmitting(true);
        try {
            const res = await offerApi.create({
                productId: product._id,
                offerPrice: Number(offerForm.offerPrice),
                quantity: Number(offerForm.quantity),
                message: offerForm.message,
            });
            setOfferResult(res);
        } catch (err) {
            setOfferError(err.message);
        } finally {
            setOfferSubmitting(false);
        }
    };

    const onAcceptCounterFromModal = async () => {
        if (!offerResult?.data?._id) return;
        setOfferSubmitting(true);
        try {
            const res = await offerApi.acceptCounter(offerResult.data._id);
            setOfferResult(res);
        } catch (err) {
            setOfferError(err.message);
        } finally {
            setOfferSubmitting(false);
        }
    };

    if (error) return <Alert variant="danger">{error}</Alert>;
    if (!product) return <Loading />;

    const images = product.images?.length ? product.images : [''];
    const liked = hasItem(product._id);
    const isAuction = !!product.isAuction;
    const summary = auctionInfo?.summary;
    const currentBid = summary?.currentBid ?? product.currentBid ?? product.startingPrice ?? product.price;
    const bidCount = summary?.bidCount ?? product.bidCount ?? 0;
    const bidIncrement = getBidIncrement(currentBid);
    const minNextBid = bidCount > 0 ? Math.round((currentBid + bidIncrement) * 100) / 100 : Math.max(currentBid, 0.01);
    const countdown = isAuction ? formatCountdown(product.auctionEndTime, nowMs) : '';
    const auctionEnded = isAuction && countdown === 'Đã kết thúc';

    return (
        <>
            <nav className="small mb-3 text-muted">
                <Link to="/" className="text-decoration-none">
                    Trang chủ
                </Link>
                {product.categoryId && (
                    <>
                        {' / '}
                        <Link to={`/products?category=${product.categoryId._id}`} className="text-decoration-none">
                            {categoryLabel(product.categoryId.name)}
                        </Link>
                    </>
                )}
            </nav>

            <Row className="g-4">
                {/* ===== Ảnh sản phẩm ===== */}
                <Col md={6} lg={5}>
                    <Image src={imageUrl(images[activeImage])} alt={product.title} className="thumb rounded border" onError={onImgError} />
                    {images.length > 1 && (
                        <div className="d-flex gap-2 mt-2 flex-wrap">
                            {images.map((img, i) => (
                                <Image
                                    key={img + i}
                                    src={imageUrl(img)}
                                    onError={onImgError}
                                    className={`thumb-sm cursor-pointer border ${i === activeImage ? 'border-primary border-2' : ''}`}
                                    onClick={() => setActiveImage(i)}
                                />
                            ))}
                        </div>
                    )}
                </Col>

                {/* ===== Thông tin + mua hàng / đấu giá / Best Offer ===== */}
                <Col md={6} lg={7}>
                    <div className="d-flex align-items-start justify-content-between gap-2">
                        <h3 className="mb-2">{product.title}</h3>
                        <Button
                            variant={liked ? 'danger' : 'outline-secondary'}
                            size="sm"
                            className="rounded-pill flex-shrink-0"
                            onClick={onToggleWatch}
                        >
                            <Icon name="heart" size={16} filled={liked} className="me-1" />
                            {liked ? 'Đã theo dõi' : 'Theo dõi'}
                        </Button>
                    </div>

                    <div className="mb-3">
                        <StarRating value={product.avgRating} count={product.numReviews} />{' '}
                        <small className="text-muted">{Number(product.avgRating).toFixed(1)} / 5</small>
                    </div>

                    {isAuction ? (
                        <Card className="border bg-light mb-3">
                            <Card.Body>
                                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                                    <Badge bg={auctionEnded ? 'secondary' : 'dark'}>
                                        {auctionEnded ? 'Phiên đấu giá đã kết thúc' : 'Đang đấu giá trực tuyến'}
                                    </Badge>
                                    <span className="small fw-semibold text-danger">
                                        <Icon name="clock" size={15} className="me-1" />
                                        {auctionEnded ? 'Đã kết thúc' : `Còn lại: ${countdown}`}
                                    </span>
                                </div>
                                <div className="d-flex flex-wrap align-items-baseline gap-3 mb-2">
                                    <div>
                                        <div className="small text-muted">Giá hiện tại</div>
                                        <div className="display-6 fw-bold text-primary">{formatPrice(currentBid)}</div>
                                    </div>
                                    <div className="small text-muted">
                                        {bidCount} lượt đặt giá · Nấc tăng tiếp theo: {formatPrice(bidIncrement)} · Giá khởi điểm: {formatPrice(product.startingPrice ?? product.price)}
                                    </div>
                                </div>

                                {summary?.isHighestBidder && !auctionEnded && (
                                    <Alert variant="success" className="py-2 small mb-2">
                                        Bạn đang dẫn đầu!{' '}
                                        {summary.myMaxBid && (
                                            <span>
                                                Giá tối đa của bạn: <strong>{formatPrice(summary.myMaxBid)}</strong> (được giữ kín).
                                            </span>
                                        )}
                                    </Alert>
                                )}

                                {summary?.canPayWonAuction && (
                                    <Alert variant="success" className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                                        <span>
                                            Chúc mừng! Bạn đã thắng phiên đấu giá với giá <strong>{formatPrice(currentBid)}</strong>.
                                        </span>
                                        <Button variant="success" size="sm" className="rounded-pill px-3" onClick={() => navigate(`/checkout?auction=${id}`)}>
                                            Thanh toán đơn thắng đấu giá
                                        </Button>
                                    </Alert>
                                )}

                                {summary?.auctionWinnerOrderId && summary?.isHighestBidder && (
                                    <Alert variant="info" className="py-2 small mb-2">
                                        Bạn đã chốt đơn cho phiên đấu giá này.{' '}
                                        <Link to={`/orders/${summary.auctionWinnerOrderId}`}>Xem đơn hàng</Link>
                                    </Alert>
                                )}

                                {bidMsg && (
                                    <Alert variant={bidMsg.variant} className="py-2 small mb-2">
                                        {bidMsg.text}
                                    </Alert>
                                )}

                                {!auctionEnded && (
                                    <Form onSubmit={onPlaceBid} className="mt-2">
                                        <div className="d-flex flex-wrap gap-2">
                                            <Form.Control
                                                type="number"
                                                min={summary?.isHighestBidder ? Math.round(((summary?.myMaxBid || currentBid) + 1) * 100) / 100 : minNextBid}
                                                step="0.01"
                                                value={bidAmount}
                                                onChange={(e) => setBidAmount(e.target.value)}
                                                placeholder={
                                                    summary?.isHighestBidder
                                                        ? `Giá tối đa mới (> $${(summary?.myMaxBid || currentBid).toFixed(2)})`
                                                        : `Giá tối đa của bạn (từ $${minNextBid.toFixed(2)})`
                                                }
                                                style={{ maxWidth: 260 }}
                                                required
                                            />
                                            <Button type="submit" variant="primary" className="rounded-pill px-4" disabled={bidding}>
                                                <Icon name="gavel" size={16} className="me-1" />
                                                {bidding ? 'Đang xử lý...' : summary?.isHighestBidder ? 'Tăng giá tối đa' : 'Đặt giá'}
                                            </Button>
                                        </div>
                                        <div className="mt-2 small text-muted">
                                            Hệ thống chỉ tăng giá vừa đủ để bạn dẫn đầu, tối đa đến số tiền bạn nhập. Giá tối đa này không hiển thị cho người khác.
                                        </div>
                                    </Form>
                                )}
                            </Card.Body>
                        </Card>
                    ) : (
                        <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">
                            <div className="display-6 fw-bold">{formatPrice(product.price)}</div>
                            {product.allowBestOffer && <Badge bg="primary">Chấp nhận trả giá (Best Offer)</Badge>}
                        </div>
                    )}

                    <div className="mb-3 d-flex align-items-center gap-2 flex-wrap">
                        {product.stock > 0 ? <Badge bg="success">Còn hàng: {product.stock}</Badge> : <Badge bg="secondary">Hết hàng</Badge>}
                        <span className="small text-muted">
                            {product.price >= 100 ? 'Miễn phí vận chuyển' : 'Phí giao hàng $5 (Miễn phí cho đơn từ $100)'}
                        </span>
                    </div>

                    {/* ===== TV3: chọn số lượng + thêm vào giỏ / mua ngay / Best Offer ===== */}
                    {product.stock > 0 && !isAuction && (
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                            <QuantityInput value={quantity} onChange={setQuantity} max={Math.min(product.stock, 99)} size="md" />
                            <Button variant="outline-primary" className="rounded-pill px-4" onClick={() => onAddToCart(false)}>
                                Thêm vào giỏ hàng
                            </Button>
                            <Button variant="primary" className="rounded-pill px-4" onClick={() => onAddToCart(true)}>
                                {isAuction && product.buyItNowPrice ? `Mua ngay (${formatPrice(product.buyItNowPrice)})` : 'Mua ngay'}
                            </Button>
                            {!isAuction && product.allowBestOffer && (
                                <Button variant="outline-dark" className="rounded-pill px-4" onClick={openOfferModal}>
                                    <Icon name="tag" size={16} className="me-1" />
                                    Trả giá (Best Offer)
                                </Button>
                            )}
                        </div>
                    )}
                    {cartMsg && (
                        <Alert variant={cartMsg.variant} className="py-2">
                            {cartMsg.text} {cartMsg.variant === 'success' && <Link to="/cart">Xem giỏ hàng</Link>}
                        </Alert>
                    )}

                    {/* ===== Người bán ===== */}
                    {product.seller && (
                        <Card className="border bg-light mb-3">
                            <Card.Body className="d-flex align-items-center gap-3">
                                <Image
                                    src={product.seller.avatarURL || `https://placehold.co/48x48?text=${product.seller.username[0]}`}
                                    roundedCircle
                                    width={48}
                                    height={48}
                                    onError={onImgError}
                                />
                                <div className="small">
                                    <div className="fw-bold">Người bán: {product.seller.fullName || product.seller.username}</div>
                                    <div className="text-muted">
                                        @{product.seller.username} · {product.seller.totalProducts} sản phẩm · tham gia {formatDate(product.seller.createdAt).split(' ')[0]}
                                    </div>
                                </div>
                            </Card.Body>
                        </Card>
                    )}
                </Col>
            </Row>

            {/* ===== Lịch sử đặt giá (nếu là phiên đấu giá) ===== */}
            {isAuction && auctionInfo && (
                <Card className="border shadow-sm mt-4">
                    <Card.Header className="bg-white d-flex justify-content-between align-items-center">
                        <h5 className="mb-0">Lịch sử đặt giá ({bidCount} lượt)</h5>
                        <Link to="/auctions" className="small text-decoration-none">
                            Xem các phiên đấu giá khác →
                        </Link>
                    </Card.Header>
                    {auctionInfo.items.length === 0 ? (
                        <Card.Body className="text-muted small">Chưa có lượt đặt giá nào. Hãy là người đầu tiên!</Card.Body>
                    ) : (
                        <Table responsive hover size="sm" className="mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th>Người đặt</th>
                                    <th>Giá đặt</th>
                                    <th>Thời gian</th>
                                    <th>Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody>
                                {auctionInfo.items.map((b) => (
                                    <tr key={b._id}>
                                        <td>
                                            {b.bidder} {b.isMine && <Badge bg="info">Bạn</Badge>}
                                        </td>
                                        <td className="fw-bold">{formatPrice(b.bidAmount)}</td>
                                        <td className="small text-muted">{formatDate(b.bidDate)}</td>
                                        <td>
                                            <Badge bg={b.isWinning ? 'success' : 'secondary'}>
                                                {b.isWinning ? (auctionEnded ? 'Thắng đấu giá' : 'Đang dẫn đầu') : 'Đã bị vượt'}
                                            </Badge>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                </Card>
            )}

            {/* ===== Mô tả ===== */}
            <Card className="border shadow-sm mt-4">
                <Card.Body>
                    <h5>Mô tả sản phẩm</h5>
                    <p className="mb-0" style={{ whiteSpace: 'pre-line' }}>
                        {product.description || 'Chưa có mô tả.'}
                    </p>
                </Card.Body>
            </Card>

            {/* ===== TV6: đánh giá ===== */}
            <ReviewSection productId={product._id} onChanged={loadProduct} />

            {/* ===== Modal Trả giá (Best Offer) ===== */}
            <Modal show={showOfferModal} onHide={() => setShowOfferModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>Đề nghị trả giá (Best Offer)</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="d-flex gap-3 align-items-center mb-3 p-2 bg-light rounded">
                        <Image src={imageUrl(images[0])} className="thumb-sm" onError={onImgError} />
                        <div>
                            <div className="fw-semibold small">{product.title}</div>
                            <div className="small text-muted">Giá niêm yết: {formatPrice(product.price)}</div>
                        </div>
                    </div>

                    {offerError && <Alert variant="danger">{offerError}</Alert>}

                    {offerResult ? (
                        <div>
                            <Alert
                                variant={
                                    offerResult.data?.status === 'accepted'
                                        ? 'success'
                                        : offerResult.data?.status === 'countered'
                                          ? 'info'
                                          : 'warning'
                                }
                            >
                                <div className="fw-bold">{offerResult.message}</div>
                                {offerResult.data?.sellerReply && <div className="small mt-1">{offerResult.data.sellerReply}</div>}
                            </Alert>

                            <div className="d-flex flex-wrap gap-2 justify-content-end">
                                {offerResult.data?.status === 'accepted' && (
                                    <Button
                                        variant="success"
                                        onClick={() => {
                                            setShowOfferModal(false);
                                            navigate(`/checkout?offer=${offerResult.data._id}`);
                                        }}
                                    >
                                        Thanh toán ngay ({formatPrice(offerResult.data.offerPrice * offerResult.data.quantity)})
                                    </Button>
                                )}
                                {offerResult.data?.status === 'countered' && (
                                    <Button variant="primary" disabled={offerSubmitting} onClick={onAcceptCounterFromModal}>
                                        Đồng ý giá {formatPrice(offerResult.data.counterPrice)}
                                    </Button>
                                )}
                                <Link
                                    to="/my-ebay/offers"
                                    className="btn btn-outline-secondary"
                                    onClick={() => setShowOfferModal(false)}
                                >
                                    Xem trong Trả giá của tôi
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <Form onSubmit={onSubmitOffer}>
                            <Form.Group className="mb-3">
                                <Form.Label>Mức giá bạn muốn mua (USD / sản phẩm) *</Form.Label>
                                <Form.Control
                                    type="number"
                                    min="1"
                                    max={Math.max(product.price - 0.01, 1)}
                                    step="0.01"
                                    value={offerForm.offerPrice}
                                    onChange={(e) => setOfferForm({ ...offerForm, offerPrice: e.target.value })}
                                    required
                                />
                                <Form.Text className="text-muted">
                                    Chỉ áp dụng cho giá sản phẩm, không gồm vận chuyển. Người bán có 24 giờ để phản hồi; tối đa 3 đề nghị cho sản phẩm này.
                                </Form.Text>
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Số lượng</Form.Label>
                                <Form.Control
                                    type="number"
                                    min="1"
                                    max={Math.min(product.stock, 99)}
                                    value={offerForm.quantity}
                                    onChange={(e) => setOfferForm({ ...offerForm, quantity: e.target.value })}
                                    required
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Lời nhắn cho người bán (tuỳ chọn)</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={2}
                                    maxLength={300}
                                    value={offerForm.message}
                                    onChange={(e) => setOfferForm({ ...offerForm, message: e.target.value })}
                                    placeholder="Ví dụ: Shop giảm nhẹ giúp mình đặt trong hôm nay nhé..."
                                />
                            </Form.Group>
                            <div className="d-flex justify-content-end gap-2">
                                <Button variant="outline-secondary" onClick={() => setShowOfferModal(false)}>
                                    Đóng
                                </Button>
                                <Button type="submit" variant="primary" disabled={offerSubmitting}>
                                    {offerSubmitting ? 'Đang gửi...' : 'Gửi đề nghị trả giá'}
                                </Button>
                            </div>
                        </Form>
                    )}
                </Modal.Body>
            </Modal>
        </>
    );
}
