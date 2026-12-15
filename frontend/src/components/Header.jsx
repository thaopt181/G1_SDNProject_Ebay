/**
 * PHẦN CHUNG - Thanh điều hướng
 *  - TV1 (Cường): menu tài khoản (đăng nhập / đăng ký / hồ sơ / đăng xuất)
 */
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Container, Nav, Navbar, NavDropdown } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';

export default function Header() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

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
                    <Nav className="ms-auto align-items-lg-center gap-lg-2">
                        {user ? (
                            <NavDropdown title={`Xin chào, ${user.username}`} align="end">
                                <NavDropdown.Item as={NavLink} to="/profile">
                                    Thông tin cá nhân
                                </NavDropdown.Item>
                                <NavDropdown.Item as={NavLink} to="/change-password">
                                    Đổi mật khẩu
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
