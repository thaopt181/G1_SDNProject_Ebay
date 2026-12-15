/**
 * THÀNH VIÊN 2 - HÀ | FR14 - Trang chi tiết sản phẩm: ảnh, tên, giá, mô tả, tồn kho, người bán
 */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Badge, Card, Col, Image, Row } from 'react-bootstrap';
import { productApi } from '../../api/products';
import Loading from '../../components/Loading';
import StarRating from '../../components/StarRating';
import { formatDate, formatPrice, imageUrl } from '../../utils/format';

export default function ProductDetailPage() {
    const { id } = useParams();
    const [product, setProduct] = useState(null);
    const [error, setError] = useState(null);
    const [activeImage, setActiveImage] = useState(0);

    useEffect(() => {
        setProduct(null);
        setError(null);
        setActiveImage(0);
        productApi
            .getById(id)
            .then((res) => setProduct(res.data))
            .catch((err) => setError(err.message));
    }, [id]);

    if (error) return <Alert variant="danger">{error}</Alert>;
    if (!product) return <Loading />;

    const images = product.images?.length ? product.images : [''];

    return (
        <>
            <nav className="small mb-2">
                <Link to="/">Trang chủ</Link>
                {product.categoryId && (
                    <>
                        {' / '}
                        <Link to={`/?category=${product.categoryId._id}`}>{product.categoryId.name}</Link>
                    </>
                )}
            </nav>

            <Row className="g-4">
                {/* ===== Ảnh sản phẩm ===== */}
                <Col md={6} lg={5}>
                    <Image src={imageUrl(images[activeImage])} alt={product.title} className="thumb rounded border" />
                    {images.length > 1 && (
                        <div className="d-flex gap-2 mt-2 flex-wrap">
                            {images.map((img, i) => (
                                <Image
                                    key={img + i}
                                    src={imageUrl(img)}
                                    className={`thumb-sm cursor-pointer border ${i === activeImage ? 'border-primary border-2' : ''}`}
                                    onClick={() => setActiveImage(i)}
                                />
                            ))}
                        </div>
                    )}
                </Col>

                {/* ===== Thông tin + mua hàng ===== */}
                <Col md={6} lg={7}>
                    <h3>{product.title}</h3>
                    <div className="mb-2">
                        <StarRating value={product.avgRating} count={product.numReviews} />{' '}
                        <small className="text-muted">{Number(product.avgRating).toFixed(1)} / 5</small>
                    </div>
                    <div className="display-6 fw-bold mb-3">{formatPrice(product.price)}</div>
                    <div className="mb-3">
                        {product.stock > 0 ? (
                            <Badge bg="success">Còn hàng: {product.stock}</Badge>
                        ) : (
                            <Badge bg="secondary">Hết hàng</Badge>
                        )}
                    </div>

                    {/* ===== Người bán ===== */}
                    {product.seller && (
                        <Card className="border-0 bg-light mb-3">
                            <Card.Body className="d-flex align-items-center gap-3">
                                <Image
                                    src={product.seller.avatarURL || `https://placehold.co/48x48?text=${product.seller.username[0]}`}
                                    roundedCircle
                                    width={48}
                                    height={48}
                                />
                                <div className="small">
                                    <div className="fw-bold">Người bán: {product.seller.fullName || product.seller.username}</div>
                                    <div className="text-muted">
                                        @{product.seller.username} · {product.seller.totalProducts} sản phẩm · tham gia {formatDate(product.seller.createdAt).split(' ')[0]}
                                    </div>
                                </div>
                            </Card.Body>
                        </Card>
                    )}
                </Col>
            </Row>

            {/* ===== Mô tả ===== */}
            <Card className="border-0 shadow-sm mt-4">
                <Card.Body>
                    <h5>Mô tả sản phẩm</h5>
                    <p className="mb-0" style={{ whiteSpace: 'pre-line' }}>
                        {product.description || 'Chưa có mô tả.'}
                    </p>
                </Card.Body>
            </Card>
        </>
    );
}
