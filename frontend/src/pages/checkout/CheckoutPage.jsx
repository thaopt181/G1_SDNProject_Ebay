/**
 * THÀNH VIÊN 4 - HIẾU | Trang đặt hàng (Checkout)
 * FR25 đặt hàng từ giỏ · FR27 chọn phương thức thanh toán · FR30 tính tổng tiền · tích hợp Coupon (TV6) + Địa chỉ (TV3)
 *
 * Luồng:
 *  1. Chọn địa chỉ giao hàng (mặc định chọn sẵn địa chỉ mặc định, có thể thêm nhanh địa chỉ mới)
 *  2. Chọn COD hoặc PayPal
 *  3. (Tuỳ chọn) nhập mã giảm giá
 *  4. Tổng tiền luôn lấy từ server (POST /api/orders/preview) - không tự tính ở client
 *  5. Bấm "Đặt hàng" -> POST /api/orders -> COD: POST /api/payments/cod -> trang xác nhận
 *                                         -> PayPal: POST /api/payments/paypal -> trang PayPal giả lập
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, Card, Col, Form, Image, ListGroup, Row, Spinner } from 'react-bootstrap';
import { addressApi } from '../../api/cart';
import { orderApi, paymentApi } from '../../api/orders';
import { useCart } from '../../context/CartContext';
import AddressFormModal from '../../components/AddressFormModal';
import CouponBox from '../../components/CouponBox';
import Loading from '../../components/Loading';
import Icon from '../../components/Icon';
import { formatPrice, imageUrl, onImgError } from '../../utils/format';

export default function CheckoutPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const auctionProductId = searchParams.get('auction') || undefined;
    const offerId = searchParams.get('offer') || undefined;
    const isDirectMode = Boolean(auctionProductId || offerId);

    const { cart, refreshCart } = useCart();
    const [addresses, setAddresses] = useState(null);
    const [addressId, setAddressId] = useState('');
    const [showAddressModal, setShowAddressModal] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('COD');
    const [coupon, setCoupon] = useState(null); // dữ liệu mã đã áp dụng (từ CouponBox)
    const [note, setNote] = useState('');
    const [preview, setPreview] = useState(null);
    const [error, setError] = useState(null);
    const [placing, setPlacing] = useState(false);

    // Nạp danh sách địa chỉ, chọn sẵn địa chỉ mặc định
    const loadAddresses = (selectId) =>
        addressApi.list().then((res) => {
            setAddresses(res.data);
            const def = res.data.find((a) => a._id === selectId) || res.data.find((a) => a.isDefault) || res.data[0];
            setAddressId(def ? def._id : '');
        });

    useEffect(() => {
        loadAddresses().catch((err) => setError(err.message));
    }, []);

    // FR30: tính lại tổng tiền mỗi khi giỏ hàng, nguồn hàng hoặc mã giảm giá thay đổi
    useEffect(() => {
        if (!isDirectMode && cart.items.length === 0) return;
        orderApi
            .preview({ couponCode: coupon?.code, auctionProductId, offerId })
            .then((res) => {
                setPreview(res.data);
                setError(null);
            })
            .catch((err) => setError(err.message));
    }, [cart, coupon, isDirectMode, auctionProductId, offerId]);

    const placeOrder = async () => {
        setError(null);
        if (!addressId) {
            setError('Vui lòng chọn hoặc thêm địa chỉ giao hàng');
            return;
        }
        setPlacing(true);
        try {
            // FR25, FR26: tạo đơn
            const { data: order } = await orderApi.create({
                addressId,
                paymentMethod,
                couponCode: coupon?.code,
                note,
                auctionProductId,
                offerId,
            });
            if (!isDirectMode) await refreshCart(); // giỏ đã được làm trống ở server

            if (paymentMethod === 'COD') {
                await paymentApi.cod(order._id); // FR28
                navigate(`/order-success/${order._id}`, { replace: true });
            } else {
                const res = await paymentApi.paypal(order._id); // FR29 - B1
                navigate(res.data.approvalUrl, { replace: true });
            }
        } catch (err) {
            const details = (err.data?.errors || []).map((x) => `${x.title}: ${x.message}`).join('; ');
            setError(details ? `${err.message} (${details})` : err.message);
            if (!isDirectMode) refreshCart().catch(() => {});
        } finally {
            setPlacing(false);
        }
    };

    if (!placing && !isDirectMode && cart.items.length === 0) {
        return (
            <div className="text-center py-5">
                <h4>Giỏ hàng trống</h4>
                <Link to="/" className="btn btn-primary mt-2">
                    Mua sắm ngay
                </Link>
            </div>
        );
    }
    if (!addresses) return error ? <Alert variant="danger">{error}</Alert> : <Loading />;

    const summaryItems = preview?.items || (isDirectMode ? [] : cart.items);
    const totalQty = summaryItems.reduce((s, i) => s + (i.quantity || 1), 0);

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <Link to="/cart" className="small text-decoration-none">
                        ← Quay lại giỏ hàng
                    </Link>
                    <h3 className="mb-0 mt-1">Thanh toán đơn hàng</h3>
                </div>
                <div className="d-flex align-items-center gap-2 small bg-light border rounded-pill px-3 py-1">
                    <span className="text-muted">1. Giỏ hàng</span>
                    <span>›</span>
                    <strong className="text-primary">2. Giao hàng &amp; Thanh toán</strong>
                    <span>›</span>
                    <span className="text-muted">3. Hoàn tất</span>
                </div>
            </div>
            {error && <Alert variant="danger">{error}</Alert>}
            <Row className="g-3">
                <Col lg={7}>
                    {/* ===== 1. Địa chỉ giao hàng (TV3) ===== */}
                    <Card className="shadow-sm border-0 mb-3">
                        <Card.Body>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <h5 className="mb-0">1. Địa chỉ giao hàng</h5>
                                <Button size="sm" variant="outline-primary" onClick={() => setShowAddressModal(true)}>
                                    + Thêm địa chỉ
                                </Button>
                            </div>
                            {addresses.length === 0 && <Alert variant="warning">Bạn chưa có địa chỉ, vui lòng thêm địa chỉ giao hàng.</Alert>}
                            {addresses.map((a) => (
                                <Form.Check
                                    key={a._id}
                                    type="radio"
                                    id={`addr-${a._id}`}
                                    name="address"
                                    className="border rounded p-2 ps-5 mb-2"
                                    checked={addressId === a._id}
                                    onChange={() => setAddressId(a._id)}
                                    label={
                                        <span>
                                            <strong>{a.fullName}</strong> · {a.phone} {a.isDefault && <span className="badge bg-primary ms-1">Mặc định</span>}
                                            <br />
                                            <small className="text-muted">
                                                {a.street}, {a.state ? `${a.state}, ` : ''}
                                                {a.city}, {a.country}
                                            </small>
                                        </span>
                                    }
                                />
                            ))}
                        </Card.Body>
                    </Card>

                    {/* ===== 2. Phương thức thanh toán (FR27) ===== */}
                    <Card className="shadow-sm border-0 mb-3">
                        <Card.Body>
                            <h5>2. Phương thức thanh toán</h5>
                            <Form.Check
                                type="radio"
                                id="pm-cod"
                                name="payment"
                                className="border rounded p-2 ps-5 mb-2"
                                checked={paymentMethod === 'COD'}
                                onChange={() => setPaymentMethod('COD')}
                                label={
                                    <span>
                                        <strong>Thanh toán khi nhận hàng (COD)</strong>
                                        <br />
                                        <small className="text-muted">Trả tiền mặt cho người giao hàng</small>
                                    </span>
                                }
                            />
                            <Form.Check
                                type="radio"
                                id="pm-paypal"
                                name="payment"
                                className="border rounded p-2 ps-5"
                                checked={paymentMethod === 'PAYPAL'}
                                onChange={() => setPaymentMethod('PAYPAL')}
                                label={
                                    <span>
                                        <strong>PayPal</strong> <small className="text-muted">(giả lập)</small>
                                        <br />
                                        <small className="text-muted">Chuyển sang trang thanh toán PayPal để xác nhận</small>
                                    </span>
                                }
                            />
                        </Card.Body>
                    </Card>

                    {/* ===== 3. Mã giảm giá (TV6) + ghi chú ===== */}
                    <Card className="shadow-sm border-0">
                        <Card.Body>
                            <h5>3. Ưu đãi & ghi chú</h5>
                            <CouponBox applied={coupon} onApplied={setCoupon} refreshKey={preview?.subtotal || cart.subtotal} />
                            <Form.Group className="mt-3">
                                <Form.Label>Ghi chú cho người bán</Form.Label>
                                <Form.Control as="textarea" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
                            </Form.Group>
                        </Card.Body>
                    </Card>
                </Col>

                {/* ===== Tóm tắt đơn hàng (FR30) ===== */}
                <Col lg={5}>
                    <Card className="shadow-sm border-0 position-sticky" style={{ top: 80 }}>
                        <Card.Body>
                            <h5>Đơn hàng ({totalQty} sản phẩm)</h5>
                            <ListGroup variant="flush" className="mb-3">
                                {summaryItems.map((i) => (
                                    <ListGroup.Item key={i._id || i.productId} className="d-flex gap-2 align-items-center px-0">
                                        <Image src={imageUrl(i.image)} className="thumb-sm" onError={onImgError} />
                                        <div className="flex-grow-1 small">
                                            {i.title}
                                            <div className="text-muted">
                                                {formatPrice(i.price)} × {i.quantity}
                                            </div>
                                        </div>
                                        <strong className="small">{formatPrice(i.lineTotal)}</strong>
                                    </ListGroup.Item>
                                ))}
                            </ListGroup>
                            {preview ? (
                                <>
                                    <div className="d-flex justify-content-between">
                                        <span>Tạm tính</span>
                                        <span>{formatPrice(preview.subtotal)}</span>
                                    </div>
                                    {preview.discount > 0 && (
                                        <div className="d-flex justify-content-between text-success">
                                            <span>Giảm giá ({preview.couponCode})</span>
                                            <span>−{formatPrice(preview.discount)}</span>
                                        </div>
                                    )}
                                    <div className="d-flex justify-content-between">
                                        <span>Phí giao hàng</span>
                                        <span>{preview.shippingFee === 0 ? 'Miễn phí' : formatPrice(preview.shippingFee)}</span>
                                    </div>
                                    <small className="text-muted">Miễn phí giao hàng cho đơn từ {formatPrice(preview.shippingPolicy.freeFrom)}</small>
                                    <hr />
                                    <div className="d-flex justify-content-between fs-5">
                                        <strong>Tổng thanh toán</strong>
                                        <strong className="text-danger">{formatPrice(preview.total)}</strong>
                                    </div>
                                </>
                            ) : (
                                <Loading text="Đang tính tiền..." />
                            )}
                            <Button className="w-100 mt-3 rounded-pill" size="lg" onClick={placeOrder} disabled={placing || !preview || !addressId}>
                                {placing ? <Spinner size="sm" /> : paymentMethod === 'COD' ? 'Xác nhận đặt hàng' : 'Đặt hàng & thanh toán PayPal'}
                            </Button>
                            <div className="mt-3 p-2 rounded bg-light small text-muted d-flex align-items-center gap-2">
                                <Icon name="shield" size={16} className="text-primary flex-shrink-0" />
                                <span>Được bảo vệ bởi chính sách Bảo đảm hoàn tiền eBay trong vòng 30 ngày.</span>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            <AddressFormModal
                show={showAddressModal}
                address={null}
                onHide={() => setShowAddressModal(false)}
                onSaved={(saved) => {
                    setShowAddressModal(false);
                    loadAddresses(saved._id);
                }}
            />
        </>
    );
}
