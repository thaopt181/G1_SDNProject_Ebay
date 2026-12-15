/**
 * Trang Trả giá của tôi (Best Offer) trong My eBay - 100% Tiếng Việt
 */
import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Image, Row } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { offerApi } from '../../api/engagement';
import Loading from '../../components/Loading';
import { formatDate, formatPrice, imageUrl, onImgError } from '../../utils/format';

const OFFER_STATUS_MAP = {
    pending: { label: 'Chờ người bán phản hồi', bg: 'warning' },
    countered: { label: 'Người bán đề nghị giá mới', bg: 'info' },
    accepted: { label: 'Đã chấp nhận - Chờ thanh toán', bg: 'success' },
    declined: { label: 'Đã bị từ chối', bg: 'danger' },
    cancelled: { label: 'Đã huỷ', bg: 'secondary' },
    expired: { label: 'Đã hết hạn', bg: 'secondary' },
    ordered: { label: 'Đã đặt hàng', bg: 'primary' },
};

export default function MyOffersPage() {
    const navigate = useNavigate();
    const [items, setItems] = useState(null);
    const [error, setError] = useState('');
    const [msg, setMsg] = useState(null);
    const [busyId, setBusyId] = useState(null);
    const [counterPrices, setCounterPrices] = useState({});

    const load = useCallback(() => {
        offerApi
            .myOffers()
            .then((res) => setItems(res.data.items || []))
            .catch((err) => setError(err.message));
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const onAcceptCounter = async (offerId) => {
        setBusyId(offerId);
        setMsg(null);
        try {
            const res = await offerApi.acceptCounter(offerId);
            setMsg({ variant: 'success', text: res.message });
            load();
        } catch (err) {
            setMsg({ variant: 'danger', text: err.message });
        } finally {
            setBusyId(null);
        }
    };

    const onCancel = async (offerId) => {
        if (!window.confirm('Rút đề nghị trả giá này?')) return;
        setBusyId(offerId);
        setMsg(null);
        try {
            const res = await offerApi.cancel(offerId);
            setMsg({ variant: 'info', text: res.message });
            load();
        } catch (err) {
            setMsg({ variant: 'danger', text: err.message });
        } finally {
            setBusyId(null);
        }
    };

    const onCounter = async (offer) => {
        const value = Number(counterPrices[offer._id]);
        setBusyId(offer._id);
        setMsg(null);
        try {
            const res = await offerApi.counter(offer._id, value);
            setMsg({ variant: 'success', text: res.message });
            setCounterPrices((current) => ({ ...current, [offer._id]: '' }));
            load();
        } catch (err) {
            setMsg({ variant: 'danger', text: err.message });
        } finally {
            setBusyId(null);
        }
    };

    const onDeclineCounter = async (offerId) => {
        setBusyId(offerId);
        setMsg(null);
        try {
            const res = await offerApi.declineCounter(offerId);
            setMsg({ variant: 'info', text: res.message });
            load();
        } catch (err) {
            setMsg({ variant: 'danger', text: err.message });
        } finally {
            setBusyId(null);
        }
    };

    if (error) return <Alert variant="danger">{error}</Alert>;
    if (!items) return <Loading />;

    return (
        <div>
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                <div>
                    <h3 className="mb-1">Trả giá của tôi (Best Offer)</h3>
                    <p className="text-muted small mb-0">Theo dõi các đề nghị thương lượng giá và thanh toán ngay khi được chấp nhận.</p>
                </div>
                <Link to="/products" className="btn btn-outline-primary btn-sm">
                    Tìm sản phẩm trả giá
                </Link>
            </div>

            {msg && (
                <Alert variant={msg.variant} dismissible onClose={() => setMsg(null)}>
                    {msg.text}
                </Alert>
            )}

            {items.length === 0 ? (
                <Alert variant="light" className="border text-center py-4">
                    Bạn chưa gửi đề nghị trả giá nào. Hãy mở các sản phẩm có nhãn <strong>Có thể trả giá</strong> để thương lượng giá!
                </Alert>
            ) : (
                <div className="d-flex flex-column gap-3">
                    {items.map((o) => {
                        const st = OFFER_STATUS_MAP[o.status] || OFFER_STATUS_MAP.pending;
                        return (
                            <Card key={o._id} className="border shadow-sm">
                                <Card.Header className="bg-light d-flex flex-wrap justify-content-between align-items-center gap-2">
                                    <span className="small text-muted">
                                        Lần đề nghị #{o.attemptNumber}/3 · Gửi lúc {formatDate(o.createdAt)}
                                        {['pending', 'countered'].includes(o.status) && ` · Hết hạn ${formatDate(o.expiresAt)}`}
                                    </span>
                                    <Badge bg={st.bg}>{st.label}</Badge>
                                </Card.Header>
                                <Card.Body>
                                    <Row className="align-items-center g-3">
                                        <Col xs={3} md={2}>
                                            <Link to={`/products/${o.productId?._id}`}>
                                                <Image src={imageUrl(o.productId?.images?.[0])} className="thumb rounded border" onError={onImgError} />
                                            </Link>
                                        </Col>
                                        <Col xs={9} md={6}>
                                            <Link to={`/products/${o.productId?._id}`} className="fw-bold text-decoration-none text-dark">
                                                {o.productId?.title || 'Sản phẩm'}
                                            </Link>
                                            <div className="small text-muted mt-1">
                                                Giá niêm yết: {formatPrice(o.productId?.price)} · Số lượng: {o.quantity}
                                            </div>
                                            <div className="mt-1">
                                                Giá bạn đề xuất: <strong className="text-primary">{formatPrice(o.offerPrice)}</strong>
                                                {o.status === 'countered' && o.counterPrice && (
                                                    <span className="ms-3">
                                                        Giá shop đề nghị: <strong className="text-danger">{formatPrice(o.counterPrice)}</strong>
                                                    </span>
                                                )}
                                            </div>
                                            {o.message && <div className="small text-muted mt-1">Lời nhắn của bạn: “{o.message}”</div>}
                                            {o.sellerReply && <div className="small text-dark bg-light border rounded p-2 mt-2">{o.sellerReply}</div>}
                                        </Col>
                                        <Col md={4} className="d-flex flex-column gap-2">
                                            {o.status === 'countered' && (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        variant="success"
                                                        disabled={busyId === o._id}
                                                        onClick={() => onAcceptCounter(o._id)}
                                                    >
                                                        Đồng ý giá {formatPrice(o.counterPrice)}
                                                    </Button>
                                                    {o.attemptNumber < 3 && (
                                                        <div className="d-flex gap-2">
                                                            <input
                                                                className="form-control form-control-sm"
                                                                type="number"
                                                                min={Number(o.offerPrice) + 0.01}
                                                                max={Number(o.productId?.price) - 0.01}
                                                                step="0.01"
                                                                value={counterPrices[o._id] || ''}
                                                                onChange={(e) => setCounterPrices((current) => ({ ...current, [o._id]: e.target.value }))}
                                                                placeholder="Đề nghị giá khác"
                                                            />
                                                            <Button size="sm" variant="outline-primary" disabled={busyId === o._id || !counterPrices[o._id]} onClick={() => onCounter(o)}>
                                                                Gửi
                                                            </Button>
                                                        </div>
                                                    )}
                                                    <Button
                                                        size="sm"
                                                        variant="outline-danger"
                                                        disabled={busyId === o._id}
                                                        onClick={() => onDeclineCounter(o._id)}
                                                    >
                                                        Từ chối giá của người bán
                                                    </Button>
                                                </>
                                            )}
                                            {o.status === 'accepted' && (
                                                <Button size="sm" variant="primary" onClick={() => navigate(`/checkout?offer=${o._id}`)}>
                                                    Thanh toán ngay ({formatPrice(o.offerPrice * o.quantity)})
                                                </Button>
                                            )}
                                            {o.status === 'pending' && (
                                                <Button
                                                    size="sm"
                                                    variant="outline-danger"
                                                    disabled={busyId === o._id}
                                                    onClick={() => onCancel(o._id)}
                                                >
                                                    Rút đề nghị
                                                </Button>
                                            )}
                                            {o.status === 'ordered' && o.orderId && (
                                                <Link to={`/orders/${o.orderId}`} className="btn btn-sm btn-outline-primary">
                                                    Xem đơn hàng
                                                </Link>
                                            )}
                                        </Col>
                                    </Row>
                                </Card.Body>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
