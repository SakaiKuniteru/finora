const pool = require('../../../config/database');

function taoLoi(message, statusCode) {
    const loi = new Error(message);
    loi.statusCode = statusCode;
    return loi;
}

async function timTaiKhoanTheoThongTin({ username, email, soDienThoai }) {
    const ketQua = await pool.query(
        `SELECT id, username, email, so_dien_thoai, trang_thai
         FROM nguoi_dung
         WHERE LOWER(username) = LOWER($1)
           AND thoi_gian_xoa IS NULL
           AND trang_thai IN ('10', '20')
           AND (
                ($2::TEXT IS NOT NULL AND LOWER(email) = LOWER($2))
                OR (
                    $3::TEXT IS NOT NULL
                    AND regexp_replace(
                        COALESCE(so_dien_thoai, ''), '[^0-9]', '', 'g'
                    ) = regexp_replace($3, '[^0-9]', '', 'g')
                )
           )
         LIMIT 1`,
        [username, email || null, soDienThoai || null]
    );

    return ketQua.rows[0] || null;
}

async function timTaiKhoanTheoUsername(username) {
    const ketQua = await pool.query(
        `SELECT id, username, trang_thai
         FROM nguoi_dung
         WHERE LOWER(username) = LOWER($1)
           AND thoi_gian_xoa IS NULL
           AND trang_thai IN ('10', '20')
         LIMIT 1`,
        [username]
    );

    return ketQua.rows[0] || null;
}

async function luuOtpMoi({ nguoiDungId, loaiOtp, maOtpHash }) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const user = await client.query(
            `SELECT id FROM nguoi_dung
             WHERE id = $1 AND trang_thai IN ('10', '20')
             FOR UPDATE`,
            [nguoiDungId]
        );
        if (!user.rows[0]) throw taoLoi('Tài khoản không hợp lệ', 404);

        const cu = await client.query(
            `SELECT loai_otp, ma_otp_hash, het_han_luc, gui_luc_cuoi,
                    so_lan_nhap_sai, xac_thuc_luc,
                    ma_dat_lai_mat_khau_hash,
                    thoi_gian_tao, thoi_gian_cap_nhat
             FROM nguoi_dung_quen_mat_khau
             WHERE nguoi_dung_id = $1
             FOR UPDATE`,
            [nguoiDungId]
        );

        if (cu.rows[0]) {
            const daCho = Date.now() -
                new Date(cu.rows[0].gui_luc_cuoi).getTime();
            if (daCho < 60_000) {
                const loi = taoLoi('Bạn cần chờ trước khi gửi lại OTP', 429);
                loi.choThemGiay = Math.ceil((60_000 - daCho) / 1000);
                throw loi;
            }
        }

        await client.query(
            `INSERT INTO nguoi_dung_quen_mat_khau (
                nguoi_dung_id, loai_otp, ma_otp_hash,
                het_han_luc, gui_luc_cuoi, so_lan_nhap_sai,
                xac_thuc_luc, ma_dat_lai_mat_khau_hash,
                thoi_gian_tao, thoi_gian_cap_nhat
             ) VALUES (
                $1, $2, $3, NOW() + INTERVAL '10 minutes',
                NOW(), 0, NULL, NULL, NOW(), NOW()
             )
             ON CONFLICT (nguoi_dung_id)
             DO UPDATE SET
                loai_otp = EXCLUDED.loai_otp,
                ma_otp_hash = EXCLUDED.ma_otp_hash,
                het_han_luc = EXCLUDED.het_han_luc,
                gui_luc_cuoi = NOW(),
                so_lan_nhap_sai = 0,
                xac_thuc_luc = NULL,
                ma_dat_lai_mat_khau_hash = NULL,
                thoi_gian_cap_nhat = NOW()`,
            [nguoiDungId, loaiOtp, maOtpHash]
        );

        await client.query('COMMIT');
        return cu.rows[0] || null;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

async function xacNhanGuiOtp({ nguoiDungId, maOtpHash }) {
    await pool.query(
        `UPDATE nguoi_dung_quen_mat_khau
         SET gui_luc_cuoi = NOW(),
             het_han_luc = NOW() + INTERVAL '10 minutes',
             xac_thuc_luc = NULL,
             ma_dat_lai_mat_khau_hash = NULL,
             thoi_gian_cap_nhat = NOW()
         WHERE nguoi_dung_id = $1 AND ma_otp_hash = $2`,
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
            `DELETE FROM nguoi_dung_quen_mat_khau
             WHERE nguoi_dung_id = $1 AND ma_otp_hash = $2`,
            [nguoiDungId, maOtpHash]
        );
        return;
    }

    await pool.query(
        `UPDATE nguoi_dung_quen_mat_khau
         SET loai_otp = $3,
             ma_otp_hash = $4,
             het_han_luc = $5,
             gui_luc_cuoi = $6,
             so_lan_nhap_sai = $7,
             xac_thuc_luc = $8,
             ma_dat_lai_mat_khau_hash = $9,
             thoi_gian_tao = $10,
             thoi_gian_cap_nhat = $11
         WHERE nguoi_dung_id = $1 AND ma_otp_hash = $2`,
        [
            nguoiDungId,
            maOtpHash,
            otpCu.loai_otp,
            otpCu.ma_otp_hash,
            otpCu.het_han_luc,
            otpCu.gui_luc_cuoi,
            otpCu.so_lan_nhap_sai,
            otpCu.xac_thuc_luc,
            otpCu.ma_dat_lai_mat_khau_hash,
            otpCu.thoi_gian_tao,
            otpCu.thoi_gian_cap_nhat
        ]
    );
}

async function layOtp(nguoiDungId) {
    const ketQua = await pool.query(
        `SELECT loai_otp, ma_otp_hash, het_han_luc, so_lan_nhap_sai,
                xac_thuc_luc
         FROM nguoi_dung_quen_mat_khau
         WHERE nguoi_dung_id = $1`,
        [nguoiDungId]
    );

    return ketQua.rows[0] || null;
}

async function tangSoLanNhapSai(nguoiDungId) {
    const ketQua = await pool.query(
        `UPDATE nguoi_dung_quen_mat_khau
         SET so_lan_nhap_sai = so_lan_nhap_sai + 1,
             thoi_gian_cap_nhat = NOW()
         WHERE nguoi_dung_id = $1
           AND het_han_luc > NOW()
           AND so_lan_nhap_sai < 5
         RETURNING so_lan_nhap_sai`,
        [nguoiDungId]
    );

    return ketQua.rows[0]?.so_lan_nhap_sai ?? 5;
}

async function danhDauOtpDaXacThuc({
    nguoiDungId,
    maOtpHash,
    maDatLaiMatKhauHash
}) {
    const ketQua = await pool.query(
        `UPDATE nguoi_dung_quen_mat_khau
         SET xac_thuc_luc = COALESCE(xac_thuc_luc, NOW()),
             ma_dat_lai_mat_khau_hash = $3,
             thoi_gian_cap_nhat = NOW()
         WHERE nguoi_dung_id = $1
           AND ma_otp_hash = $2
           AND het_han_luc > NOW()
           AND so_lan_nhap_sai < 5
         RETURNING xac_thuc_luc, het_han_luc`,
        [nguoiDungId, maOtpHash, maDatLaiMatKhauHash]
    );

    return ketQua.rows[0] || null;
}

async function doiMatKhau({ maDatLaiMatKhauHash, passwordHash }) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const otp = await client.query(
            `SELECT nguoi_dung_id
             FROM nguoi_dung_quen_mat_khau
             WHERE ma_dat_lai_mat_khau_hash = $1
               AND het_han_luc > NOW()
               AND xac_thuc_luc IS NOT NULL
               AND xac_thuc_luc <= het_han_luc
               AND so_lan_nhap_sai < 5
             FOR UPDATE`,
            [maDatLaiMatKhauHash]
        );
        if (!otp.rows[0]) {
            await client.query('ROLLBACK');
            return null;
        }

        const nguoiDungId = otp.rows[0].nguoi_dung_id;

        const user = await client.query(
            `UPDATE nguoi_dung
             SET password = $2,
                 thoi_gian_doi_mat_khau = NOW(),
                 thoi_gian_cap_nhat = NOW()
             WHERE id = $1
               AND trang_thai IN ('10', '20')
               AND thoi_gian_xoa IS NULL
             RETURNING id, username, trang_thai,
                       thoi_gian_tao, thoi_gian_cap_nhat`,
            [nguoiDungId, passwordHash]
        );
        if (!user.rows[0]) {
            await client.query('ROLLBACK');
            return null;
        }

        await client.query(
            'DELETE FROM nguoi_dung_phien WHERE nguoi_dung_id = $1',
            [nguoiDungId]
        );
        await client.query(
            'DELETE FROM nguoi_dung_thay_doi_dang_nhap WHERE nguoi_dung_id = $1',
            [nguoiDungId]
        );
        await client.query(
            'DELETE FROM nguoi_dung_quen_mat_khau WHERE nguoi_dung_id = $1',
            [nguoiDungId]
        );

        await client.query('COMMIT');
        return user.rows[0];
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

module.exports = {
    timTaiKhoanTheoThongTin,
    timTaiKhoanTheoUsername,
    luuOtpMoi,
    xacNhanGuiOtp,
    phucHoiOtpSauGuiThatBai,
    layOtp,
    tangSoLanNhapSai,
    danhDauOtpDaXacThuc,
    doiMatKhau
};
