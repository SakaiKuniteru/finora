const crypto = require('node:crypto');
const repository = require('./thay-doi-tai-khoan.repository');
const otpSender = require('../otp/otp.sender');
const { bamMatKhau, xacMinhMatKhau } = require('./mat-khau');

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

function bamOtp(nguoiDungId, loaiOtp, maOtp) {
    if (!process.env.OTP_SECRET) {
        throw new Error('Chưa cấu hình OTP_SECRET');
    }

    return crypto
        .createHmac('sha256', process.env.OTP_SECRET)
        .update(`${nguoiDungId}:${loaiOtp}:${maOtp}`)
        .digest('hex');
}

function soSanhHash(hashCu, hashMoi) {
    const cu = Buffer.from(hashCu, 'hex');
    const moi = Buffer.from(hashMoi, 'hex');
    return cu.length === moi.length && crypto.timingSafeEqual(cu, moi);
}

function layKenhVaNoiNhan(user, loaiOtp, truongDoi, giaTriMoi) {
    if (!kenhGuiTheoEnum[loaiOtp]) {
        throw taoLoi('Kênh OTP không hợp lệ', 400);
    }

    if (truongDoi === 'email') {
        if (loaiOtp !== '10') {
            throw taoLoi('Đổi email cần gửi OTP qua email', 400);
        }
        return { loaiOtp: '10', noiNhan: giaTriMoi };
    }

    if (truongDoi === 'soDienThoai') {
        if (!['20', '30'].includes(loaiOtp)) {
            throw taoLoi('Đổi số điện thoại cần chọn SMS hoặc Zalo', 400);
        }
        return { loaiOtp, noiNhan: giaTriMoi };
    }

    if (loaiOtp === '10') {
        if (!user.email_da_xac_minh || !user.email) {
            throw taoLoi('Tài khoản chưa có email đã xác minh', 400);
        }
        return { loaiOtp, noiNhan: user.email };
    }

    if (!user.so_dien_thoai_da_xac_minh || !user.so_dien_thoai) {
        throw taoLoi('Tài khoản chưa có số điện thoại đã xác minh', 400);
    }

    return { loaiOtp, noiNhan: user.so_dien_thoai };
}

async function guiYeuCau({ nguoiDungId, duLieu, loai }) {
    const user = await repository.layThongTinBaoMat(nguoiDungId);
    if (!user) throw taoLoi('Không tìm thấy tài khoản đang hoạt động', 404);

    if (!xacMinhMatKhau(duLieu.matKhauHienTai, user.password)) {
        throw taoLoi('Mật khẩu không đúng', 401);
    }

    if (
        loai === 'mat_khau' &&
        xacMinhMatKhau(duLieu.matKhauMoi, user.password)
    ) {
        throw taoLoi('Mật khẩu mới phải khác mật khẩu hiện tại', 400);
    }

    let truongDoi;
    let giaTriMoi;
    let duLieuThayDoi;

    if (loai === 'mat_khau') {
        truongDoi = 'passwordHash';
        giaTriMoi = bamMatKhau(duLieu.matKhauMoi);
        duLieuThayDoi = { passwordHash: giaTriMoi };
    } else {
        truongDoi = ['username', 'email', 'soDienThoai']
            .find((key) => duLieu[key] !== undefined);
        giaTriMoi = duLieu[truongDoi];
        duLieuThayDoi = { [truongDoi]: giaTriMoi };

        if (
            (truongDoi === 'username' && giaTriMoi === user.username) ||
            (truongDoi === 'email' && giaTriMoi === user.email) ||
            (truongDoi === 'soDienThoai' &&
                giaTriMoi === user.so_dien_thoai)
        ) {
            throw taoLoi('Thông tin mới trùng với thông tin hiện tại', 400);
        }
    }

    const dich = layKenhVaNoiNhan(
        user,
        duLieu.loaiOtp,
        truongDoi,
        giaTriMoi
    );

    const maOtp = String(crypto.randomInt(0, 1_000_000))
        .padStart(6, '0');
    const maOtpHash = bamOtp(nguoiDungId, dich.loaiOtp, maOtp);

    const otpCu = await repository.luuYeuCauOtp({
        nguoiDungId,
        loaiOtp: dich.loaiOtp,
        noiNhan: dich.noiNhan,
        duLieuThayDoi,
        maOtpHash
    });

    try {
        await otpSender.guiOtp({
            kenh: kenhGuiTheoEnum[dich.loaiOtp],
            den: dich.noiNhan,
            maOtp,
            nguoiDungId
        });
    } catch (error) {
        try {
            await repository.phucHoiYeuCauOtpSauGuiThatBai({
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

    await repository.xacNhanGuiOtp({ nguoiDungId, maOtpHash });

    return {
        loaiOtp: dich.loaiOtp,
        guiDen: dich.noiNhan,
        otpHetHanSauGiay: 600,
        guiLaiSauGiay: 60
    };
}

async function xacThucYeuCau({ nguoiDungId, maOtp, loai }) {
    const pending = await repository.layYeuCauOtp(nguoiDungId);

    if (!pending) throw taoLoi('Không có yêu cầu đổi thông tin đang chờ', 400);
    if (new Date(pending.het_han_luc).getTime() <= Date.now()) {
        throw taoLoi('OTP đã hết hạn, hãy gửi yêu cầu mới', 400);
    }
    if (pending.so_lan_nhap_sai >= 5) {
        throw taoLoi('Bạn đã nhập sai OTP quá số lần cho phép', 429);
    }

    const duLieu = pending.du_lieu_thay_doi;
    const laDoiMatKhau = Object.keys(duLieu)[0] === 'passwordHash';
    if ((loai === 'mat_khau') !== laDoiMatKhau) {
        throw taoLoi('Yêu cầu OTP không thuộc loại thay đổi này', 400);
    }

    const hashNhap = bamOtp(
        nguoiDungId,
        pending.kenh_otp,
        maOtp
    );

    if (!soSanhHash(pending.ma_otp_hash.trim(), hashNhap)) {
        const soLanSai = await repository.tangSoLanOtpSai(nguoiDungId);
        if (soLanSai >= 5) {
            throw taoLoi('Bạn đã nhập sai OTP 5 lần', 429);
        }
        throw taoLoi('OTP không chính xác', 400);
    }

    try {
        const nguoiDung = await repository.apDungThayDoi({
            nguoiDungId,
            maOtpHash: pending.ma_otp_hash.trim(),
            loai
        });

        if (!nguoiDung) {
            throw taoLoi('OTP đã hết hạn hoặc đã được sử dụng', 400);
        }

        return nguoiDung;
    } catch (error) {
        if (error.code === '23505') {
            const messageTheoConstraint = {
                uq_nguoi_dung_username: 'Username đã được sử dụng',
                uq_nguoi_dung_email: 'Email đã được sử dụng',
                uq_nguoi_dung_so_dien_thoai:
                    'Số điện thoại đã được sử dụng'
            };
            throw taoLoi(
                messageTheoConstraint[error.constraint] ||
                    'Thông tin đăng nhập đã được sử dụng',
                409
            );
        }
        throw error;
    }
}

module.exports = { guiYeuCau, xacThucYeuCau };
