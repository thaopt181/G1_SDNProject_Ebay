// controllers/user.controller.js
const User = require('../models/User.model');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sendEmail = require('../utils/sendEmail');
// Hàm xử lý logic đăng ký (ĐÃ CẬP NHẬT)
exports.registerUser = async (req, res) => {
    try {
        // Nhận thêm 'username' từ req.body
        const { username, email, password } = req.body;

        // 1. Kiểm tra dữ liệu đầu vào
        if (!username || !email || !password) {
            return res.status(400).json({ message: 'Vui lòng cung cấp username, email và mật khẩu.' });
        }

        // 2. Kiểm tra xem email hoặc username đã tồn tại chưa
        const existingUser = await User.findOne({ $or: [{ email }, { username }] });
        if (existingUser) {
            return res.status(400).json({ message: 'Email hoặc Username này đã được sử dụng.' });
        }

        // 3. Tạo người dùng mới
        const newUser = new User({
            username,
            email,
            password
            // Role sẽ tự động là 'buyer' (mặc định)
        });

        // 4. Lưu người dùng vào DB
        await newUser.save();

        // 5. Trả về thành công
        res.status(201).json({
            message: 'Đăng ký thành công!',
            userId: newUser._id,
            username: newUser.username
        });

    } catch (error) {
        console.error('Lỗi khi đăng ký người dùng:', error);
        res.status(500).json({ message: 'Đã xảy ra lỗi phía máy chủ.' });
    }
};

// Hàm xử lý logic đăng nhập 
exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. Kiểm tra email và password
        if (!email || !password) {
            return res.status(400).json({ message: 'Vui lòng cung cấp email và mật khẩu.' });
        }

        // 2. Tìm người dùng trong DB
        // Chúng ta dùng .select('+password') vì trong model, 
        // có thể chúng ta sẽ ẩn mật khẩu khi truy vấn
        // (Hiện tại chưa ẩn, nhưng đây là cách làm tốt)
        const user = await User.findOne({ email }).select('+password');

        if (!user) {
            return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng.' });
        }

        // 3. So sánh mật khẩu (sử dụng hàm chúng ta đã tạo trong model)
        const isMatch = await user.comparePassword(password);

        if (!isMatch) {
            return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng.' });
        }

        // 4. Nếu mật khẩu khớp, tạo JWT 
        const payload = {
            userId: user._id,
            role: user.role
        };

        const token = jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '1d' } // Token hết hạn sau 1 ngày
        );

        // 5. Trả token về cho client
        res.status(200).json({
            message: 'Đăng nhập thành công!',
            token: token,
            user: {
                userId: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                avatarURL: user.avatarURL
            }
        });

    } catch (error) {
        console.error('Lỗi khi đăng nhập:', error);
        res.status(500).json({ message: 'Đã xảy ra lỗi phía máy chủ.' });
    }
};

// === HÀM MỚI 1 (Admin) ===
// @desc    Lấy tất cả người dùng (Admin)
// @route   GET /api/users
// @access  Private/Admin
exports.getAllUsers = async (req, res) => {
    try {
        // Lấy tất cả user, trừ password, sắp xếp theo tên
        const users = await User.find({}).select('-password').sort({ username: 1 });
        res.status(200).json(users);
    } catch (error) {
        console.error('Lỗi khi lấy danh sách user:', error);
        res.status(500).json({ message: 'Lỗi máy chủ.' });
    }
};

// === HÀM MỚI 2 (Admin) ===
// @desc    Cập nhật thông tin user bởi Admin (ví dụ: đổi role)
// @route   PUT /api/users/:id/admin
// @access  Private/Admin
exports.updateUserByAdmin = async (req, res) => {
    const { role } = req.body; // Chỉ cho phép admin đổi role (tạm thời)
    const userId = req.params.id;

    // Kiểm tra xem role có hợp lệ không
    if (role && !['buyer', 'seller', 'admin'].includes(role)) {
        return res.status(400).json({ message: 'Vai trò không hợp lệ.' });
    }

    try {
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'Không tìm thấy người dùng.' });
        }

        // Cập nhật role nếu được cung cấp
        user.role = role || user.role;

        await user.save();
        res.status(200).json({
            _id: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
        });

    } catch (error) {
        console.error('Lỗi khi admin cập nhật user:', error);
        res.status(500).json({ message: 'Lỗi máy chủ.' });
    }
};

// === HÀM MỚI (User tự cập nhật) ===
// @desc    Cập nhật thông tin cá nhân (Nhóm 1)
// @route   PUT /api/users/profile
// @access  Private
exports.updateMyProfile = async (req, res) => {
    // Chỉ cho phép cập nhật username và avatarURL (tạm thời)
    // Cập nhật email/password sẽ phức tạp hơn (cần xác nhận)
    const { username, avatarURL } = req.body;
    const userId = req.user._id; // Lấy từ middleware 'protect'

    try {
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'Không tìm thấy người dùng.' });
        }

        // Kiểm tra xem username mới có bị trùng không (nếu có thay đổi)
        if (username && username !== user.username) {
            const existingUser = await User.findOne({ username });
            if (existingUser) {
                return res.status(400).json({ message: 'Username này đã được sử dụng.' });
            }
            user.username = username;
        }

        // Cập nhật avatarURL (nếu có)
        // Dùng ?? null để cho phép xóa avatar
        user.avatarURL = avatarURL ?? user.avatarURL;

        const updatedUser = await user.save();

        // Trả về thông tin user đã cập nhật (không có password)
        res.status(200).json({
            _id: updatedUser._id,
            username: updatedUser.username,
            email: updatedUser.email,
            role: updatedUser.role,
            avatarURL: updatedUser.avatarURL
        });

    } catch (error) {
        console.error('Lỗi cập nhật profile:', error);
        res.status(500).json({ message: 'Lỗi máy chủ.' });
    }
};

const MAX_RESET_OTP_ATTEMPTS = 5;
const RESET_OTP_EXPIRY_MS = 10 * 60 * 1000;

const hashOtp = (otp) => crypto.createHash('sha256').update(String(otp)).digest('hex');

const safeCompareHex = (a, b) => {
    if (!a || !b || a.length !== b.length) return false;
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
};

// @desc    Gửi mã OTP quên mật khẩu qua email
// @route   POST /api/users/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email || typeof email !== 'string' || !email.trim()) {
            return res.status(400).json({ message: 'Vui lòng nhập email.' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await User.findOne({ email: normalizedEmail });

        const genericSuccessMessage = 'Nếu email tồn tại trong hệ thống, mã xác nhận đã được gửi.';

        if (!user) {
            return res.status(200).json({ message: genericSuccessMessage });
        }

        const otp = crypto.randomInt(100000, 1000000).toString();
        user.resetPasswordOtpHash = hashOtp(otp);
        user.resetPasswordExpires = new Date(Date.now() + RESET_OTP_EXPIRY_MS);
        user.resetPasswordAttempts = 0;
        await user.save();

        try {
            const emailResult = await sendEmail({
                to: user.email,
                subject: 'eBay Clone - Mã xác nhận đặt lại mật khẩu',
                text: `Xin chào ${user.username},\n\nMã OTP đặt lại mật khẩu của bạn là: ${otp}\nMã có hiệu lực trong 10 phút.\n\nNếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.`,
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
                        <h2 style="color: #191919; margin-top: 0;">Đặt lại mật khẩu</h2>
                        <p>Xin chào <strong>${user.username}</strong>,</p>
                        <p>Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản eBay Clone. Vui lòng sử dụng mã OTP dưới đây:</p>
                        <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #3665f3; background: #f3f6ff; padding: 14px 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
                            ${otp}
                        </div>
                        <p style="color: #555; font-size: 13px;">Mã xác nhận có hiệu lực trong <strong>10 phút</strong>. Không chia sẻ mã này cho bất kỳ ai.</p>
                        <p style="color: #777; font-size: 12px;">Nếu bạn không thực hiện yêu cầu này, bạn có thể bỏ qua email.</p>
                    </div>
                `,
            });

            const responsePayload = { message: genericSuccessMessage };
            if (process.env.NODE_ENV !== 'production' && emailResult.mode === 'dev_console') {
                responsePayload.devOtp = otp;
            }
            return res.status(200).json(responsePayload);
        } catch (mailError) {
            user.resetPasswordOtpHash = undefined;
            user.resetPasswordExpires = undefined;
            user.resetPasswordAttempts = 0;
            await user.save();
            console.error('Lỗi gửi email quên mật khẩu:', mailError);
            return res.status(500).json({ message: 'Không thể gửi email xác nhận. Vui lòng thử lại sau.' });
        }
    } catch (error) {
        console.error('Lỗi forgotPassword:', error);
        return res.status(500).json({ message: 'Đã xảy ra lỗi phía máy chủ.' });
    }
};

// @desc    Xác thực mã OTP đặt lại mật khẩu
// @route   POST /api/users/verify-reset-otp
// @access  Public
exports.verifyResetOtp = async (req, res) => {
    try {
        const { email, otp } = req.body;
        if (!email || typeof email !== 'string' || !otp || typeof otp !== 'string') {
            return res.status(400).json({ message: 'Vui lòng cung cấp email và mã xác nhận.' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const trimmedOtp = otp.trim();

        const user = await User.findOne({ email: normalizedEmail })
            .select('+resetPasswordOtpHash +resetPasswordExpires +resetPasswordAttempts');

        if (!user || !user.resetPasswordOtpHash || !user.resetPasswordExpires) {
            return res.status(400).json({ message: 'Mã xác nhận không hợp lệ hoặc đã hết hạn.' });
        }

        if (user.resetPasswordExpires < new Date()) {
            user.resetPasswordOtpHash = undefined;
            user.resetPasswordExpires = undefined;
            user.resetPasswordAttempts = 0;
            await user.save();
            return res.status(400).json({ message: 'Mã xác nhận đã hết hạn. Vui lòng yêu cầu mã mới.' });
        }

        if ((user.resetPasswordAttempts || 0) >= MAX_RESET_OTP_ATTEMPTS) {
            user.resetPasswordOtpHash = undefined;
            user.resetPasswordExpires = undefined;
            user.resetPasswordAttempts = 0;
            await user.save();
            return res.status(429).json({ message: 'Bạn đã nhập sai mã quá nhiều lần. Vui lòng yêu cầu mã mới.' });
        }

        const submittedHash = hashOtp(trimmedOtp);
        if (!safeCompareHex(submittedHash, user.resetPasswordOtpHash)) {
            user.resetPasswordAttempts = (user.resetPasswordAttempts || 0) + 1;
            await user.save();
            return res.status(400).json({ message: 'Mã xác nhận không đúng.' });
        }

        const resetToken = jwt.sign(
            {
                userId: user._id,
                purpose: 'password_reset',
                otpHashPrefix: user.resetPasswordOtpHash.slice(0, 16),
            },
            process.env.JWT_SECRET,
            { expiresIn: '10m' }
        );

        return res.status(200).json({
            message: 'Xác thực mã OTP thành công.',
            resetToken,
        });
    } catch (error) {
        console.error('Lỗi verifyResetOtp:', error);
        return res.status(500).json({ message: 'Đã xảy ra lỗi phía máy chủ.' });
    }
};

// @desc    Đặt lại mật khẩu mới sau khi xác thực OTP
// @route   POST /api/users/reset-password
// @access  Public
exports.resetPassword = async (req, res) => {
    try {
        const { resetToken, newPassword, confirmPassword } = req.body;

        if (!resetToken || !newPassword) {
            return res.status(400).json({ message: 'Vui lòng cung cấp đầy đủ thông tin đặt lại mật khẩu.' });
        }

        if (typeof newPassword !== 'string' || newPassword.length < 6) {
            return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
        }

        if (confirmPassword !== undefined && newPassword !== confirmPassword) {
            return res.status(400).json({ message: 'Mật khẩu xác nhận không khớp.' });
        }

        let decoded;
        try {
            decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
        } catch (err) {
            return res.status(400).json({ message: 'Phiên đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.' });
        }

        if (decoded.purpose !== 'password_reset' || !decoded.userId || !decoded.otpHashPrefix) {
            return res.status(400).json({ message: 'Token đặt lại mật khẩu không hợp lệ.' });
        }

        const user = await User.findById(decoded.userId)
            .select('+resetPasswordOtpHash +resetPasswordExpires +resetPasswordAttempts +password');

        if (
            !user ||
            !user.resetPasswordOtpHash ||
            !user.resetPasswordExpires ||
            user.resetPasswordExpires < new Date() ||
            user.resetPasswordOtpHash.slice(0, 16) !== decoded.otpHashPrefix
        ) {
            return res.status(400).json({ message: 'Phiên đặt lại mật khẩu đã hết hạn hoặc đã được sử dụng.' });
        }

        user.password = newPassword;
        user.resetPasswordOtpHash = undefined;
        user.resetPasswordExpires = undefined;
        user.resetPasswordAttempts = 0;
        await user.save();

        return res.status(200).json({
            message: 'Đặt lại mật khẩu thành công! Vui lòng đăng nhập với mật khẩu mới.',
        });
    } catch (error) {
        console.error('Lỗi resetPassword:', error);
        return res.status(500).json({ message: 'Đã xảy ra lỗi phía máy chủ.' });
    }
};