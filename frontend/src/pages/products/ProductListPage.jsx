/**
 * THÀNH VIÊN 2 - HÀ | Trang chủ / danh sách sản phẩm
 * FR08 danh sách · FR09 phân trang · FR10 tìm theo tên · FR11 lọc danh mục · FR12 lọc giá · FR13 sắp xếp
 *
 * Mọi bộ lọc lưu trên URL (?keyword=&category=&minPrice=&maxPrice=&sort=&page=)
 *  -> bấm Back/Forward của trình duyệt hoạt động đúng, có thể copy link gửi người khác.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { productApi } from '../../api/products';
import ProductCard from '../../components/ProductCard';
import Paginator from '../../components/Paginator';
import Loading from '../../components/Loading';
import { categoryLabel } from '../../utils/format';

const SORTS = [
    { value: '', label: 'Phù hợp nhất / Mới nhất' },
    { value: 'newest', label: 'Mới nhất' },
    { value: 'price_asc', label: 'Giá: thấp → cao' },
    { value: 'price_desc', label: 'Giá: cao → thấp' },
    { value: 'title_asc', label: 'Tên: A → Z' },
    { value: 'title_desc', label: 'Tên: Z → A' },
    { value: 'rating', label: 'Đánh giá cao nhất' },
];

export default function ProductListPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [categories, setCategories] = useState([]);
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [price, setPrice] = useState({ min: searchParams.get('minPrice') || '', max: searchParams.get('maxPrice') || '' });

    const keyword = searchParams.get('keyword') || '';
    const category = searchParams.get('category') || '';
    const sort = searchParams.get('sort') || '';
    const page = Number(searchParams.get('page')) || 1;

    // Cập nhật 1 tham số trên URL; đổi bộ lọc thì quay về trang 1
    const updateParam = (updates) => {
        const next = new URLSearchParams(searchParams);
        Object.entries(updates).forEach(([key, value]) => {
            if (value === '' || value === null || value === undefined) next.delete(key);
            else next.set(key, value);
        });
        if (!('page' in updates)) next.delete('page');
        setSearchParams(next);
    };

    useEffect(() => {
        productApi.categories().then((res) => setCategories(res.data)).catch(() => {});
    }, []);

    // Gọi API mỗi khi URL thay đổi
    useEffect(() => {
        setLoading(true);
        setError(null);
        productApi
            .list(Object.fromEntries(searchParams))
            .then((res) => setData(res.data))
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
        setPrice({ min: searchParams.get('minPrice') || '', max: searchParams.get('maxPrice') || '' });
    }, [searchParams]);

    const applyPrice = (e) => {
        e.preventDefault();
        updateParam({ minPrice: price.min, maxPrice: price.max });
    };

    const clearFilters = () => setSearchParams(keyword ? { keyword } : {});

    return (
        <Row className="g-3">
            {/* ===== Cột bộ lọc (trên mobile nằm phía trên danh sách) ===== */}
            <Col lg={3}>
                <Card className="shadow-sm border-0">
                    <Card.Body>
                        <h6 className="fw-bold">Danh mục</h6>
                        <Form.Select value={category} onChange={(e) => updateParam({ category: e.target.value })} className="mb-3">
                            <option value="">Tất cả danh mục</option>
                            {categories.map((c) => (
                                <option key={c._id} value={c._id}>
                                    {categoryLabel(c.name)} ({c.productCount})
                                </option>
                            ))}
                        </Form.Select>

                        <h6 className="fw-bold">Khoảng giá (USD)</h6>
                        <Form onSubmit={applyPrice} className="mb-3">
                            <Row className="g-2">
                                <Col>
                                    <Form.Control type="number" min="0" step="0.01" placeholder="Từ" value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value })} />
                                </Col>
                                <Col>
                                    <Form.Control type="number" min="0" step="0.01" placeholder="Đến" value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value })} />
                                </Col>
                            </Row>
                            <Button type="submit" size="sm" variant="outline-primary" className="w-100 mt-2">
                                Áp dụng
                            </Button>
                        </Form>

                        <Button variant="link" size="sm" className="p-0" onClick={clearFilters}>
                            Xoá bộ lọc
                        </Button>
                    </Card.Body>
                </Card>
            </Col>

            {/* ===== Danh sách sản phẩm ===== */}
            <Col lg={9}>
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <div>
                        {keyword ? (
                            <h5 className="mb-0">
                                Kết quả cho “{keyword}”{' '}
                                <Button variant="link" size="sm" onClick={() => updateParam({ keyword: '' })}>
                                    (bỏ tìm kiếm)
                                </Button>
                            </h5>
                        ) : (
                            <h5 className="mb-0">Tất cả sản phẩm</h5>
                        )}
                        {data && <small className="text-muted">{data.pagination.total} sản phẩm</small>}
                    </div>
                    <Form.Select value={sort} onChange={(e) => updateParam({ sort: e.target.value })} style={{ maxWidth: 240 }}>
                        {SORTS.map((s) => (
                            <option key={s.value} value={s.value}>
                                {s.label}
                            </option>
                        ))}
                    </Form.Select>
                </div>

                {error && <Alert variant="danger">{error}</Alert>}
                {loading && !data ? (
                    <Loading />
                ) : (
                    data && (
                        <>
                            {data.items.length === 0 ? (
                                <Alert variant="light" className="text-center">
                                    Không tìm thấy sản phẩm phù hợp.
                                </Alert>
                            ) : (
                                <Row xs={2} md={3} xl={4} className="g-2 g-md-3" style={{ opacity: loading ? 0.5 : 1 }}>
                                    {data.items.map((p) => (
                                        <Col key={p._id}>
                                            <ProductCard product={p} />
                                        </Col>
                                    ))}
                                </Row>
                            )}
                            <Paginator page={page} totalPages={data.pagination.totalPages} onChange={(p) => updateParam({ page: p })} />
                        </>
                    )
                )}
            </Col>
        </Row>
    );
}
