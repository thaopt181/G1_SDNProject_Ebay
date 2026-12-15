/**
 * PHẦN CHUNG - Thanh điều hướng
 *  - TV1 (Cường): menu tài khoản (đăng nhập / đăng ký / hồ sơ / đăng xuất)
 *  - TV2 (Hà): ô tìm kiếm sản phẩm (FR10)
 *  - TV3 (Minh): biểu tượng giỏ hàng + số lượng, menu Địa chỉ
 *  - TV6 (Thảo): chuông thông báo + số chưa đọc (FR45)
 */
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Badge, Button, Container, Form, InputGroup, Nav, Navbar, NavDropdown } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { notificationApi } from '../api/engagement';

export default function Header() {
    const { user, logout } = useAuth();
    const { cart } = useCart();
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
    const [unread, setUnread] = useState(0);

    useEffect(() => setKeyword(searchParams.get('keyword') || ''), [searchParams]);

    // TV6 - FR45: lấy số thông báo chưa đọc khi đổi trang, mỗi 60 giây, và khi trang Thông báo báo thay đổi
    useEffect(() => {
        if (!user) {
            setUnread(0);
            return undefined;
        }
        const fetchUnread = () =>
            notificationApi
                .list({ limit: 1 })
                .then((res) => setUnread(res.data.unreadCount))
                .catch(() => {});
        fetchUnread();
        const timer = setInterval(fetchUnread, 60000);
        window.addEventListener('notifications:changed', fetchUnread);
        return () => {
            clearInterval(timer);
            window.removeEventListener('notifications:changed', fetchUnread);
        };
    }, [user, location.pathname]);

    // TV2 - FR10: tìm kiếm -> chuyển về trang danh sách với ?keyword=
    const onSearch = (e) => {
        e.preventDefault();
        const q = keyword.trim();
        navigate(q ? `/?keyword=${encodeURIComponent(q)}` : '/');
    };

    // TV1 - FR04: đăng xuất rồi về trang chủ
    const onLogout = async () => {
        await logout();
        navigate('/');
    };

    return (
        <Navbar bg="white" expand="lg" className="border-bottom shadow-sm" sticky="top" collapseOnSelect>
            <Container>
                <Link to="/" className="brand-logo me-3">
                    <span>e</span>
                    <span>b</span>
                    <span>a</span>
                    <span>y</span>
                </Link>
                <Navbar.Toggle aria-controls="main-nav" />
                <Navbar.Collapse id="main-nav">
                    <Form onSubmit={onSearch} className="flex-grow-1 my-2 my-lg-0 me-lg-3">
                        <InputGroup>
                            <Form.Control placeholder="Tìm kiếm sản phẩm..." value={keyword} onChange={(e) => setKeyword(e.target.value)} aria-label="Tìm kiếm" />
                            <Button type="submit">Tìm</Button>
                        </InputGroup>
                    </Form>
                    <Nav className="ms-auto align-items-lg-center gap-lg-2">
                        {/* TV3: giỏ hàng (hiện cả khi chưa đăng nhập - giỏ local) */}
                        <Nav.Link as={NavLink} to="/cart">
                            🛒 Giỏ hàng{' '}
                            {cart.totalQuantity > 0 && (
                                <Badge bg="danger" pill>
                                    {cart.totalQuantity}
                                </Badge>
                            )}
                        </Nav.Link>
                        {user && (
                            <Nav.Link as={NavLink} to="/notifications">
                                🔔 Thông báo{' '}
                                {unread > 0 && (
                                    <Badge bg="danger" pill>
                                        {unread}
                                    </Badge>
                                )}
                            </Nav.Link>
                        )}
                        {user ? (
                            <NavDropdown title={`Xin chào, ${user.username}`} align="end">
                                <NavDropdown.Item as={NavLink} to="/profile">
                                    Thông tin cá nhân
                                </NavDropdown.Item>
                                <NavDropdown.Item as={NavLink} to="/change-password">
                                    Đổi mật khẩu
                                </NavDropdown.Item>
                                <NavDropdown.Item as={NavLink} to="/addresses">
                                    Địa chỉ giao hàng
                                </NavDropdown.Item>
                                <NavDropdown.Divider />
                                {/* TV5 - Bình */}
                                <NavDropdown.Item as={NavLink} to="/orders">
                                    Đơn hàng của tôi
                                </NavDropdown.Item>
                                <NavDropdown.Item as={NavLink} to="/returns">
                                    Yêu cầu hoàn trả
                                </NavDropdown.Item>
                                <NavDropdown.Divider />
                                <NavDropdown.Item onClick={onLogout}>Đăng xuất</NavDropdown.Item>
                            </NavDropdown>
                        ) : (
                            <>
                                <Nav.Link as={NavLink} to="/login">
                                    Đăng nhập
                                </Nav.Link>
                                <Nav.Link as={NavLink} to="/register">
                                    Đăng ký
                                </Nav.Link>
                            </>
                        )}
                    </Nav>
                </Navbar.Collapse>
            </Container>
        </Navbar>
    );
}
