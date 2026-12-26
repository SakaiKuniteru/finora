const { enums } = require('../enum/enum.data');
const nguoiDungService = require('./nguoi-dung.service');
const otpService = require('./otp/otp.service');
const authService = require('./auth/auth.service');
const thayDoiTaiKhoanService = require(
    './thay-doi-tai-khoan/thay-doi-tai-khoan.service'
);
const {
    dangKySchema,
    dangNhapSchema,
    loaiOtpSchema,
    xacThucOtpSchema,
    themThongTinSchema,
    doiThongTinDangNhapSchema,
    doiMatKhauSchema,
    xacThucDoiThongTinSchema
} = require('./nguoi-dung.validation');

function traLoiValidation(res, ketQua, message) {
    return res.status(400).json({
        code: 1,
        data: ketQua.error.issues.map((muc) => ({
            key: muc.path.join('.'),
            message: muc.message
        })),
        message
    });
}

function thongBaoGuiOtpThatBai(loaiOtp) {
    const loaiOtp = enums.loaiOtp.find((muc) => muc.value === loaiOtp);
    const tenKenh = loaiOtp?.name || 'kênh đã chọn';

    return `Chưa thể gửi OTP qua ${tenKenh} lúc này`;
}

function traLoiLoi(res, error, messageMacDinh) {
    const status = error.statusCode || 500;

    if (status >= 500) {
        console.error(JSON.stringify({
            suKien: 'api_error',
            trace: res.locals.trace,
            status,
            code: error.code,
            constraint: error.constraint,
            message: error.message
        }));
    }

    return res.status(status).json({
        code: 1,
        message: status >= 500 ? messageMacDinh : error.message,
        ...(error.choThemGiay
            ? { choThemGiay: error.choThemGiay }
            : {})
    });
}

async function dangKy(req, res) {
    const ketQua = dangKySchema.safeParse(req.body);
    if (!ketQua.success) {
        return traLoiValidation(res, ketQua, 'Thông tin đăng ký không hợp lệ');
    }

    try {
        const nguoiDung = await nguoiDungService.dangKy(ketQua.data);
        const trangThai = enums.trangThaiTaiKhoan.find(
            (muc) => muc.value === nguoiDung.trangThai
        );

        return res.status(201).json({
            code: 0,
            message: 'Thông tin đã lưu. Hãy chọn kênh nhận OTP để xác minh.',
            data: {
                id: nguoiDung.id,
                trangThaiTaiKhoan: nguoiDung.trangThai,
                tenTrangThaiTaiKhoan: trangThai?.name,
                loaiOtp: enums.loaiOtp
            }
        });
    } catch (error) {
        return traLoiLoi(res, error, 'Chưa thể tạo tài khoản lúc này');
    }
}

async function guiOtp(req, res) {
    const kenhNhap = req.body?.loaiOtp ?? req.body?.kenh;
    const ketQua = loaiOtpSchema.safeParse(kenhNhap);
    if (!ketQua.success) {
        return res.status(400).json({
            code: 1,
            message: 'Loại OTP không hợp lệ',
        });
    }

    try {
        const data = await otpService.guiOtp(req.params.id, ketQua.data);
        return res.status(200).json({ code: 0, message: 'OTP đã được gửi', data });
    } catch (error) {
        return traLoiLoi(
            res,
            error,
            thongBaoGuiOtpThatBai(ketQua.data)
        );
    }
}

async function xacThucOtp(req, res) {
    const body = {
        kenh: req.body?.loaiOtp ?? req.body?.kenh,
        maOtp: req.body?.maOtp
    };
    const ketQua = xacThucOtpSchema.safeParse(body);
    if (!ketQua.success) {
        return traLoiValidation(res, ketQua, 'Thông tin xác thực OTP không hợp lệ');
    }

    try {
        const taiKhoan = await otpService.xacThucOtp(
            req.params.id,
            ketQua.data.kenh,
            ketQua.data.maOtp
        );
        const trangThai = enums.trangThaiTaiKhoan.find(
            (muc) => muc.value === taiKhoan.trang_thai
        );

        return res.status(200).json({
            code: 0,
            message: 'Xác thực thành công, tài khoản đã hoạt động',
            data: {
                id: taiKhoan.id,
                trangThaiTaiKhoan: taiKhoan.trang_thai,
                tenTrangThaiTaiKhoan: trangThai?.name,
                emailDaXacMinh: taiKhoan.email_da_xac_minh,
                soDienThoaiDaXacMinh:
                    taiKhoan.so_dien_thoai_da_xac_minh,
                thoiGianTao: taiKhoan.thoi_gian_tao,
                thoiGianCapNhat: taiKhoan.thoi_gian_cap_nhat
            }
        });
    } catch (error) {
        return traLoiLoi(res, error, 'Chưa thể xác thực OTP lúc này');
    }
}

async function dangNhap(req, res) {
    const ketQua = dangNhapSchema.safeParse(req.body);
    if (!ketQua.success) {
        return traLoiValidation(res, ketQua, 'Thông tin đăng nhập không hợp lệ');
    }

    try {
        const data = await authService.dangNhap(ketQua.data, req.ip);
        return res.status(200).json({
            code: 0,
            message: 'Đăng nhập thành công',
            data
        });
    } catch (error) {
        return traLoiLoi(res, error, 'Chưa thể đăng nhập lúc này');
    }
}

async function dangXuat(req, res) {
    try {
        await authService.dangXuat(req.tokenHash);
        return res.status(200).json({
            code: 0,
            message: 'Đăng xuất thành công'
        });
    } catch (error) {
        return traLoiLoi(res, error, 'Chưa thể đăng xuất lúc này');
    }
}

async function themThongTin(req, res) {
    const ketQua = themThongTinSchema.safeParse(req.body);
    if (!ketQua.success) {
        return traLoiValidation(res, ketQua, 'Thông tin hồ sơ không hợp lệ');
    }

    try {
        const data = await authService.themThongTin(
            req.nguoiDung.id,
            ketQua.data
        );
        return res.status(200).json({
            code: 0,
            message: 'Cập nhật thông tin hồ sơ thành công',
            data
        });
    } catch (error) {
        return traLoiLoi(res, error, 'Chưa thể cập nhật hồ sơ lúc này');
    }
}

async function guiOtpCapNhatTaiKhoan(req, res) {
    const ketQua = doiThongTinDangNhapSchema.safeParse(req.body);
    if (!ketQua.success) {
        return traLoiValidation(res, ketQua, 'Yêu cầu cập nhật tài khoản không hợp lệ');
    }

    try {
        const data = await thayDoiTaiKhoanService.guiYeuCau({
            nguoiDungId: req.nguoiDung.id,
            duLieu: ketQua.data,
            loai: 'tai_khoan'
        });
        return res.status(202).json({
            code: 0,
            message: 'Đã gửi OTP để xác nhận thay đổi tài khoản',
            data
        });
    } catch (error) {
        return traLoiLoi(
            res,
            error,
            thongBaoGuiOtpThatBai(ketQua.data.loaiOtp)
        );
    }
}

async function xacThucCapNhatTaiKhoan(req, res) {
    const ketQua = xacThucDoiThongTinSchema.safeParse(req.body);
    if (!ketQua.success) {
        return traLoiValidation(res, ketQua, 'Mã OTP không hợp lệ');
    }

    try {
        const data = await thayDoiTaiKhoanService.xacThucYeuCau({
            nguoiDungId: req.nguoiDung.id,
            maOtp: ketQua.data.maOtp,
            loai: 'tai_khoan'
        });
        return res.status(200).json({
            code: 0,
            message: 'Đã cập nhật thông tin tài khoản. Hãy đăng nhập lại.',
            data: authService.taoThongTinCongKhai(data)
        });
    } catch (error) {
        return traLoiLoi(res, error, 'Chưa thể xác nhận thay đổi lúc này');
    }
}

async function guiOtpDoiMatKhau(req, res) {
    const ketQua = doiMatKhauSchema.safeParse(req.body);
    if (!ketQua.success) {
        return traLoiValidation(res, ketQua, 'Yêu cầu đổi mật khẩu không hợp lệ');
    }

    try {
        const data = await thayDoiTaiKhoanService.guiYeuCau({
            nguoiDungId: req.nguoiDung.id,
            duLieu: ketQua.data,
            loai: 'mat_khau'
        });
        return res.status(202).json({
            code: 0,
            message: 'Đã gửi OTP để xác nhận đổi mật khẩu',
            data
        });
    } catch (error) {
        return traLoiLoi(
            res,
            error,
            thongBaoGuiOtpThatBai(ketQua.data.loaiOtp)
        );
    }
}

async function xacThucDoiMatKhau(req, res) {
    const ketQua = xacThucDoiThongTinSchema.safeParse(req.body);
    if (!ketQua.success) {
        return traLoiValidation(res, ketQua, 'Mã OTP không hợp lệ');
    }

    try {
        const data = await thayDoiTaiKhoanService.xacThucYeuCau({
            nguoiDungId: req.nguoiDung.id,
            maOtp: ketQua.data.maOtp,
            loai: 'mat_khau'
        });
        return res.status(200).json({
            code: 0,
            message: 'Đổi mật khẩu thành công. Hãy đăng nhập lại.',
            data: authService.taoThongTinCongKhai(data)
        });
    } catch (error) {
        return traLoiLoi(res, error, 'Chưa thể xác nhận đổi mật khẩu lúc này');
    }
}

module.exports = {
    dangKy,
    guiOtp,
    xacThucOtp,
    dangNhap,
    dangXuat,
    themThongTin,
    guiOtpCapNhatTaiKhoan,
    xacThucCapNhatTaiKhoan,
    guiOtpDoiMatKhau,
    xacThucDoiMatKhau
};
