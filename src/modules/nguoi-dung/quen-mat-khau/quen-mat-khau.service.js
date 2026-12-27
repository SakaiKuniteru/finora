const crypto = require('node:crypto');
const repository = require('./quen-mat-khau.repository');
const otpSender = require('../otp/otp.sender');
const { bamMatKhau } = require('../thay-doi-tai-khoan/mat-khau');
const { enums } = require('../../enum/enum.data');

const kenhGuiTheoLoaiOtp = {
    '10': 'email',
    '20': 'sms',
    '30': 'zalo'
};

function taoLoi(message, statusCode) {
    const loi = new Error(message);
    loi.statusCode = statusCode;
    return loi;
}

function bamOtp(nguoiDungId, loaiOtp, maOtp) {
    if (!process.env.OTP_SECRET) {
        throw new Error('Chưa cấu hình OTP_SECRET');
    }

    return crypto
        .createHmac('sha256', process.env.OTP_SECRET)
        .update(`quen-mat-khau:${nguoiDungId}:${loaiOtp}:${maOtp}`)
        .digest('hex');
}

function soSanhHash(hashCu, hashMoi) {
    const cu = Buffer.from(hashCu.trim(), 'hex');
    const moi = Buffer.from(hashMoi, 'hex');
    return cu.length === moi.length && crypto.timingSafeEqual(cu, moi);
}

function layTenLoaiOtp(loaiOtp) {
    return enums.loaiOtp.find((muc) => muc.value === loaiOtp)?.name;
}

async function guiOtp(duLieu) {
    const user = await repository.timTaiKhoanTheoThongTin(duLieu);
    if (!user) {
        throw taoLoi('Username và thông tin khôi phục không khớp', 404);
    }

    const loaiOtp = duLieu.loaiOtp;
    const den = duLieu.email || duLieu.soDienThoai;
    const maOtp = String(crypto.randomInt(0, 1_000_000))
        .padStart(6, '0');
    const maOtpHash = bamOtp(user.id, loaiOtp, maOtp);
    const otpCu = await repository.luuOtpMoi({
        nguoiDungId: user.id,
        loaiOtp,
        maOtpHash
    });

    try {
        await otpSender.guiOtp({
            kenh: kenhGuiTheoLoaiOtp[loaiOtp],
            den,
            maOtp,
            nguoiDungId: user.id
        });
    } catch (error) {
        try {
            await repository.phucHoiOtpSauGuiThatBai({
                nguoiDungId: user.id,
                maOtpHash,
                otpCu
            });
        } catch (loiPhucHoi) {
            console.error(JSON.stringify({
                suKien: 'quen_mat_khau_otp_rollback_failed',
                nguoiDungId: user.id,
                code: loiPhucHoi.code,
                message: loiPhucHoi.message
            }));
        }

        if (!error.statusCode) error.statusCode = 502;
        throw error;
    }

    await repository.xacNhanGuiOtp({ nguoiDungId: user.id, maOtpHash });

    return {
        loaiOtp,
        tenLoaiOtp: layTenLoaiOtp(loaiOtp),
        otpHetHanSauGiay: 600,
        guiLaiSauGiay: 60
    };
}

async function xacThucOtp({ username, maOtp, loaiOtp }) {
    const user = await repository.timTaiKhoanTheoUsername(username);
    if (!user) throw taoLoi('Không tìm thấy yêu cầu đặt lại mật khẩu', 400);

    const otp = await repository.layOtp(user.id);
    if (!otp) throw taoLoi('Không tìm thấy OTP đang chờ xác nhận', 400);

    if (loaiOtp && loaiOtp !== otp.loai_otp) {
        throw taoLoi('Loại OTP không khớp với yêu cầu đã gửi', 400);
    }
    if (new Date(otp.het_han_luc).getTime() <= Date.now()) {
        throw taoLoi('OTP đã hết hạn, hãy yêu cầu gửi mã mới', 400);
    }
    if (otp.so_lan_nhap_sai >= 5) {
        throw taoLoi('Bạn đã nhập sai OTP quá số lần cho phép', 429);
    }

    const hashNhap = bamOtp(user.id, otp.loai_otp, maOtp);
    if (!soSanhHash(otp.ma_otp_hash, hashNhap)) {
        const soLanSai = await repository.tangSoLanNhapSai(user.id);
        if (soLanSai >= 5) {
            throw taoLoi('Bạn đã nhập sai OTP 5 lần', 429);
        }
        throw taoLoi('OTP không chính xác', 400);
    }

    const tokenDatLaiMatKhau = crypto.randomBytes(32).toString('base64url');
    const maDatLaiMatKhauHash = crypto
        .createHash('sha256')
        .update(tokenDatLaiMatKhau)
        .digest('hex');
    const daXacThuc = await repository.danhDauOtpDaXacThuc({
        nguoiDungId: user.id,
        maOtpHash: otp.ma_otp_hash.trim(),
        maDatLaiMatKhauHash
    });
    if (!daXacThuc) {
        throw taoLoi('OTP đã hết hạn hoặc không còn hợp lệ', 400);
    }

    return {
        id: user.id,
        loaiOtp: otp.loai_otp,
        tokenDatLaiMatKhau,
        hetHanLuc: daXacThuc.het_han_luc
    };
}

async function datLaiMatKhau({ tokenDatLaiMatKhau, matKhau }) {
    const maDatLaiMatKhauHash = crypto
        .createHash('sha256')
        .update(tokenDatLaiMatKhau)
        .digest('hex');
    const nguoiDung = await repository.doiMatKhau({
        maDatLaiMatKhauHash,
        passwordHash: bamMatKhau(matKhau)
    });
    if (!nguoiDung) {
        throw taoLoi(
            'OTP chưa được xác thực hoặc đã hết hạn. Hãy yêu cầu và xác thực OTP mới.',
            400
        );
    }

    return nguoiDung;
}

module.exports = { guiOtp, xacThucOtp, datLaiMatKhau };
