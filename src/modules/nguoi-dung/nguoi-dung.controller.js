const service = require('./nguoi-dung.service');
const otpService = require('./nguoi-dung.otp.service');
const {
    dangKySchema,
    kenhOtpSchema,
    xacThucOtpSchema
} = require('./nguoi-dung.validation');

async function dangKy(req, res) {
    const ketQuaKiemTra = dangKySchema.safeParse(req.body);

    if (!ketQuaKiemTra.success) {
        return res.status(400).json({
            thanhCong: false,
            thongBao: 'Thông tin đăng ký không hợp lệ',
            loi: ketQuaKiemTra.error.issues.map((muc) => ({
                truong: muc.path.join('.'),
                thongBao: muc.message
            }))
        });
    }

    try {
        const nguoiDung = await service.dangKy(ketQuaKiemTra.data);

        const data = {
            ...nguoiDung,

            tenGioiTinh: enums.gioiTinh.find(
                (muc) => muc.value === nguoiDung.gioiTinh
            )?.name,

            tenNgonNgu: enums.ngonNgu.find(
                (muc) => muc.value === nguoiDung.ngonNgu
            )?.name,

            tenLoaiTien: enums.loaiTien.find(
                (muc) => muc.value === nguoiDung.loaiTien
            )?.name
        };

        return res.status(201).json({
            code: 0,
            message: 'Thông tin đã được lưu. Vui lòng chọn hình thức nhận OTP để xác minh.',
            data: {
                id: nguoiDung.id,
                trangThaiTaiKhoan: '10',
                kenhOtp: ['10', '20', '30']
            }
        });
    } catch (error) {
        if (error.statusCode === 409) {
            return res.status(409).json({
                code: 1,
                message: error.message
            });
        }

        console.error('Lỗi đăng ký người dùng:', error.message);

        return res.status(500).json({
            code: 1,
            message: 'Chưa thể tạo tài khoản lúc này'
        });
    }
}

async function guiOtp(req, res) {
    const kiemTraKenh = kenhOtpSchema.safeParse(req.body?.kenh);

    if (!kiemTraKenh.success) {
        return res.status(400).json({
            code: 1,
            message: 'Kênh OTP phải là EMAIL, SMS hoặc ZALO'
        });
    }

    try {
        const data = await otpService.guiOtp(
            req.params.id,
            kiemTraKenh.data
        );

        return res.status(200).json({
            code: 0,
            message: 'OTP đã được gửi',
            data
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            code: 1,
            message: error.message,
            choThemGiay: error.choThemGiay
        });
    }
}

async function xacThucOtp(req, res) {
    const ketQua = xacThucOtpSchema.safeParse(req.body);

    if (!ketQua.success) {
        return res.status(400).json({
            code: 1,
            message: 'Thông tin xác thực OTP không hợp lệ'
        });
    }

    try {
        const taiKhoan = await otpService.xacThucOtp(
            req.params.id,
            ketQua.data.kenh,
            ketQua.data.maOtp
        );

        return res.status(200).json({
            code: 0,
            message: 'Xác thực thành công, tài khoản đã được kích hoạt',
            data: {
                id: taiKhoan.id,
                trangThaiTaiKhoan: taiKhoan.trang_thai,
                emailDaXacMinh: taiKhoan.email_da_xac_minh,
                soDienThoaiDaXacMinh:
                    taiKhoan.so_dien_thoai_da_xac_minh,
                thoiGianTao: taiKhoan.thoi_gian_tao,
                thoiGianCapNhat: taiKhoan.thoi_gian_cap_nhat
            }
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            code: 1,
            message: error.message
        });
    }
}

module.exports = {
    dangKy,
    guiOtp,
    xacThucOtp
};