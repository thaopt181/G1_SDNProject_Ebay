/**
 * ============================================================================
 * THÀNH VIÊN 3 - HOÀNG MINH | ĐỊA CHỈ GIAO HÀNG (ADDRESS)
 * ----------------------------------------------------------------------------
 *      Danh sách địa chỉ      GET    /api/addresses
 * FR21 Thêm địa chỉ           POST   /api/addresses
 * FR22 Sửa địa chỉ            PUT    /api/addresses/:id
 * FR23 Xoá địa chỉ            DELETE /api/addresses/:id
 * FR24 Chọn mặc định          PATCH  /api/addresses/:id/default
 *
 * Quy tắc:
 *  - Địa chỉ đầu tiên tự động là mặc định.
 *  - Luôn chỉ có tối đa 1 địa chỉ mặc định (đặt cái mới -> bỏ cái cũ; DB còn có unique index chặn thêm).
 *  - Xoá địa chỉ mặc định -> địa chỉ mới nhất còn lại thành mặc định.
 *  - Chỉ thao tác được địa chỉ của chính mình (lọc theo userId). Địa chỉ người khác -> 404.
 * ============================================================================
 */
const Address = require('../models/Address');
const AppError = require('../utils/AppError');

const MAX_ADDRESSES = 10;
const PHONE_REGEX = /^[0-9+\-\s]{8,20}$/;
const FIELDS = ['fullName', 'phone', 'street', 'city', 'state', 'country'];

// Kiểm tra dữ liệu địa chỉ. partial = true khi cập nhật (chỉ kiểm tra field được gửi lên)
const validateAddress = (body, partial = false) => {
    const errors = [];
    const required = ['fullName', 'phone', 'street', 'city'];
    required.forEach((f) => {
        if ((!partial || body[f] !== undefined) && !String(body[f] || '').trim()) {
            errors.push({ field: f, message: `${f} là bắt buộc` });
        }
    });
    if (body.phone !== undefined && String(body.phone).trim() && !PHONE_REGEX.test(String(body.phone).trim())) {
        errors.push({ field: 'phone', message: 'Số điện thoại không hợp lệ' });
    }
    if (errors.length) throw new AppError(400, 'Thông tin địa chỉ không hợp lệ', errors);

    const data = {};
    FIELDS.forEach((f) => {
        if (body[f] !== undefined) data[f] = String(body[f]).trim();
    });
    return data;
};

const findOwnAddress = async (id, userId) => {
    const address = await Address.findOne({ _id: id, userId });
    if (!address) throw new AppError(404, 'Không tìm thấy địa chỉ');
    return address;
};

// Bỏ cờ mặc định của các địa chỉ khác
const unsetOtherDefaults = (userId, exceptId) =>
    Address.updateMany({ userId, isDefault: true, ...(exceptId ? { _id: { $ne: exceptId } } : {}) }, { $set: { isDefault: false } });

// Danh sách địa chỉ: mặc định đứng đầu, sau đó mới nhất
exports.getAddresses = async (req, res) => {
    const addresses = await Address.find({ userId: req.user._id }).sort({ isDefault: -1, createdAt: -1 }).lean();
    res.json({ success: true, data: addresses });
};

// FR21 - Thêm địa chỉ mới
exports.createAddress = async (req, res) => {
    const data = validateAddress(req.body);
    const count = await Address.countDocuments({ userId: req.user._id });
    if (count >= MAX_ADDRESSES) throw new AppError(400, `Mỗi tài khoản tối đa ${MAX_ADDRESSES} địa chỉ`);

    const isDefault = count === 0 || req.body.isDefault === true || req.body.isDefault === 'true';
    if (isDefault) await unsetOtherDefaults(req.user._id);

    const address = await Address.create({ ...data, userId: req.user._id, isDefault });
    res.status(201).json({ success: true, message: 'Đã thêm địa chỉ', data: address });
};

// FR22 - Cập nhật địa chỉ
exports.updateAddress = async (req, res) => {
    const address = await findOwnAddress(req.params.id, req.user._id);
    Object.assign(address, validateAddress(req.body, true));

    // Chỉ cho BẬT mặc định ở đây. Muốn bỏ mặc định thì chọn địa chỉ khác làm mặc định.
    if ((req.body.isDefault === true || req.body.isDefault === 'true') && !address.isDefault) {
        await unsetOtherDefaults(req.user._id, address._id);
        address.isDefault = true;
    }
    await address.save();
    res.json({ success: true, message: 'Đã cập nhật địa chỉ', data: address });
};

// FR23 - Xoá địa chỉ
exports.deleteAddress = async (req, res) => {
    const address = await findOwnAddress(req.params.id, req.user._id);
    await address.deleteOne();

    // Xoá địa chỉ mặc định -> chọn địa chỉ mới nhất còn lại làm mặc định
    if (address.isDefault) {
        const next = await Address.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
        if (next) {
            next.isDefault = true;
            await next.save();
        }
    }
    res.json({ success: true, message: 'Đã xoá địa chỉ' });
};

// FR24 - Đặt làm địa chỉ mặc định
exports.setDefaultAddress = async (req, res) => {
    const address = await findOwnAddress(req.params.id, req.user._id);
    if (!address.isDefault) {
        await unsetOtherDefaults(req.user._id, address._id);
        address.isDefault = true;
        await address.save();
    }
    res.json({ success: true, message: 'Đã đặt làm địa chỉ mặc định', data: address });
};
