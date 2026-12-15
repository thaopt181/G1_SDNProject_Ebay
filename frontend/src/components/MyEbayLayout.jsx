/**
 * Khung giao diện My eBay với Sidebar (tham khảo Ebay_Buyer_Style2) - 100% Tiếng Việt
 */
import { Col, ListGroup, Row } from 'react-bootstrap';
import { NavLink, Outlet } from 'react-router-dom';
import Icon from './Icon';

const MENU_ITEMS = [
    { to: '/my-ebay', label: 'Tổng quan My eBay', icon: 'grid', end: true },
    { to: '/orders', label: 'Lịch sử mua hàng', icon: 'package' },
    { to: '/my-ebay/bids', label: 'Đấu giá của tôi', icon: 'gavel' },
    { to: '/my-ebay/offers', label: 'Trả giá của tôi (Best Offer)', icon: 'tag' },
    { to: '/wishlist', label: 'Danh sách theo dõi', icon: 'heart' },
    { to: '/returns', label: 'Hoàn trả & Huỷ đơn', icon: 'truck' },
    { to: '/addresses', label: 'Sổ địa chỉ giao hàng', icon: 'pin' },
    { to: '/notifications', label: 'Thông báo', icon: 'bell' },
    { to: '/profile', label: 'Hồ sơ cá nhân', icon: 'user' },
    { to: '/change-password', label: 'Đổi mật khẩu', icon: 'shield' },
];

export default function MyEbayLayout() {
    return (
        <Row className="g-4">
            <Col lg={3}>
                <div className="bg-white border rounded-3 p-3 my-ebay-sidebar shadow-sm">
                    <h5 className="fw-bold mb-3 px-2">My eBay</h5>
                    <ListGroup variant="flush">
                        {MENU_ITEMS.map((item) => (
                            <ListGroup.Item key={item.to} as={NavLink} to={item.to} end={item.end} action>
                                <Icon name={item.icon} size={17} className="me-2" />
                                {item.label}
                            </ListGroup.Item>
                        ))}
                    </ListGroup>
                </div>
            </Col>
            <Col lg={9}>
                <Outlet />
            </Col>
        </Row>
    );
}
