const express = require('express');
const controller = require('./nguoi-dung.controller');
const { batBuocDangNhap } =
    require('./nguoi-dung.auth.middleware');

const router = express.Router();

router.post('/register', controller.dangKy);
router.post('/dang-ky/:id/gui-otp', controller.guiOtp);
router.post('/dang-ky/:id/xac-thuc-otp', controller.xacThucOtp);

// router.post('/login', controller.dangNhap);
// router.post('/logout', batBuocDangNhap, controller.dangXuat);

// router.patch(
//     '/them-thong-tin',
//     batBuocDangNhap,
//     controller.themThongTin
// );

// router.post(
//     '/thong-tin-dang-nhap/gui-otp',
//     batBuocDangNhap,
//     controller.guiOtpDoiThongTin
// );

// router.post(
//     '/thong-tin-dang-nhap/xac-thuc-otp',
//     batBuocDangNhap,
//     controller.xacThucOtpDoiThongTin
// );

module.exports = router;