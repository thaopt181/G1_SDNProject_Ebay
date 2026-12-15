// THÀNH VIÊN 2 - HÀ | Thẻ sản phẩm trong trang danh sách (FR08)
import { Link } from 'react-router-dom';
import { Badge, Card } from 'react-bootstrap';
import StarRating from './StarRating';
import { formatPrice, imageUrl } from '../utils/format';

export default function ProductCard({ product }) {
    return (
        <Card className="product-card h-100 shadow-sm border-0">
            <Link to={`/products/${product._id}`}>
                <Card.Img variant="top" src={imageUrl(product.images?.[0])} alt={product.title} loading="lazy" />
            </Link>
            <Card.Body className="d-flex flex-column p-2 p-md-3">
                <Link to={`/products/${product._id}`} className="text-decoration-none text-dark">
                    <Card.Title>{product.title}</Card.Title>
                </Link>
                <div className="fw-bold fs-5">{formatPrice(product.price)}</div>
                <div className="small">
                    <StarRating value={product.avgRating} count={product.numReviews} size="0.85rem" />
                </div>
                <div className="mt-auto pt-1 small">
                    {product.stock > 0 ? (
                        <span className="text-muted">Còn {product.stock} sản phẩm</span>
                    ) : (
                        <Badge bg="secondary">Hết hàng</Badge>
                    )}
                </div>
            </Card.Body>
        </Card>
    );
}
