// THÀNH VIÊN 5 - BÌNH | FR34 - Thanh tiến trình trạng thái đơn hàng
import { ORDER_STATUS } from '../utils/format';

const FLOW = ['pending', 'shipping', 'completed'];

export default function OrderStatusSteps({ status }) {
    if (status === 'cancelled') {
        return <div className="alert alert-secondary py-2 mb-0">Đơn hàng đã bị huỷ</div>;
    }
    const current = FLOW.indexOf(status);
    return (
        <div className="d-flex align-items-center">
            {FLOW.map((step, i) => (
                <div key={step} className="d-flex align-items-center flex-grow-1">
                    <div className="text-center" style={{ minWidth: 80 }}>
                        <div
                            className={`rounded-circle mx-auto d-flex align-items-center justify-content-center text-white ${i <= current ? 'bg-success' : 'bg-secondary bg-opacity-25'}`}
                            style={{ width: 32, height: 32 }}
                        >
                            {i < current || status === 'completed' ? '✓' : i + 1}
                        </div>
                        <small className={i <= current ? 'fw-semibold' : 'text-muted'}>{ORDER_STATUS[step].label}</small>
                    </div>
                    {i < FLOW.length - 1 && <div className={`flex-grow-1 mx-1 ${i < current ? 'bg-success' : 'bg-secondary bg-opacity-25'}`} style={{ height: 3 }} />}
                </div>
            ))}
        </div>
    );
}
