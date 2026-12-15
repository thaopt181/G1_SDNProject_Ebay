/**
 * THÀNH VIÊN 6 - THẢO | FR45, FR46 - Trang thông báo: đơn hàng, khuyến mãi, phản hồi
 * Bấm vào thông báo -> đánh dấu đã đọc + mở trang liên quan.
 */
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Badge, Button, ButtonGroup, ListGroup } from 'react-bootstrap';
import { notificationApi } from '../../api/engagement';
import Paginator from '../../components/Paginator';
import Loading from '../../components/Loading';
import { formatDate } from '../../utils/format';

const TYPES = {
    order: { label: 'Đơn hàng', bg: 'primary' },
    promotion: { label: 'Khuyến mãi', bg: 'danger' },
    feedback: { label: 'Phản hồi', bg: 'success' },
    system: { label: 'Hệ thống', bg: 'secondary' },
};

export default function NotificationPage() {
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [page, setPage] = useState(1);
    const [onlyUnread, setOnlyUnread] = useState(false);

    const load = useCallback(
        () =>
            notificationApi
                .list({ page, limit: 10, unread: onlyUnread ? 'true' : undefined })
                .then((res) => {
                    setData(res.data);
                    window.dispatchEvent(new Event('notifications:changed')); // báo Header cập nhật số chưa đọc
                })
                .catch((err) => setError(err.message)),
        [page, onlyUnread]
    );

    useEffect(() => {
        load();
    }, [load]);

    const onOpen = async (n) => {
        if (!n.isRead) await notificationApi.markRead(n._id).catch(() => {});
        if (n.link) navigate(n.link);
        else load();
    };

    const onReadAll = async () => {
        await notificationApi.markAllRead();
        load();
    };

    if (!data) return error ? <Alert variant="danger">{error}</Alert> : <Loading />;

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <h3 className="mb-0">
                    Thông báo {data.unreadCount > 0 && <Badge bg="danger">{data.unreadCount} chưa đọc</Badge>}
                </h3>
                <div className="d-flex gap-2">
                    <ButtonGroup size="sm">
                        <Button variant={onlyUnread ? 'outline-secondary' : 'secondary'} onClick={() => { setOnlyUnread(false); setPage(1); }}>
                            Tất cả
                        </Button>
                        <Button variant={onlyUnread ? 'secondary' : 'outline-secondary'} onClick={() => { setOnlyUnread(true); setPage(1); }}>
                            Chưa đọc
                        </Button>
                    </ButtonGroup>
                    <Button size="sm" variant="outline-primary" onClick={onReadAll} disabled={data.unreadCount === 0}>
                        Đánh dấu tất cả đã đọc
                    </Button>
                </div>
            </div>

            {data.items.length === 0 ? (
                <Alert variant="light">Không có thông báo nào.</Alert>
            ) : (
                <ListGroup className="shadow-sm">
                    {data.items.map((n) => (
                        <ListGroup.Item key={n._id} action onClick={() => onOpen(n)} className={n.isRead ? '' : 'notification-unread'}>
                            <div className="d-flex justify-content-between gap-2">
                                <div>
                                    <Badge bg={TYPES[n.type]?.bg || 'secondary'} className="me-2">
                                        {TYPES[n.type]?.label || n.type}
                                    </Badge>
                                    <span className={n.isRead ? '' : 'fw-bold'}>{n.title}</span>
                                    {n.message && <div className="small text-muted mt-1">{n.message}</div>}
                                </div>
                                <small className="text-muted text-nowrap">{formatDate(n.createdAt)}</small>
                            </div>
                        </ListGroup.Item>
                    ))}
                </ListGroup>
            )}
            <Paginator page={page} totalPages={data.pagination.totalPages} onChange={setPage} />
        </>
    );
}
