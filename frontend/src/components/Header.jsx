import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Badge, Button, Container, Dropdown, Form, Navbar, NavDropdown } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { notificationApi } from '../api/engagement';
import { productApi } from '../api/products';
import { categoryLabel, formatDate } from '../utils/format';
import Icon from './Icon';

const Logo = () => (
    <span className="ebay-logo" aria-label="eBay">
        <i>e</i><i>b</i><i>a</i><i>y</i>
    </span>
);

const CameraIcon = () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 5l1.2-2h3.6L15 5h3a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h3zm3 3.2a4.3 4.3 0 100 8.6 4.3 4.3 0 000-8.6zm0 2a2.3 2.3 0 110 4.6 2.3 2.3 0 010-4.6z" />
    </svg>
);

export default function Header() {
    const { user, logout } = useAuth();
    const { cart } = useCart();
    const { count: wishlistCount } = useWishlist();
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
    const [selectedCat, setSelectedCat] = useState(searchParams.get('category') || '');
    const [categories, setCategories] = useState([]);
    const [unread, setUnread] = useState(0);
    const [recentNotifs, setRecentNotifs] = useState([]);

    useEffect(() => {
        setKeyword(searchParams.get('keyword') || '');
        setSelectedCat(searchParams.get('category') || '');
    }, [searchParams]);

    useEffect(() => {
        productApi.categories().then((res) => setCategories(res.data || [])).catch(() => {});
    }, []);

    const fetchNotifications = useCallback(() => {
        if (!user) {
            setUnread(0);
            setRecentNotifs([]);
            return;
        }
        notificationApi.list({ limit: 5 }).then((res) => {
            setUnread(res.data.unreadCount || 0);
            setRecentNotifs(res.data.items || []);
        }).catch(() => {});
    }, [user]);

    useEffect(() => {
        fetchNotifications();
        if (!user) return undefined;
        const timer = setInterval(fetchNotifications, 60000);
        window.addEventListener('notifications:changed', fetchNotifications);
        return () => {
            clearInterval(timer);
            window.removeEventListener('notifications:changed', fetchNotifications);
        };
    }, [user, location.pathname, fetchNotifications]);

    const onSearch = (event) => {
        event.preventDefault();
        const params = new URLSearchParams();
        if (keyword.trim()) params.set('keyword', keyword.trim());
        if (selectedCat) params.set('category', selectedCat);
        navigate(params.size ? `/products?${params}` : '/products');
    };

    const onOpenNotification = async (notification) => {
        if (!notification.isRead) {
            await notificationApi.markRead(notification._id).catch(() => {});
            fetchNotifications();
        }
        navigate(notification.link || '/notifications');
    };

    const onLogout = async () => {
        await logout();
        navigate('/');
    };

    return (
        <header className="site-header">
            <div className="utility-bar">
                <Container className="utility-bar-inner header-inner">
                    <div className="utility-left">
                        {user ? (
                            <span>Hi <Link to="/my-ebay">{user.fullName || user.username}</Link>!</span>
                        ) : (
                            <span>Hi! <Link to="/login">Sign in</Link> or <Link to="/register">register</Link></span>
                        )}
                        <Link to="/products?sort=rating">Deals</Link>
                        <Link to="/products">Brand Outlet</Link>
                        <Link to="/returns">Help &amp; Contact</Link>
                    </div>

                    <nav className="utility-right" aria-label="Account links">
                        <span className="delivery-link"><Icon name="truck" size={13} /> Vietnam <Link to="/addresses">Add address</Link></span>
                        <Link to="/products" className="utility-menu">Sell⌄</Link>
                        <Link to="/wishlist" className="utility-menu">Watchlist{wishlistCount > 0 ? ` (${wishlistCount})` : ''}⌄</Link>
                        <NavDropdown title="My eBay⌄" id="my-ebay-top-menu" align="end" className="utility-dropdown">
                            {user ? (
                                <>
                                    <NavDropdown.Item as={NavLink} to="/my-ebay">Summary</NavDropdown.Item>
                                    <NavDropdown.Item as={NavLink} to="/orders">Purchase history</NavDropdown.Item>
                                    <NavDropdown.Item as={NavLink} to="/my-ebay/bids">Bids</NavDropdown.Item>
                                    <NavDropdown.Item as={NavLink} to="/my-ebay/offers">Offers</NavDropdown.Item>
                                    <NavDropdown.Item as={NavLink} to="/profile">Profile</NavDropdown.Item>
                                    <NavDropdown.Divider />
                                    <NavDropdown.Item onClick={onLogout}>Sign out</NavDropdown.Item>
                                </>
                            ) : (
                                <NavDropdown.Item as={NavLink} to="/login">Sign in</NavDropdown.Item>
                            )}
                        </NavDropdown>

                        {user ? (
                            <Dropdown align="end" className="utility-icon-dropdown">
                                <Dropdown.Toggle as="button" className="utility-icon" aria-label="Notifications">
                                    <Icon name="bell" size={17} />
                                    {unread > 0 && <Badge pill>{unread}</Badge>}
                                </Dropdown.Toggle>
                                <Dropdown.Menu className="notif-dropdown-menu shadow">
                                    <div className="notif-heading"><strong>Notifications</strong><Link to="/notifications">See all</Link></div>
                                    {recentNotifs.length === 0 ? (
                                        <div className="p-3 text-center text-muted small">No notifications yet.</div>
                                    ) : recentNotifs.map((n) => (
                                        <Dropdown.Item key={n._id} onClick={() => onOpenNotification(n)} className={n.isRead ? '' : 'notification-unread'}>
                                            <div className={n.isRead ? 'small' : 'small fw-bold'}>{n.title}</div>
                                            <div className="text-muted" style={{ fontSize: 11 }}>{formatDate(n.createdAt)}</div>
                                        </Dropdown.Item>
                                    ))}
                                </Dropdown.Menu>
                            </Dropdown>
                        ) : <Link to="/login" className="utility-icon" aria-label="Notifications"><Icon name="bell" size={17} /></Link>}

                        <Link to="/cart" className="utility-icon cart-link" aria-label="Cart">
                            <Icon name="cart" size={18} />
                            {cart.totalQuantity > 0 && <Badge pill>{cart.totalQuantity}</Badge>}
                        </Link>
                    </nav>
                </Container>
            </div>

            <Navbar expand="lg" className="main-header">
                <Container className="header-inner">
                    <Link to="/" className="logo-link"><Logo /></Link>

                    <Dropdown className="shop-category-dropdown">
                        <Dropdown.Toggle variant="link" className="shop-cat-toggle" id="shop-by-cat">
                            Shop by<br />category⌄
                        </Dropdown.Toggle>
                        <Dropdown.Menu>
                            <Dropdown.Item as={Link} to="/products">All products</Dropdown.Item>
                            <Dropdown.Item as={Link} to="/auctions">Auctions</Dropdown.Item>
                            <Dropdown.Divider />
                            {categories.map((category) => (
                                <Dropdown.Item key={category._id} as={Link} to={`/products?category=${category._id}`}>
                                    {categoryLabel(category.name)}
                                </Dropdown.Item>
                            ))}
                        </Dropdown.Menu>
                    </Dropdown>

                    <Navbar.Toggle aria-controls="buyer-nav" />
                    <Navbar.Collapse id="buyer-nav">
                        <Form onSubmit={onSearch} className="market-search">
                            <div className="search-shell">
                                <Icon name="search" className="search-icon" size={16} />
                                <Form.Control value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Search for anything" aria-label="Search for anything" />
                                <button type="button" className="camera-button" aria-label="Search by image"><CameraIcon /></button>
                                <select className="search-cat-select" value={selectedCat} onChange={(e) => setSelectedCat(e.target.value)} aria-label="Search category">
                                    <option value="">All Categories</option>
                                    {categories.map((category) => <option key={category._id} value={category._id}>{categoryLabel(category.name)}</option>)}
                                </select>
                            </div>
                            <Button type="submit" className="btn-search">Search</Button>
                            <Link to="/products" className="advanced-link">Advanced</Link>
                        </Form>
                    </Navbar.Collapse>
                </Container>
            </Navbar>

            <nav className="category-nav" aria-label="Danh mục chính">
                <Container className="header-inner">
                    <NavLink to="/wishlist">Saved</NavLink>
                    {categories.slice(0, 8).map((category) => (
                        <Link key={category._id} to={`/products?category=${category._id}`}>
                            {categoryLabel(category.name)}
                        </Link>
                    ))}
                    <NavLink to="/auctions">Auctions</NavLink>
                    <Link to="/products?sort=rating">Deals</Link>
                </Container>
            </nav>
        </header>
    );
}
