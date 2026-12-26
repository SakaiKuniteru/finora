const repository = require('./nguoi-dung.repository');
const { bamMatKhau } = require('./thay-doi-tai-khoan/mat-khau');

async function dangKy(duLieu) {
    const passwordHash = bamMatKhau(duLieu.password);
    const { password, ...thongTinKhac } = duLieu;

    try {
        return await repository.taoNguoiDung({
            ...thongTinKhac,
            passwordHash,
            trangThai: '10' // Chờ xác nhận
        });
    } catch (error) {
        if (error.code === '23505') {
            const messageTheoIndex = {
                uq_nguoi_dung_username: 'Username đã được sử dụng',
                uq_nguoi_dung_email: 'Email đã được sử dụng',
                uq_nguoi_dung_so_dien_thoai:
                    'Số điện thoại đã được sử dụng'
            };

            const loi = new Error(
                messageTheoIndex[error.constraint] ||
                'Username, email hoặc số điện thoại đã được sử dụng'
            );

            loi.statusCode = 409;
            throw loi;
        }

        throw error;
    }
}

module.exports = { dangKy };
