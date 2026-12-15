// THÀNH VIÊN 3 - HOÀNG MINH | Ô chọn số lượng có nút - / + (dùng ở giỏ hàng + chi tiết sản phẩm)
import { Button, Form, InputGroup } from 'react-bootstrap';

export default function QuantityInput({ value, onChange, min = 1, max = 99, disabled, size = 'sm' }) {
    const set = (v) => {
        const n = Math.max(min, Math.min(max, Number(v) || min));
        if (n !== value) onChange(n);
    };
    return (
        <InputGroup size={size} style={{ width: 120 }}>
            <Button variant="outline-secondary" onClick={() => set(value - 1)} disabled={disabled || value <= min}>
                −
            </Button>
            <Form.Control className="text-center" type="number" value={value} min={min} max={max} disabled={disabled} onChange={(e) => set(e.target.value)} />
            <Button variant="outline-secondary" onClick={() => set(value + 1)} disabled={disabled || value >= max}>
                +
            </Button>
        </InputGroup>
    );
}
