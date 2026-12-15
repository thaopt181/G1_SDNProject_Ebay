// PHẦN CHUNG (TV2 hiển thị, TV6 dùng khi chấm sao) - hiển thị số sao 0-5
export default function StarRating({ value = 0, count, size = '1rem' }) {
    const rounded = Math.round(value);
    return (
        <span style={{ fontSize: size }} title={`${Number(value).toFixed(1)} / 5`}>
            {[1, 2, 3, 4, 5].map((i) => (
                <span key={i} className={`star ${i <= rounded ? '' : 'off'}`}>
                    ★
                </span>
            ))}
            {count !== undefined && <small className="text-muted ms-1">({count})</small>}
        </span>
    );
}
