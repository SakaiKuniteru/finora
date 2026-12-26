const pool = require('../../config/database');

async function hienThiTongQuan(req, res) {
    let ketNoiDuLieu = false;
    let tongNguoiDung = null;

    try {
        const ketQua = await pool.query('SELECT COUNT(*) AS tong FROM nguoi_dung');
        ketNoiDuLieu = true;
        tongNguoiDung = ketQua.rows[0].tong;
    } catch (error) {
        console.error('Chưa đọc được bảng nguoi_dung:', error.message);
    }

    res.render('pages/tong-quan', {
        tieuDe: 'Finora',
        ketNoiDuLieu,
        tongNguoiDung
    });
}

module.exports = { hienThiTongQuan };
