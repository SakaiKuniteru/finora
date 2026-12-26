const crypto = require('node:crypto');
const otpRepository = require('./otp.repository');
const otpSender = require('./otp.sender');

const kenhGuiTheoEnum = {
    '10': 'email',
    '20': 'sms',
    '30': 'zalo'
};

function taoLoi(message, statusCode) {
    const loi = new Error(message);
    loi.statusCode = statusCode;
    return loi;
}

function bamOtp(nguoiDungId, kenh, maOtp) {
    if (!process.env.OTP_SECRET) {
        throw new Error('Chưa cấu hình OTP_SECRET');
    }

    return crypto
        .createHmac('sha256', process.env.OTP_SECRET)
        .update(`${nguoiDungId}:${kenh}:${maOtp}`)
        .digest('hex');
}

async function guiOtp(nguoiDungId, kenh) {
    if (!kenhGuiTheoEnum[kenh]) {
        throw taoLoi('Kênh OTP không hợp lệ', 400);
    }

    const user = await otpRepository.layNguoiDungDangChoXacMinh(
        nguoiDungId
    );

    if (!user || user.trang_thai !== '10') {
        throw taoLoi('Tài khoản không tồn tại hoặc không chờ xác minh', 404);
    }

    const kenhGui = kenhGuiTheoEnum[kenh];
    const den = kenh === '10' ? user.email : user.so_dien_thoai;

    if (!den) {
        throw taoLoi('Tài khoản thiếu thông tin nhận OTP', 400);
    }

    const maOtp = String(crypto.randomInt(0, 1_000_000))
        .padStart(6, '0');

    const maOtpHash = bamOtp(nguoiDungId, kenh, maOtp);

    // Lưu tạm để giữ khóa theo tài khoản; sẽ phục hồi nếu provider gửi lỗi.
    const otpCu = await otpRepository.luuOtpMoi({
        nguoiDungId,
        kenh,
        maOtpHash
    });

    try {
        await otpSender.guiOtp({
            kenh: kenhGui,
            den,
            maOtp,
            nguoiDungId
        });
    } catch (error) {
        try {
            await otpRepository.phucHoiOtpSauGuiThatBai({
                nguoiDungId,
                maOtpHash,
                otpCu
            });
        } catch (loiPhucHoi) {
            console.error(JSON.stringify({
                suKien: 'otp_send_rollback_failed',
                nguoiDungId,
                code: loiPhucHoi.code,
                message: loiPhucHoi.message
            }));
        }

        if (!error.statusCode) error.statusCode = 502;
        throw error;
    }

    await otpRepository.xacNhanGuiOtp({ nguoiDungId, maOtpHash });

    return {
        nguoiDungId,
        kenh,
        otpHetHanSauGiay: 600,
        guiLaiSauGiay: 60
    };
}

async function xacThucOtp(nguoiDungId, kenh, maOtp) {
    const otp = await otpRepository.layOtp(nguoiDungId);

    if (!otp || otp.kenh !== kenh || otp.xac_thuc_luc) {
        throw taoLoi('Không tìm thấy OTP đang chờ xác thực', 400);
    }

    if (new Date(otp.het_han_luc).getTime() <= Date.now()) {
        throw taoLoi('OTP đã hết hạn, hãy yêu cầu gửi mã mới', 400);
    }

    if (otp.so_lan_nhap_sai >= 5) {
        throw taoLoi('Bạn đã nhập sai OTP quá số lần cho phép', 429);
    }

    const maOtpHash = bamOtp(nguoiDungId, kenh, maOtp);
    const hashCu = Buffer.from(otp.ma_otp_hash.trim(), 'hex');
    const hashMoi = Buffer.from(maOtpHash, 'hex');

    if (
        hashCu.length !== hashMoi.length ||
        !crypto.timingSafeEqual(hashCu, hashMoi)
    ) {
        const soLanSai = await otpRepository.tangSoLanNhapSai(
            nguoiDungId,
            kenh
        );

        if (soLanSai >= 5) {
            throw taoLoi('Bạn đã nhập sai OTP 5 lần', 429);
        }

        throw taoLoi('OTP không chính xác', 400);
    }

    const taiKhoan = await otpRepository.xacThucVaKichHoat({
        nguoiDungId,
        kenh,
        maOtpHash
    });

    if (!taiKhoan) {
        throw taoLoi('OTP đã hết hạn hoặc đã được sử dụng', 400);
    }

    return taiKhoan;
}

module.exports = { guiOtp, xacThucOtp };
