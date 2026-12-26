const crypto = require('node:crypto');
const repository = require('./nguoi-dung.repository');

function bamMatKhau(matKhau) {
    const salt = crypto.randomBytes(16).toString('hex');

    const hash = crypto
        .createHash('sha256')
        .update(`${salt}:${matKhau}`, 'utf8')
        .digest('hex');

    return `sha256$${salt}$${hash}`;
}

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
            const thongBaoTheoIndex = {
                uq_nguoi_dung_username: 'Username đã được sử dụng',
                uq_nguoi_dung_email: 'Email đã được sử dụng',
                uq_nguoi_dung_so_dien_thoai:
                    'Số điện thoại đã được sử dụng'
            };

            const loi = new Error(
                thongBaoTheoIndex[error.constraint] ||
                'Username, email hoặc số điện thoại đã được sử dụng'
            );

            loi.statusCode = 409;
            throw loi;
        }

        throw error;
    }
}

module.exports = { dangKy };