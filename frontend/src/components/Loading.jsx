// PHẦN CHUNG - vòng quay loading
import { Spinner } from 'react-bootstrap';

export default function Loading({ text = 'Đang tải...' }) {
    return (
        <div className="d-flex align-items-center justify-content-center gap-2 py-5 text-muted">
            <Spinner animation="border" size="sm" /> {text}
        </div>
    );
}
