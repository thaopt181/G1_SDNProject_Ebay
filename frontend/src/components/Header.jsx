/**
 * PHẦN CHUNG - Thanh điều hướng
 *  - TV1 (Cường): menu tài khoản (đăng nhập / đăng ký / hồ sơ / đăng xuất)
 *  - TV2 (Hà): ô tìm kiếm sản phẩm (FR10)
 *  - TV3 (Minh): biểu tượng giỏ hàng + số lượng, menu Địa chỉ
 */
import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { Badge, Button, Container, Form, InputGroup, Nav, Navbar, NavDropdown } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Header() {
    const { user, logout } = useAuth();
    const { cart } = useCart();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');

    useEffect(() => setKeyword(searchParams.get('keyword') || ''), [searchParams]);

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
