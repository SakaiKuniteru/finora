const pool = require('../../../config/database');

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

        if (nguoiDung.rows[0].trang_thai !== '10') {
            throw taoLoi('Tài khoản không còn chờ xác minh', 409);
        }

        const otpCu = await client.query(
            `SELECT kenh, ma_otp_hash, het_han_luc, gui_luc_cuoi,
                    so_lan_nhap_sai, xac_thuc_luc,
                    thoi_gian_tao, thoi_gian_cap_nhat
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
        return otpCu.rows[0] || null;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

async function xacNhanGuiOtp({ nguoiDungId, maOtpHash }) {
    await pool.query(
        `UPDATE nguoi_dung_otp
         SET gui_luc_cuoi = NOW(),
             het_han_luc = NOW() + INTERVAL '10 minutes',
             thoi_gian_cap_nhat = NOW()
         WHERE nguoi_dung_id = $1 AND ma_otp_hash = $2
           AND xac_thuc_luc IS NULL`,
        [nguoiDungId, maOtpHash]
    );
}

async function phucHoiOtpSauGuiThatBai({
    nguoiDungId,
    maOtpHash,
    otpCu
}) {
    if (!otpCu) {
        await pool.query(
            `DELETE FROM nguoi_dung_otp
             WHERE nguoi_dung_id = $1 AND ma_otp_hash = $2`,
            [nguoiDungId, maOtpHash]
        );
        return;
    }

    await pool.query(
        `UPDATE nguoi_dung_otp
         SET kenh = $3,
             ma_otp_hash = $4,
             het_han_luc = $5,
             gui_luc_cuoi = $6,
             so_lan_nhap_sai = $7,
             xac_thuc_luc = $8,
             thoi_gian_tao = $9,
             thoi_gian_cap_nhat = $10
         WHERE nguoi_dung_id = $1 AND ma_otp_hash = $2`,
        [
            nguoiDungId,
            maOtpHash,
            otpCu.kenh,
            otpCu.ma_otp_hash,
            otpCu.het_han_luc,
            otpCu.gui_luc_cuoi,
            otpCu.so_lan_nhap_sai,
            otpCu.xac_thuc_luc,
            otpCu.thoi_gian_tao,
            otpCu.thoi_gian_cap_nhat
        ]
    );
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
             SET trang_thai = '20',
                 email_da_xac_minh =
                    CASE WHEN $2 = '10'
                         THEN TRUE ELSE email_da_xac_minh END,
                 thoi_gian_xac_minh_email =
                    CASE WHEN $2 = '10'
                         THEN NOW() ELSE thoi_gian_xac_minh_email END,
                 so_dien_thoai_da_xac_minh =
                    CASE WHEN $2 IN ('20', '30')
                         THEN TRUE ELSE so_dien_thoai_da_xac_minh END,
                 thoi_gian_xac_minh_so_dien_thoai =
                    CASE WHEN $2 IN ('20', '30')
                         THEN NOW()
                         ELSE thoi_gian_xac_minh_so_dien_thoai END,
                 thoi_gian_cap_nhat = NOW()
             WHERE id = $1
               AND trang_thai = '10'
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
    xacNhanGuiOtp,
    phucHoiOtpSauGuiThatBai,
    layOtp,
    tangSoLanNhapSai,
    xacThucVaKichHoat
};
