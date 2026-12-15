/**
 * THÀNH VIÊN 6 - THẢO | FR38 - FR41 - Khu vực đánh giá trong trang chi tiết sản phẩm
 * - Thống kê: điểm trung bình, tổng lượt, phân bố 1-5 sao
 * - Danh sách đánh giá (phân trang)
 * - Form gửi / sửa / xoá đánh giá của chính mình (backend kiểm tra đã mua + đã nhận hàng)
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Card, Col, Form, Image, ProgressBar, Row } from 'react-bootstrap';
import { reviewApi } from '../api/engagement';
import { useAuth } from '../context/AuthContext';
import StarRating from './StarRating';
import Paginator from './Paginator';
import { formatDate } from '../utils/format';

// FR39 - chọn số sao bằng cách bấm
function StarInput({ value, onChange }) {
    return (
        <div style={{ fontSize: '1.8rem' }}>
            {[1, 2, 3, 4, 5].map((i) => (
                <span key={i} role="button" className={`star ${i <= value ? '' : 'off'}`} onClick={() => onChange(i)} aria-label={`${i} sao`}>
                    ★
                </span>
            ))}
        </div>
    );
}

export default function ReviewSection({ productId, onChanged }) {
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [page, setPage] = useState(1);
    const [form, setForm] = useState({ rating: 5, comment: '' });
    const [editing, setEditing] = useState(false);
    const [msg, setMsg] = useState(null);

    const load = useCallback(
        () =>
            reviewApi
                .listByProduct(productId, { page, limit: 5 })
                .then((res) => setData(res.data))
                .catch(() => {}),
        [productId, page]
    );

    useEffect(() => {
        load();
    }, [load]);

    const myReview = data?.myReview;

    const submit = async (e) => {
        e.preventDefault();
        setMsg(null);
        try {
            if (myReview) await reviewApi.update(myReview._id, form);
            else await reviewApi.create({ productId, ...form });
            setEditing(false);
            setMsg({ variant: 'success', text: myReview ? 'Đã cập nhật đánh giá' : 'Cảm ơn bạn đã đánh giá!' });
            await load();
            onChanged?.();
        } catch (err) {
            setMsg({ variant: 'danger', text: err.message });
        }
    };

    const remove = async () => {
        if (!window.confirm('Xoá đánh giá của bạn?')) return;
        await reviewApi.remove(myReview._id);
        setForm({ rating: 5, comment: '' });
        await load();
        onChanged?.();
    };

    if (!data) return null;
    const { summary } = data;

    return (
        <Card className="border-0 shadow-sm mt-4" id="reviews">
            <Card.Body>
                <h5>Đánh giá sản phẩm</h5>
                <Row className="g-3 align-items-center mb-3">
                    <Col md={3} className="text-center">
                        <div className="display-5 fw-bold">{summary.average.toFixed(1)}</div>
                        <StarRating value={summary.average} />
                        <div className="text-muted small">{summary.total} đánh giá</div>
                    </Col>
                    <Col md={5}>
                        {[5, 4, 3, 2, 1].map((s) => (
                            <div key={s} className="d-flex align-items-center gap-2 small">
                                <span style={{ width: 40 }}>{s} ★</span>
                                <ProgressBar now={summary.total ? (summary.distribution[s] / summary.total) * 100 : 0} className="flex-grow-1" variant="warning" style={{ height: 8 }} />
                                <span style={{ width: 24 }}>{summary.distribution[s]}</span>
                            </div>
                        ))}
                    </Col>
                    <Col md={4}>
                        {/* ===== Form đánh giá ===== */}
                        {!user && (
                            <div className="small">
                                <Link to="/login">Đăng nhập</Link> để đánh giá sản phẩm bạn đã mua.
                            </div>
                        )}
                        {user && myReview && !editing && (
                            <div className="small">
                                Bạn đã đánh giá <StarRating value={myReview.rating} size="0.9rem" />
                                <div className="d-flex gap-2 mt-1">
                                    <Button size="sm" variant="outline-primary" onClick={() => { setForm({ rating: myReview.rating, comment: myReview.comment }); setEditing(true); }}>
                                        Sửa
                                    </Button>
                                    <Button size="sm" variant="outline-danger" onClick={remove}>
                                        Xoá
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Col>
                </Row>

                {msg && <Alert variant={msg.variant}>{msg.text}</Alert>}

                {user && (!myReview || editing) && (
                    <Form onSubmit={submit} className="border rounded p-3 mb-3 bg-light">
                        <div className="fw-semibold">{myReview ? 'Sửa đánh giá của bạn' : 'Viết đánh giá (dành cho người đã mua)'}</div>
                        <StarInput value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
                        <Form.Control as="textarea" rows={3} maxLength={1000} placeholder="Chia sẻ cảm nhận của bạn về sản phẩm..." value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} className="mb-2" />
                        <div className="d-flex gap-2">
                            <Button type="submit">{myReview ? 'Lưu' : 'Gửi đánh giá'}</Button>
                            {editing && (
                                <Button variant="secondary" onClick={() => setEditing(false)}>
                                    Huỷ
                                </Button>
                            )}
                        </div>
                    </Form>
                )}

                {/* ===== Danh sách đánh giá (FR41) ===== */}
                {data.items.length === 0 && <div className="text-muted">Chưa có đánh giá nào.</div>}
                {data.items.map((r) => (
                    <div key={r._id} className="border-top py-3 d-flex gap-3">
                        <Image src={r.reviewerId?.avatarURL || `https://placehold.co/40x40?text=${r.reviewerId?.username?.[0] || 'U'}`} roundedCircle width={40} height={40} />
                        <div>
                            <div className="fw-semibold">{r.reviewerId?.username || 'Người dùng'}</div>
                            <StarRating value={r.rating} size="0.85rem" /> <small className="text-muted">{formatDate(r.createdAt)}</small>
                            {r.comment && <div className="mt-1">{r.comment}</div>}
                        </div>
                    </div>
                ))}
                <Paginator page={page} totalPages={data.pagination.totalPages} onChange={setPage} />
            </Card.Body>
        </Card>
    );
}
