// PHẦN CHUNG - thanh điều hướng (các thành viên bổ sung menu của mình)
import { Link } from 'react-router-dom';
import { Container, Navbar } from 'react-bootstrap';

export default function Header() {
    return (
        <Navbar bg="white" expand="lg" className="border-bottom shadow-sm" sticky="top">
            <Container>
                <Link to="/" className="brand-logo me-3">
                    <span>e</span>
                    <span>b</span>
                    <span>a</span>
                    <span>y</span>
                </Link>
            </Container>
        </Navbar>
    );
}
