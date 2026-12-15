// PHẦN CHUNG - khung trang: Header + nội dung (Outlet của React Router) + Footer
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';

export default function Layout() {
    return (
        <>
            <Header />
            <main>
                <div className="page-container">
                    <Outlet />
                </div>
            </main>
            <Footer />
        </>
    );
}
