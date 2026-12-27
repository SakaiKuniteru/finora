const enums = {
    gioiTinh: [
        { value: '1', name: 'Nam' },
        { value: '2', name: 'Nữ' },
        { value: '3', name: 'Khác' }
    ],

    ngonNgu: [
        { value: '10', name: 'Tiếng Việt' },
        { value: '20', name: 'Tiếng Anh' }
    ],


    // =====================================================
    // 2. LOẠI
    // =====================================================

    loaiOtp: [
        { value: '10', name: 'Email' },
        { value: '20', name: 'SMS' },
        { value: '30', name: 'Zalo' }
    ],

    loaiGiayTo: [
        { value: '10', name: 'Căn cước công dân' },
        { value: '20', name: 'Chứng minh nhân dân' },
        { value: '30', name: 'Hộ chiếu' },
        { value: '40', name: 'Giấy phép lái xe' },
        { value: '50', name: 'Bảo hiểm xã hội' },
        { value: '60', name: 'Bảo hiểm y tế' },
        { value: '70', name: 'Khác' }
    ],

    loaiTien: [
        { value: '10', name: 'VND' },
        { value: '20', name: 'USD' }
    ],

    loaiTaiKhoanNganHang: [
        { value: '10', name: 'Tài khoản thanh toán' },
        { value: '20', name: 'Tài khoản tiết kiệm' },
        { value: '30', name: 'Tài khoản thẻ tín dụng' },
        { value: '40', name: 'Tài khoản thẻ ghi nợ' },
        { value: '50', name: 'Tài khoản ngoại tệ' },
        { value: '60', name: 'Tài khoản khác' }
    ],

    loaiLichSuDongBo: [
        { value: '10', name: 'Số dư' },
        { value: '20', name: 'Giao dịch' },
        { value: '30', name: 'Thông tin tài khoản' },
        { value: '40', name: 'Toàn bộ' }
    ],

    loaiDonViCapPhuongXa: [
        { value: '10', name: 'Phường' },
        { value: '20', name: 'Xã' }
    ],

    loaiDonViCapTinhThanhPho: [
        { value: '10', name: 'Thành phố trực thuộc trung ương' },
        { value: '20', name: 'Tỉnh' }
    ],


    // =====================================================
    // 3. TRẠNG THÁI
    // =====================================================

    trangThaiTaiKhoan: [
        { value: '10', name: 'Chờ xác nhận' },
        { value: '20', name: 'Hoạt động' },
        { value: '30', name: 'Tạm khóa' },
        { value: '40', name: 'Đã khóa' }
    ],

    trangThaiGiayTo: [
        { value: '10', name: 'Chờ xác minh' },
        { value: '20', name: 'Đang xác minh' },
        { value: '30', name: 'Đã xác minh' },
        { value: '40', name: 'Từ chối' }
    ],

    trangThaiKetNoiNganHang: [
        { value: '10', name: 'Chờ kết nối' },
        { value: '20', name: 'Đã kết nối' },
        { value: '30', name: 'Hoạt động' },
        { value: '40', name: 'Hết hạn' },
        { value: '50', name: 'Tạm ngưng' },
        { value: '60', name: 'Lỗi' },
        { value: '70', name: 'Đã ngắt kết nối' }

    ],

    trangThaiTaiKhoanNganHang: [
        { value: '10', name: 'Hoạt động' },
        { value: '20', name: 'Tạm ngưng' },
        { value: '30', name: 'Đã đóng' },

    ],

    trangThaiLichSuDongBo: [
        { value: '10', name: 'Đang xử lý' },
        { value: '20', name: 'Thành công' },
        { value: '30', name: 'Thất bại' }
    ]

};

module.exports = { enums };