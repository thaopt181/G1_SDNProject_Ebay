/**
 * THÀNH VIÊN 5 - BÌNH | FR36 - Danh sách yêu cầu hoàn trả + trạng thái xử lý
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Badge, Table } from 'react-bootstrap';
import { returnApi } from '../../api/orders';
import Loading from '../../components/Loading';
import { formatDate, formatPrice, RETURN_REASONS, RETURN_STATUS } from '../../utils/format';

export default function ReturnListPage() {
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        returnApi
            .list()
            .then((res) => setData(res.data))
            .catch((err) => setError(err.message));
    }, []);

    if (!data) return error ? <Alert variant="danger">{error}</Alert> : <Loading />;

    return (
        <>
            <h3 className="mb-3">Yêu cầu hoàn trả</h3>
            <p className="text-muted small">Bạn có thể yêu cầu hoàn trả trong vòng {data.returnWindowDays} ngày kể từ khi đơn hàng hoàn thành.</p>
            {data.items.length === 0 ? (
                <Alert variant="light">Bạn chưa gửi yêu cầu hoàn trả nào.</Alert>
            ) : (
                <Table responsive hover className="bg-white shadow-sm">
                    <thead>
                        <tr>
                            <th>Đơn hàng</th>
                            <th>Lý do</th>
                            <th>Ngày gửi</th>
                            <th>Giá trị đơn</th>
                            <th>Trạng thái</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.items.map((r) => (
                            <tr key={r._id}>
                                <td>
                                    <Link to={`/returns/${r._id}`}>#{r.orderCode}</Link>
                                </td>
                                <td>{RETURN_REASONS[r.reason]}</td>
                                <td className="text-nowrap">{formatDate(r.createdAt)}</td>
                                <td>{formatPrice(r.orderId?.totalPrice)}</td>
                                <td>
                                    <Badge bg={RETURN_STATUS[r.status].variant}>{RETURN_STATUS[r.status].label}</Badge>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            )}
        </>
    );
}
