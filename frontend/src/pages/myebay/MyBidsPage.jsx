/**
 * Trang Đấu giá của tôi trong My eBay (hỗ trợ Auto-bid & Thanh toán đơn thắng đấu giá) - 100% Tiếng Việt
 */
import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Image, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { auctionApi } from '../../api/engagement';
import Loading from '../../components/Loading';
import { formatCountdown, formatDate, formatPrice, imageUrl, onImgError } from '../../utils/format';

const STATUS_MAP = {
    winning: { label: 'Đang dẫn đầu', bg: 'success' },
    outbid: { label: 'Đã bị vượt giá', bg: 'warning' },
    won: { label: 'Đã thắng đấu giá', bg: 'primary' },
    lost: { label: 'Đã kết thúc (Chưa thắng)', bg: 'secondary' },
};

export default function MyBidsPage() {
    const [items, setItems] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        auctionApi
            .myBids()
            .then((res) => setItems(res.data.items || []))
            .catch((err) => setError(err.message));
    }, []);

    if (error) return <Alert variant="danger">{error}</Alert>;
    if (!items) return <Loading />;

    return (
        <div>
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                <h3 className="mb-0">Đấu giá của tôi</h3>
                <Link to="/auctions" className="btn btn-outline-primary btn-sm">
                    Xem các phiên đấu giá
                </Link>
            </div>

            {items.length === 0 ? (
                <Alert variant="light" className="border text-center py-4">
                    Bạn chưa tham gia đặt giá cho sản phẩm nào. <Link to="/auctions">Khám phá các phiên đấu giá ngay</Link>
                </Alert>
            ) : (
                <Card className="border shadow-sm">
                    <Table responsive hover className="mb-0 align-middle">
                        <thead className="table-light">
                            <tr>
                                <th>Sản phẩm</th>
                                <th>Giá tối đa bạn đặt</th>
                                <th>Giá hiện tại</th>
                                <th>Thời gian còn lại</th>
                                <th>Trạng thái</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((b) => {
                                const st = STATUS_MAP[b.resultStatus] || STATUS_MAP.outbid;
                                return (
                                    <tr key={b._id}>
                                        <td>
                                            <div className="d-flex align-items-center gap-2">
                                                <Image src={imageUrl(b.product?.images?.[0])} className="thumb-sm" onError={onImgError} />
                                                <div>
                                                    <Link to={`/products/${b.product?._id}`} className="fw-semibold text-decoration-none">
                                                        {b.product?.title}
                                                    </Link>
                                                    <div className="small text-muted">Đặt lúc {formatDate(b.bidDate)}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="fw-bold">{formatPrice(b.myHighestBid)}</td>
                                        <td className="fw-bold text-primary">{formatPrice(b.currentBid)}</td>
                                        <td className="small">{formatCountdown(b.product?.auctionEndTime)}</td>
                                        <td>
                                            <Badge bg={st.bg}>{st.label}</Badge>
                                        </td>
                                        <td className="text-end">
                                            {b.resultStatus === 'won' && !b.alreadyPaid ? (
                                                <Link to={`/checkout?auction=${b.product?._id}`} className="btn btn-sm btn-success rounded-pill px-3">
                                                    Thanh toán ngay
                                                </Link>
                                            ) : b.alreadyPaid && b.auctionWinnerOrderId ? (
                                                <Link to={`/orders/${b.auctionWinnerOrderId}`} className="btn btn-sm btn-outline-success">
                                                    Xem đơn đã đặt
                                                </Link>
                                            ) : (
                                                <Link to={`/products/${b.product?._id}`} className="btn btn-sm btn-outline-primary">
                                                    {b.resultStatus === 'outbid' ? 'Đặt giá lại' : 'Xem phiên'}
                                                </Link>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </Table>
                </Card>
            )}
        </div>
    );
}
