const crypto = require('node:crypto');
const pool = require('../../../config/database');

async function batBuocDangNhap(req, res, next) {
    const authorization = req.get('authorization') || '';
    const khop = authorization.match(/^Bearer\s+(.+)$/i);

    if (!khop) {
        return res.status(401).json({
            code: 1,
            message: 'Bạn cần đăng nhập'
        });
    }

    const tokenHash = crypto
        .createHash('sha256')
        .update(khop[1])
        .digest('hex');

    try {
        const ketQua = await pool.query(
            `SELECT
                u.id,
                u.username,
                u.email,
                u.so_dien_thoai,
                u.trang_thai
             FROM nguoi_dung_phien AS p
             JOIN nguoi_dung AS u
               ON u.id = p.nguoi_dung_id
             WHERE p.token_hash = $1
               AND p.het_han_luc > NOW()
               AND u.trang_thai = '20'
               AND u.thoi_gian_xoa IS NULL`,
            [tokenHash]
        );

        if (!ketQua.rows[0]) {
            return res.status(401).json({
                code: 1,
                message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn'
            });
        }

        req.nguoiDung = ketQua.rows[0];
        req.tokenHash = tokenHash;

        return next();
    } catch (error) {
        return next(error);
    }
}

module.exports = { batBuocDangNhap };
