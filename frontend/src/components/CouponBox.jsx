/**
 * THÀNH VIÊN 6 - THẢO | FR42 - FR44 - Ô nhập mã giảm giá (đặt trong trang Checkout của TV4)
 * - Nhập mã + bấm Áp dụng -> gọi /api/coupons/validate -> hiện số tiền giảm
 * - Hiện danh sách mã đang khả dụng, bấm để điền nhanh
 * Props: applied (mã đang áp dụng hoặc null), onApplied(couponData | null)
 */
import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Form, InputGroup } from 'react-bootstrap';
import { couponApi } from '../api/engagement';
import { formatDate, formatPrice } from '../utils/format';

export default function CouponBox({ applied, onApplied, refreshKey }) {
    const [code, setCode] = useState('');
    const [error, setError] = useState(null);
    const [checking, setChecking] = useState(false);
    const [available, setAvailable] = useState([]);

    useEffect(() => {
        couponApi.available().then((res) => setAvailable(res.data)).catch(() => {});
    }, []);

    const apply = async (value) => {
        const target = (value ?? code).trim();
        if (!target) return;
        setChecking(true);
        setError(null);
        try {
            const res = await couponApi.validate(target);
            onApplied(res.data);
            setCode('');
        } catch (err) {
            setError(err.message);
            onApplied(null);
        } finally {
            setChecking(false);
        }
    };

    // Giỏ hàng thay đổi (refreshKey đổi) -> kiểm tra lại mã đang áp dụng
    useEffect(() => {
        if (applied) apply(applied.code);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refreshKey]);

    return (
        <div>
            <Form.Label className="fw-semibold">Mã giảm giá</Form.Label>
            {applied ? (
                <Alert variant="success" className="d-flex justify-content-between align-items-center py-2">
                    <span>
                        <Badge bg="success" className="me-2">
                            {applied.code}
                        </Badge>
                        −{formatPrice(applied.discount)} <small className="text-muted">({applied.appliesTo})</small>
                    </span>
                    <Button size="sm" variant="link" className="text-danger" onClick={() => onApplied(null)}>
                        Bỏ mã
                    </Button>
                </Alert>
            ) : (
                <InputGroup className="mb-2">
                    <Form.Control placeholder="Nhập mã (vd: WELCOME10)" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), apply())} />
                    <Button variant="outline-primary" onClick={() => apply()} disabled={checking || !code.trim()}>
                        {checking ? '...' : 'Áp dụng'}
                    </Button>
                </InputGroup>
            )}
            {error && <div className="text-danger small mb-2">{error}</div>}

            {!applied && available.length > 0 && (
                <div className="small">
                    <div className="text-muted mb-1">Mã khả dụng cho bạn:</div>
                    {available.map((c) => (
                        <div key={c._id} className="border rounded p-2 mb-1 d-flex justify-content-between align-items-center gap-2">
                            <div>
                                <strong>{c.code}</strong> – {c.description}
                                <div className="text-muted">
                                    HSD {formatDate(c.endDate).split(' ')[0]} · {c.appliesTo}
                                </div>
                            </div>
                            <Button size="sm" variant="outline-success" onClick={() => apply(c.code)}>
                                Dùng
                            </Button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
