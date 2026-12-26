const pool = require('../../../config/database');

function taoLoi(message, statusCode) {
    const loi = new Error(message);
    loi.statusCode = statusCode;
    return loi;
}

async function layThongTinBaoMat(nguoiDungId) {
    const ketQua = await pool.query(
        `SELECT id, password, email, email_da_xac_minh,
                so_dien_thoai, so_dien_thoai_da_xac_minh
         FROM nguoi_dung
         WHERE id = $1 AND trang_thai = '20'
           AND thoi_gian_xoa IS NULL`,
        [nguoiDungId]
    );

    return ketQua.rows[0] || null;
}

async function luuYeuCauOtp({
    nguoiDungId,
    loaiOtp,
    noiNhan,
    duLieuThayDoi,
    maOtpHash
}) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const user = await client.query(
            `SELECT id FROM nguoi_dung
             WHERE id = $1 AND trang_thai = '20'
             FOR UPDATE`,
            [nguoiDungId]
        );

        if (!user.rows[0]) throw taoLoi('Tài khoản không hoạt động', 409);

        const cu = await client.query(
            `SELECT kenh_otp, noi_nhan, du_lieu_thay_doi,
                    ma_otp_hash, het_han_luc, gui_luc_cuoi,
                    so_lan_nhap_sai, thoi_gian_tao,
                    thoi_gian_cap_nhat
             FROM nguoi_dung_thay_doi_dang_nhap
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
            `INSERT INTO nguoi_dung_thay_doi_dang_nhap (
                nguoi_dung_id, kenh_otp, noi_nhan,
                du_lieu_thay_doi, ma_otp_hash,
                het_han_luc, gui_luc_cuoi, so_lan_nhap_sai,
                thoi_gian_tao, thoi_gian_cap_nhat
             ) VALUES (
                $1, $2, $3, $4::JSONB, $5,
                NOW() + INTERVAL '10 minutes', NOW(), 0, NOW(), NOW()
             )
             ON CONFLICT (nguoi_dung_id)
             DO UPDATE SET
                kenh_otp = EXCLUDED.kenh_otp,
                noi_nhan = EXCLUDED.noi_nhan,
                du_lieu_thay_doi = EXCLUDED.du_lieu_thay_doi,
                ma_otp_hash = EXCLUDED.ma_otp_hash,
                het_han_luc = EXCLUDED.het_han_luc,
                gui_luc_cuoi = NOW(),
                so_lan_nhap_sai = 0,
                thoi_gian_cap_nhat = NOW()`,
            [
                nguoiDungId,
                loaiOtp,
                noiNhan,
                JSON.stringify(duLieuThayDoi),
                maOtpHash
            ]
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
        `UPDATE nguoi_dung_thay_doi_dang_nhap
         SET gui_luc_cuoi = NOW(),
             het_han_luc = NOW() + INTERVAL '10 minutes',
             thoi_gian_cap_nhat = NOW()
         WHERE nguoi_dung_id = $1 AND ma_otp_hash = $2`,
        [nguoiDungId, maOtpHash]
    );
}

async function phucHoiYeuCauOtpSauGuiThatBai({
    nguoiDungId,
    maOtpHash,
    otpCu
}) {
    if (!otpCu) {
        await pool.query(
            `DELETE FROM nguoi_dung_thay_doi_dang_nhap
             WHERE nguoi_dung_id = $1 AND ma_otp_hash = $2`,
            [nguoiDungId, maOtpHash]
        );
        return;
    }

    await pool.query(
        `UPDATE nguoi_dung_thay_doi_dang_nhap
         SET kenh_otp = $3,
             noi_nhan = $4,
             du_lieu_thay_doi = $5::JSONB,
             ma_otp_hash = $6,
             het_han_luc = $7,
             gui_luc_cuoi = $8,
             so_lan_nhap_sai = $9,
             thoi_gian_tao = $10,
             thoi_gian_cap_nhat = $11
         WHERE nguoi_dung_id = $1 AND ma_otp_hash = $2`,
        [
            nguoiDungId,
            maOtpHash,
            otpCu.kenh_otp,
            otpCu.noi_nhan,
            JSON.stringify(otpCu.du_lieu_thay_doi),
            otpCu.ma_otp_hash,
            otpCu.het_han_luc,
            otpCu.gui_luc_cuoi,
            otpCu.so_lan_nhap_sai,
            otpCu.thoi_gian_tao,
            otpCu.thoi_gian_cap_nhat
        ]
    );
}

async function layYeuCauOtp(nguoiDungId) {
    const ketQua = await pool.query(
        `SELECT kenh_otp, du_lieu_thay_doi, ma_otp_hash,
                het_han_luc, so_lan_nhap_sai
         FROM nguoi_dung_thay_doi_dang_nhap
         WHERE nguoi_dung_id = $1`,
        [nguoiDungId]
    );

    return ketQua.rows[0] || null;
}

async function tangSoLanOtpSai(nguoiDungId) {
    const ketQua = await pool.query(
        `UPDATE nguoi_dung_thay_doi_dang_nhap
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

async function apDungThayDoi({ nguoiDungId, maOtpHash, loai }) {
    const client = await pool.connect();
    const cotDuocPhep = {
        username: 'username',
        email: 'email',
        soDienThoai: 'so_dien_thoai',
        passwordHash: 'password'
    };

    try {
        await client.query('BEGIN');

        const pending = await client.query(
            `SELECT du_lieu_thay_doi
             FROM nguoi_dung_thay_doi_dang_nhap
             WHERE nguoi_dung_id = $1
               AND ma_otp_hash = $2
               AND het_han_luc > NOW()
               AND so_lan_nhap_sai < 5
             FOR UPDATE`,
            [nguoiDungId, maOtpHash]
        );

        if (!pending.rows[0]) {
            await client.query('ROLLBACK');
            return null;
        }

        const duLieu = pending.rows[0].du_lieu_thay_doi;
        const key = Object.keys(duLieu)[0];
        const isDoiMatKhau = key === 'passwordHash';

        if (
            Object.keys(duLieu).length !== 1 ||
            !cotDuocPhep[key] ||
            (loai === 'mat_khau') !== isDoiMatKhau
        ) {
            await client.query('ROLLBACK');
            return null;
        }

        const setParts = [`${cotDuocPhep[key]} = $2`];
        const values = [nguoiDungId, duLieu[key]];

        if (key === 'email') {
            setParts.push('email_da_xac_minh = TRUE');
            setParts.push('thoi_gian_xac_minh_email = NOW()');
        }
        if (key === 'soDienThoai') {
            setParts.push('so_dien_thoai_da_xac_minh = TRUE');
            setParts.push('thoi_gian_xac_minh_so_dien_thoai = NOW()');
        }
        if (key === 'passwordHash') {
            setParts.push('thoi_gian_doi_mat_khau = NOW()');
        }

        const updated = await client.query(
            `UPDATE nguoi_dung
             SET ${setParts.join(', ')}, thoi_gian_cap_nhat = NOW()
             WHERE id = $1 AND trang_thai = '20'
             RETURNING id, username, email, email_da_xac_minh,
                       so_dien_thoai, so_dien_thoai_da_xac_minh,
                       trang_thai, thoi_gian_tao, thoi_gian_cap_nhat`,
            values
        );

        if (!updated.rows[0]) {
            await client.query('ROLLBACK');
            return null;
        }

        // Thay đổi thông tin xác thực sẽ đăng xuất các phiên hiện có.
        await client.query(
            'DELETE FROM nguoi_dung_phien WHERE nguoi_dung_id = $1',
            [nguoiDungId]
        );
        await client.query(
            'DELETE FROM nguoi_dung_thay_doi_dang_nhap WHERE nguoi_dung_id = $1',
            [nguoiDungId]
        );

        await client.query('COMMIT');
        return updated.rows[0];
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

module.exports = {
    layThongTinBaoMat,
    luuYeuCauOtp,
    xacNhanGuiOtp,
    phucHoiYeuCauOtpSauGuiThatBai,
    layYeuCauOtp,
    tangSoLanOtpSai,
    apDungThayDoi
};
