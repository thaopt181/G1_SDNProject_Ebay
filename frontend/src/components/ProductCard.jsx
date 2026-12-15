// THÀNH VIÊN 2 - HÀ | Thẻ sản phẩm trong trang danh sách + Wishlist (V2) + Auction (V2) - 100% Tiếng Việt
import { Link } from 'react-router-dom';
import { Badge, Card } from 'react-bootstrap';
import StarRating from './StarRating';
import Icon from './Icon';
import { useWishlist } from '../context/WishlistContext';
import { formatCountdown, formatPrice, imageUrl, onImgError } from '../utils/format';

export default function ProductCard({ product }) {
    const { hasItem, toggleItem } = useWishlist();
    const liked = hasItem(product._id);

    const onToggleWatch = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        await toggleItem(product).catch(() => {});
    };

    const isAuction = !!product.isAuction;
    const displayPrice = isAuction ? product.currentBid ?? product.startingPrice ?? product.price : product.price;
    const countdown = isAuction ? formatCountdown(product.auctionEndTime) : '';

    return (
        <Card className="product-card h-100">
            <div className="product-image-wrap">
                <Link to={`/products/${product._id}`}>
                    <Card.Img
                        variant="top"
                        src={imageUrl(product.images?.[0])}
                        alt={product.title}
                        loading="lazy"
                        onError={onImgError}
                    />
                </Link>
                {isAuction && <span className="auction-pill">Đấu giá</span>}
                <button
                    type="button"
                    className={`watch-button ${liked ? 'liked' : ''}`}
                    onClick={onToggleWatch}
                    aria-label={liked ? 'Bỏ khỏi danh sách theo dõi' : 'Thêm vào danh sách theo dõi'}
                    title={liked ? 'Bỏ khỏi danh sách theo dõi' : 'Thêm vào danh sách theo dõi'}
                >
                    <Icon name="heart" filled={liked} />
                </button>
            </div>
            <Card.Body className="d-flex flex-column p-2 p-md-3">
                <Link to={`/products/${product._id}`} className="text-decoration-none">
                    <Card.Title>{product.title}</Card.Title>
                </Link>

                {isAuction ? (
                    <>
                        <div className="fw-bold fs-5 text-primary">{formatPrice(displayPrice)}</div>
                        <div className="small text-muted">
                            {product.bidCount || 0} lượt đặt giá · {countdown}
                        </div>
                        {product.buyItNowPrice && (
                            <div className="small text-dark">Mua ngay: {formatPrice(product.buyItNowPrice)}</div>
                        )}
                    </>
                ) : (
                    <>
                        <div className="fw-bold fs-5 text-dark">{formatPrice(displayPrice)}</div>
                        <div className="small text-muted">
                            Hàng mới · Mua ngay
                            {product.allowBestOffer && <span className="text-primary ms-1">· Có thể trả giá</span>}
                        </div>
                    </>
                )}

                <div className="small my-1">
                    <StarRating value={product.avgRating} count={product.numReviews} size="0.85rem" />
                </div>

                <div className="mt-auto pt-1 small">
                    {product.stock > 0 ? (
                        <>
                            <span className="shipping-copy">
                                {displayPrice >= 100 ? 'Miễn phí vận chuyển' : 'Phí ship $5 (Free từ $100)'}
                            </span>
                            <span className="text-muted d-block">Còn {product.stock} sản phẩm</span>
                        </>
                    ) : (
                        <Badge bg="secondary">Hết hàng</Badge>
                    )}
                </div>
            </Card.Body>
        </Card>
    );
}
