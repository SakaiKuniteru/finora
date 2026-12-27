const express = require('express');
const controller = require('./nguoi-dung.controller');
const { batBuocDangNhap } = require('./auth/auth.middleware');

const router = express.Router();

router.post('/register', controller.dangKy);
router.post('/dang-ky/:id/gui-otp', controller.guiOtp);
router.post('/dang-ky/:id/xac-thuc-otp', controller.xacThucOtp);
router.post('/xac-minh-tai-khoan/:id/gui-otp', controller.guiOtp);
router.post('/xac-minh-tai-khoan/:id/xac-thuc-otp', controller.xacThucOtp);

router.post('/login', controller.dangNhap);
router.post('/logout', batBuocDangNhap, controller.dangXuat);
router.post('/quen-mat-khau/gui-otp', controller.guiOtpQuenMatKhau);
router.post('/quen-mat-khau/xac-thuc-otp', controller.xacThucQuenMatKhau);
router.post('/quen-mat-khau/dat-lai-mat-khau', controller.datLaiMatKhauQuen);

router.patch('/them-thong-tin', batBuocDangNhap, controller.themThongTin);

// Body cập nhật đúng một trong username/email/soDienThoai;
// OTP hợp lệ mới ghi thay đổi vào bảng nguoi_dung.
router.patch('/cap-nhat-tai-khoan', batBuocDangNhap, controller.guiOtpCapNhatTaiKhoan);
router.post( '/cap-nhat-tai-khoan/xac-thuc-otp', batBuocDangNhap, controller.xacThucCapNhatTaiKhoan);

router.patch('/doi-mat-khau', batBuocDangNhap, controller.guiOtpDoiMatKhau);
router.post('/doi-mat-khau/xac-thuc-otp', batBuocDangNhap, controller.xacThucDoiMatKhau);

module.exports = router;
