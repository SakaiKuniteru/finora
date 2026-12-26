const pool = require('../../../config/database');

async function layAccessToken() {
    if (!process.env.ZBS_APP_ID || !process.env.ZBS_APP_SECRET) {
        throw new Error('Thiếu ZBS_APP_ID hoặc ZBS_APP_SECRET');
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // Khóa dòng token để nhiều request không cùng dùng một refresh token.
        const ketQua = await client.query(
            `SELECT access_token, refresh_token, access_token_het_han_luc
             FROM zalo_credential
             WHERE id = 1
             FOR UPDATE`
        );

        const token = ketQua.rows[0];

        if (!token) {
            throw new Error('Chưa lưu cặp token Zalo ban đầu vào database');
        }

        const conHanHon5Phut =
            new Date(token.access_token_het_han_luc).getTime() >
            Date.now() + 5 * 60 * 1000;

        if (conHanHon5Phut) {
            await client.query('COMMIT');
            return token.access_token;
        }

        const body = new URLSearchParams({
            app_id: process.env.ZBS_APP_ID,
            grant_type: 'refresh_token',
            refresh_token: token.refresh_token
        });

        const response = await fetch(
            'https://oauth.zaloapp.com/v4/oa/access_token',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    secret_key: process.env.ZBS_APP_SECRET
                },
                body
            }
        );

        const ketQuaRefresh = await response.json();

        if (
            !response.ok ||
            !ketQuaRefresh.access_token ||
            !ketQuaRefresh.refresh_token
        ) {
            throw new Error('Zalo không cấp được cặp token mới');
        }

        const thoiHanGiay =
            Number(ketQuaRefresh.expires_in) || 25 * 60 * 60;

        const accessTokenHetHanLuc = new Date(
            Date.now() + thoiHanGiay * 1000
        );

        await client.query(
            `UPDATE zalo_credential
             SET access_token = $1,
                 refresh_token = $2,
                 access_token_het_han_luc = $3,
                 thoi_gian_cap_nhat = NOW()
             WHERE id = 1`,
            [
                ketQuaRefresh.access_token,
                ketQuaRefresh.refresh_token,
                accessTokenHetHanLuc
            ]
        );

        await client.query('COMMIT');
        return ketQuaRefresh.access_token;
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
    } finally {
        client.release();
    }
}

module.exports = { layAccessToken };