/**
 * PHẦN CHUNG - Làm tròn tiền 2 chữ số thập phân (tránh lỗi số thực kiểu 0.1 + 0.2 = 0.30000000000000004)
 */
const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

module.exports = { round2 };
