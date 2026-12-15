/**
 * Trang chủ eBay Clone (tham khảo bố cục SDN302_M1_BL5_Group-2) - 100% Tiếng Việt
 */
import { useEffect, useRef, useState } from 'react';
import { Alert, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { productApi } from '../api/products';
import { auctionApi } from '../api/engagement';
import ProductCard from '../components/ProductCard';
import Loading from '../components/Loading';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { categoryLabel, getRecentlyViewed } from '../utils/format';

import couponImg from '../assets/images/coupon.png';
import ebayShippingImg from '../assets/images/ebay-shipping.png';
import shoesImg from '../assets/images/shoes.png';
import techImg from '../assets/images/Tech.png';
import luxuryImg from '../assets/images/Luxury.png';
import homeGardenImg from '../assets/images/Home-and-garde.png';
import shirtImg from '../assets/images/ronadinho-shirt.png';
import tradingCardsImg from '../assets/images/Trading-cards.png';
import tabletsImg from '../assets/images/tablets-and-eBooks.png';

const CATEGORY_ART = {
    Electronics: techImg,
    Fashion: luxuryImg,
    'Home & Garden': homeGardenImg,
    Sports: shirtImg,
    'Toys & Hobbies': tradingCardsImg,
    Books: tabletsImg,
};

const BANNERS = [
    {
        id: 1,
        bg: '#fde047',
        textColor: '#191919',
        eyebrow: 'ƯU ĐÃI ĐẶC BIỆT',
        title: 'Giảm đến 20% cho món đồ yêu thích',
        subtitle: 'Nhập mã WELCOME10 hoặc SAVE20 khi thanh toán để nhận ưu đãi ngay hôm nay.',
        btnText: 'Săn mã giảm giá',
        btnVariant: 'dark',
        link: '/products',
        img: couponImg,
    },
    {
        id: 2,
        bg: '#dbeafe',
        textColor: '#191919',
        eyebrow: 'ĐẤU GIÁ TRỰC TUYẾN',
        title: 'Đặt giá thông minh, săn hàng giá hời',
        subtitle: 'Theo dõi thời gian thực, mua ngay nếu không muốn chờ hết phiên đấu giá.',
        btnText: 'Xem phiên đấu giá',
        btnVariant: 'primary',
        link: '/auctions',
        img: shoesImg,
    },
    {
        id: 3,
        bg: '#ffedd5',
        textColor: '#191919',
        eyebrow: 'MIỄN PHÍ VẬN CHUYỂN',
        title: 'Miễn phí giao hàng cho đơn từ $100',
        subtitle: 'Hàng ngàn sản phẩm công nghệ, thời trang, gia dụng chính hãng sẵn sàng giao.',
        btnText: 'Khám phá ngay',
        btnVariant: 'dark',
        link: '/products?sort=newest',
        img: ebayShippingImg,
    },
];

function ProductRail({ title, subtitle, products, link, linkText = 'Xem tất cả' }) {
    const railRef = useRef(null);
    if (!products || products.length === 0) return null;

    const scrollBy = (offset) => {
        railRef.current?.scrollBy({ left: offset, behavior: 'smooth' });
    };

    return (
        <section className="home-section">
            <div className="section-heading">
                <div>
                    <h2>{title}</h2>
                    {subtitle && <p>{subtitle}</p>}
                </div>
                {link && (
                    <Link to={link}>
                        {linkText} <Icon name="chevron" size={16} />
                    </Link>
                )}
            </div>
            <div className="rail-wrapper">
                <button type="button" className="rail-arrow left" onClick={() => scrollBy(-500)} aria-label="Cuộn sang trái">
                    <Icon name="chevronLeft" size={18} />
                </button>
                <div className="product-rail" ref={railRef}>
                    {products.map((product) => (
                        <div className="rail-card" key={product._id}>
                            <ProductCard product={product} />
                        </div>
                    ))}
                </div>
                <button type="button" className="rail-arrow right" onClick={() => scrollBy(500)} aria-label="Cuộn sang phải">
                    <Icon name="chevron" size={18} />
                </button>
            </div>
        </section>
    );
}

export default function HomePage() {
    const { user } = useAuth();
    const [products, setProducts] = useState([]);
    const [topRated, setTopRated] = useState([]);
    const [auctions, setAuctions] = useState([]);
    const [categories, setCategories] = useState([]);
    const [recentViewed, setRecentViewed] = useState([]);
    const [currentBanner, setCurrentBanner] = useState(0);
    const [isPlaying, setIsPlaying] = useState(true);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setRecentViewed(getRecentlyViewed());
        Promise.all([
            productApi.list({ limit: 12, sort: 'newest' }),
            productApi.list({ limit: 10, sort: 'rating' }),
            productApi.categories(),
            auctionApi.list({ limit: 8, onlyLive: 'true' }).catch(() => ({ data: { items: [] } })),
        ])
            .then(([newRes, rateRes, catRes, aucRes]) => {
                setProducts(newRes.data.items || []);
                setTopRated(rateRes.data.items || []);
                setCategories(catRes.data || []);
                setAuctions(aucRes.data?.items || []);
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        if (!isPlaying) return undefined;
        const timer = setInterval(() => {
            setCurrentBanner((prev) => (prev + 1) % BANNERS.length);
        }, 4500);
        return () => clearInterval(timer);
    }, [isPlaying]);

    const slide = BANNERS[currentBanner];

    return (
        <div className="home-page">
            {/* Banner Carousel (tham khảo SDN302_M1_BL5_Group-2) */}
            <section className="hero-carousel" style={{ backgroundColor: slide.bg, color: slide.textColor }}>
                <div className="hero-copy">
                    <span className="eyebrow">{slide.eyebrow}</span>
                    <h1>{slide.title}</h1>
                    <p>{slide.subtitle}</p>
                    <Button as={Link} to={slide.link} variant={slide.btnVariant} className="hero-btn">
                        {slide.btnText} <Icon name="chevron" size={16} />
                    </Button>
                </div>
                <div className="hero-visual">
                    <img src={slide.img} alt={slide.title} />
                </div>

                <div className="hero-dots">
                    {BANNERS.map((b, i) => (
                        <button
                            key={b.id}
                            type="button"
                            className={`hero-dot ${i === currentBanner ? 'active' : ''}`}
                            onClick={() => setCurrentBanner(i)}
                            aria-label={`Chuyển tới banner ${i + 1}`}
                        />
                    ))}
                </div>

                <div className="hero-controls">
                    <button
                        type="button"
                        className="hero-ctrl-btn"
                        onClick={() => setCurrentBanner((p) => (p - 1 + BANNERS.length) % BANNERS.length)}
                        aria-label="Banner trước"
                    >
                        ‹
                    </button>
                    <button
                        type="button"
                        className="hero-ctrl-btn"
                        onClick={() => setCurrentBanner((p) => (p + 1) % BANNERS.length)}
                        aria-label="Banner tiếp theo"
                    >
                        ›
                    </button>
                    <button
                        type="button"
                        className="hero-ctrl-btn"
                        onClick={() => setIsPlaying((p) => !p)}
                        aria-label={isPlaying ? 'Tạm dừng trình chiếu' : 'Tiếp tục trình chiếu'}
                        title={isPlaying ? 'Tạm dừng' : 'Phát tiếp'}
                    >
                        {isPlaying ? '❚❚' : '▶'}
                    </button>
                </div>
            </section>

            {error && <Alert variant="danger">{error}</Alert>}

            {loading ? (
                <Loading />
            ) : (
                <>
                    {/* Danh mục sản phẩm */}
                    <section className="home-section">
                        <div className="section-heading">
                            <div>
                                <h2>Khám phá theo danh mục</h2>
                                <p>Lựa chọn ngành hàng bạn đang quan tâm</p>
                            </div>
                            <Link to="/products">
                                Tất cả sản phẩm <Icon name="chevron" size={16} />
                            </Link>
                        </div>
                        <div className="category-grid">
                            {categories.slice(0, 6).map((category) => (
                                <Link key={category._id} to={`/products?category=${category._id}`} className="category-tile">
                                    <span className="category-orb">
                                        <img src={CATEGORY_ART[category.name] || techImg} alt={categoryLabel(category.name)} />
                                    </span>
                                    <strong>{categoryLabel(category.name)}</strong>
                                </Link>
                            ))}
                        </div>
                    </section>

                    {/* Banner tài khoản */}
                    <section className="account-banner">
                        <div>
                            <h3 className="mb-0 fw-bold">
                                {user
                                    ? `Chào mừng ${user.fullName || user.username} trở lại eBay!`
                                    : 'Nhận nhiều quyền lợi hơn với tài khoản eBay'}
                            </h3>
                            <p>
                                {user
                                    ? 'Quản lý đơn hàng, theo dõi đấu giá, danh sách yêu thích và mã giảm giá trong My eBay.'
                                    : 'Đăng nhập để đồng bộ giỏ hàng, lưu sản phẩm yêu thích, tham gia đấu giá và nhận mã ưu đãi.'}
                            </p>
                        </div>
                        <Button as={Link} to={user ? '/my-ebay' : '/login'} variant="light" className="hero-btn flex-shrink-0">
                            {user ? 'Vào My eBay' : 'Đăng nhập ngay'}
                        </Button>
                    </section>

                    {/* Phiên đấu giá nổi bật */}
                    {auctions.length > 0 && (
                        <ProductRail
                            title="Phiên đấu giá đang diễn ra"
                            subtitle="Đặt giá ngay hoặc chọn Mua ngay để sở hữu tức thì"
                            products={auctions}
                            link="/auctions"
                            linkText="Xem tất cả đấu giá"
                        />
                    )}

                    {/* Bảo đảm hoàn tiền */}
                    <section className="coupon-banner">
                        <div>
                            <h2>Bảo đảm hoàn tiền eBay</h2>
                            <p>Nhận đúng món hàng bạn đặt hoặc được hỗ trợ hoàn tiền nhanh chóng trong vòng 30 ngày.</p>
                            <Button as={Link} to="/returns" variant="light" className="hero-btn mt-3">
                                Tìm hiểu chính sách hoàn trả
                            </Button>
                        </div>
                        <img src={ebayShippingImg} alt="Bảo đảm hoàn tiền eBay" />
                    </section>

                    {/* Ưu đãi hôm nay */}
                    <ProductRail
                        title="Sản phẩm mới lên kệ"
                        subtitle="Miễn phí vận chuyển toàn quốc cho đơn hàng từ $100"
                        products={products}
                        link="/products?sort=newest"
                    />

                    {/* Đang thịnh hành */}
                    <ProductRail
                        title="Đang thịnh hành &amp; đánh giá cao"
                        subtitle="Những sản phẩm được người mua tin chọn nhiều nhất"
                        products={topRated}
                        link="/products?sort=rating"
                    />

                    {/* Sản phẩm vừa xem */}
                    {recentViewed.length > 0 && (
                        <ProductRail
                            title="Sản phẩm bạn vừa xem"
                            subtitle="Tiếp tục xem lại những món đồ bạn đã quan tâm"
                            products={recentViewed}
                        />
                    )}
                </>
            )}
        </div>
    );
}
