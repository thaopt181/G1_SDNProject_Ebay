/**
 * THÀNH VIÊN 5 - BÌNH | FR36 - Chi tiết yêu cầu hoàn trả (theo dõi tiến trình xử lý)
 */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Badge, Card, Image, ListGroup } from 'react-bootstrap';
import { returnApi } from '../../api/orders';
import Loading from '../../components/Loading';
import { formatDate, formatPrice, imageUrl, RETURN_REASONS, RETURN_STATUS } from '../../utils/format';

const STEPS = ['pending', 'approved', 'completed'];

export default function ReturnDetailPage() {
    const { id } = useParams();
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        returnApi
            .getById(id)
            .then((res) => setData(res.data))
            .catch((err) => setError(err.message));
    }, [id]);

    if (error) return <Alert variant="danger">{error}</Alert>;
    if (!data) return <Loading />;

    const status = RETURN_STATUS[data.status];
    const stepIndex = STEPS.indexOf(data.status);

    return (
        <>
            <Link to="/returns" className="small">
                ← Yêu cầu hoàn trả
            </Link>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <h3 className="mb-0">Hoàn trả đơn #{data.orderCode}</h3>
                <Badge bg={status.variant} className="fs-6">
                    {status.label}
                </Badge>
            </div>

            <Card className="shadow-sm border-0 mb-3">
                <Card.Body>
                    {data.status === 'rejected' ? (
                        <Alert variant="danger" className="mb-0">
                            Yêu cầu đã bị từ chối. {data.resolutionNote}
                        </Alert>
                    ) : (
                        <div className="d-flex justify-content-between text-center">
                            {STEPS.map((s, i) => (
                                <div key={s} className={i <= stepIndex ? 'fw-semibold text-success' : 'text-muted'}>
                                    {i <= stepIndex ? '●' : '○'} {RETURN_STATUS[s].label}
                                </div>
                            ))}
                        </div>
                    )}
                </Card.Body>
            </Card>

            <Card className="shadow-sm border-0 mb-3">
                <Card.Body>
                    <div>
                        <strong>Lý do:</strong> {RETURN_REASONS[data.reason]}
                    </div>
                    {data.description && (
                        <div>
                            <strong>Mô tả:</strong> {data.description}
                        </div>
                    )}
                    <div className="small text-muted">Gửi lúc {formatDate(data.createdAt)} · Cập nhật {formatDate(data.updatedAt)}</div>
                    {data.resolutionNote && data.status !== 'rejected' && <div className="text-success mt-2">Phản hồi: {data.resolutionNote}</div>}
                </Card.Body>
            </Card>

            <Card className="shadow-sm border-0">
                <Card.Header className="bg-white d-flex justify-content-between">
                    <span className="fw-semibold">Sản phẩm trong đơn</span>
                    <Link to={`/orders/${data.orderId?._id}`}>Xem đơn hàng</Link>
                </Card.Header>
                <ListGroup variant="flush">
                    {data.items.map((i) => (
                        <ListGroup.Item key={i._id} className="d-flex gap-3 align-items-center">
                            <Image src={imageUrl(i.image)} className="thumb-sm" />
                            <div className="flex-grow-1">{i.title}</div>
                            <span>
                                {formatPrice(i.unitPrice)} × {i.quantity}
                            </span>
                        </ListGroup.Item>
                    ))}
                </ListGroup>
            </Card>
        </>
    );
}
