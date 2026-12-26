const pool = require('../../config/database');

function taoLoi(message, statusCode) {
    const loi = new Error(message);
    loi.statusCode = statusCode;
    return loi;
}

async function layNguoiDungDangChoXacMinh(id) {
    const ketQua = await pool.query(
        `SELECT id, email, so_dien_thoai, trang_thai
         FROM nguoi_dung
         WHERE id = $1`,
        [id]
    );

    return ketQua.rows[0] || null;
}

async function luuOtpMoi({
    nguoiDungId,
    kenh,
    maOtpHash
}) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // Khóa tài khoản để hai request đồng thời không vượt cooldown.
        const nguoiDung = await client.query(
            `SELECT trang_thai
             FROM nguoi_dung
             WHERE id = $1
             FOR UPDATE`,
            [nguoiDungId]
        );

        if (!nguoiDung.rows[0]) {
            throw taoLoi('Không tìm thấy tài khoản', 404);
        }

        if (nguoiDung.rows[0].trang_thai !== 'cho_xac_minh') {
            throw taoLoi('Tài khoản không còn chờ xác minh', 409);
        }

        const otpCu = await client.query(
            `SELECT gui_luc_cuoi
             FROM nguoi_dung_otp
             WHERE nguoi_dung_id = $1
             FOR UPDATE`,
            [nguoiDungId]
        );

        if (otpCu.rows[0]) {
            const daCho = Date.now() -
                new Date(otpCu.rows[0].gui_luc_cuoi).getTime();

            if (daCho < 60_000) {
                const loi = taoLoi(
                    'Bạn cần chờ trước khi gửi lại OTP',
                    429
                );

                loi.choThemGiay = Math.ceil((60_000 - daCho) / 1000);
                throw loi;
            }
        }

        await client.query(
            `INSERT INTO nguoi_dung_otp (
                nguoi_dung_id,
                kenh,
                ma_otp_hash,
                het_han_luc,
                gui_luc_cuoi,
                so_lan_nhap_sai,
                xac_thuc_luc,
                thoi_gian_tao,
                thoi_gian_cap_nhat
            )
            VALUES (
                $1, $2, $3, NOW() + INTERVAL '10 minutes',
                NOW(), 0, NULL, NOW(), NOW()
            )
            ON CONFLICT (nguoi_dung_id)
            DO UPDATE SET
                kenh = EXCLUDED.kenh,
                ma_otp_hash = EXCLUDED.ma_otp_hash,
                het_han_luc = EXCLUDED.het_han_luc,
                gui_luc_cuoi = NOW(),
                so_lan_nhap_sai = 0,
                xac_thuc_luc = NULL,
                thoi_gian_cap_nhat = NOW()`,
            [nguoiDungId, kenh, maOtpHash]
        );

        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

async function layOtp(nguoiDungId) {
    const ketQua = await pool.query(
        `SELECT kenh, ma_otp_hash, het_han_luc,
                so_lan_nhap_sai, xac_thuc_luc
         FROM nguoi_dung_otp
         WHERE nguoi_dung_id = $1`,
        [nguoiDungId]
    );

    return ketQua.rows[0] || null;
}

async function tangSoLanNhapSai(nguoiDungId, kenh) {
    const ketQua = await pool.query(
        `UPDATE nguoi_dung_otp
         SET so_lan_nhap_sai = so_lan_nhap_sai + 1,
             thoi_gian_cap_nhat = NOW()
         WHERE nguoi_dung_id = $1
           AND kenh = $2
           AND xac_thuc_luc IS NULL
           AND het_han_luc > NOW()
           AND so_lan_nhap_sai < 5
         RETURNING so_lan_nhap_sai`,
        [nguoiDungId, kenh]
    );

    return ketQua.rows[0]?.so_lan_nhap_sai ?? 5;
}

async function xacThucVaKichHoat({
    nguoiDungId,
    kenh,
    maOtpHash
}) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const otp = await client.query(
            `UPDATE nguoi_dung_otp
             SET xac_thuc_luc = NOW(),
                 thoi_gian_cap_nhat = NOW()
             WHERE nguoi_dung_id = $1
               AND kenh = $2
               AND ma_otp_hash = $3
               AND het_han_luc > NOW()
               AND so_lan_nhap_sai < 5
               AND xac_thuc_luc IS NULL
             RETURNING nguoi_dung_id`,
            [nguoiDungId, kenh, maOtpHash]
        );

        if (!otp.rows[0]) {
            await client.query('ROLLBACK');
            return null;
        }

        const capNhatNguoiDung = await client.query(
            `UPDATE nguoi_dung
             SET trang_thai = 'hoat_dong',
                 email_da_xac_minh =
                    CASE WHEN $2 = 'email'
                         THEN TRUE ELSE email_da_xac_minh END,
                 thoi_gian_xac_minh_email =
                    CASE WHEN $2 = 'email'
                         THEN NOW() ELSE thoi_gian_xac_minh_email END,
                 so_dien_thoai_da_xac_minh =
                    CASE WHEN $2 IN ('sms', 'zalo')
                         THEN TRUE ELSE so_dien_thoai_da_xac_minh END,
                 thoi_gian_xac_minh_so_dien_thoai =
                    CASE WHEN $2 IN ('sms', 'zalo')
                         THEN NOW()
                         ELSE thoi_gian_xac_minh_so_dien_thoai END,
                 thoi_gian_cap_nhat = NOW()
             WHERE id = $1
               AND trang_thai = 'cho_xac_minh'
             RETURNING id, trang_thai, email_da_xac_minh,
                       so_dien_thoai_da_xac_minh,
                       thoi_gian_tao, thoi_gian_cap_nhat`,
            [nguoiDungId, kenh]
        );

        if (!capNhatNguoiDung.rows[0]) {
            await client.query('ROLLBACK');
            return null;
        }

        await client.query('COMMIT');
        return capNhatNguoiDung.rows[0];
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

module.exports = {
    layNguoiDungDangChoXacMinh,
    luuOtpMoi,
    layOtp,
    tangSoLanNhapSai,
    xacThucVaKichHoat
};