const pool = require('../../../config/database');

const cotHoSoTheoKey = {
    hoTen: 'ho_ten',
    ngaySinh: 'ngay_sinh',
    gioiTinh: 'gioi_tinh',
    tenGoi: 'ten_goi',
    anhDaiDien: 'anh_dai_dien',
    quocTich: 'quoc_tich',
    quocGia: 'quoc_gia',
    maQuocGia: 'ma_quoc_gia',
    maTinhThanhPho: 'ma_tinh_thanh_pho',
    tinhThanhPho: 'tinh_thanh_pho',
    maPhuongXa: 'ma_phuong_xa',
    phuongXa: 'phuong_xa',
    maBuuChinh: 'ma_buu_chinh',
    diaChiCuThe: 'dia_chi_cu_the',
    diaChiThuongTru: 'dia_chi_thuong_tru',
    diaChiHienTai: 'dia_chi_hien_tai',
    ngheNghiep: 'nghe_nghiep',
    linhVucLamViec: 'linh_vuc_lam_viec',
    tenCongTy: 'ten_cong_ty',
    chucVu: 'chuc_vu',
    ngonNgu: 'ngon_ngu',
    muiGio: 'mui_gio',
    dongTienMacDinh: 'dong_tien_mac_dinh'
};

const cotTraVeHoSo = `
    id, username, email, email_da_xac_minh,
    thoi_gian_xac_minh_email, so_dien_thoai,
    so_dien_thoai_da_xac_minh, thoi_gian_xac_minh_so_dien_thoai,
    ho_ten, ten_in_hoa, ten_khong_dau, ten_goi, anh_dai_dien,
    ngay_sinh, nam_sinh, gioi_tinh, quoc_tich,
    ma_quoc_gia, quoc_gia, ma_tinh_thanh_pho, tinh_thanh_pho,
    ma_phuong_xa, phuong_xa, ma_buu_chinh, dia_chi_cu_the,
    dia_chi_thuong_tru, dia_chi_hien_tai,
    nghe_nghiep, linh_vuc_lam_viec, ten_cong_ty, chuc_vu,
    ngon_ngu, mui_gio, dong_tien_mac_dinh, trang_thai,
    thoi_gian_tao, thoi_gian_cap_nhat
`;

async function timNguoiDungDangNhap(tenDangNhap, soDienThoaiChuan) {
    const ketQua = await pool.query(
        `SELECT id, username, password, email, email_da_xac_minh,
                thoi_gian_xac_minh_email,
                so_dien_thoai, so_dien_thoai_da_xac_minh,
                thoi_gian_xac_minh_so_dien_thoai,
                ho_ten, ten_in_hoa, ten_khong_dau, ten_goi, anh_dai_dien,
                ngay_sinh, nam_sinh, gioi_tinh, quoc_tich,
                ma_quoc_gia, quoc_gia, ma_tinh_thanh_pho, tinh_thanh_pho,
                ma_phuong_xa, phuong_xa, ma_buu_chinh, dia_chi_cu_the,
                dia_chi_thuong_tru, dia_chi_hien_tai, nghe_nghiep,
                linh_vuc_lam_viec, ten_cong_ty, chuc_vu,
                ngon_ngu, mui_gio, dong_tien_mac_dinh,
                trang_thai, thoi_gian_tao, thoi_gian_cap_nhat,
                so_lan_dang_nhap_that_bai, thoi_gian_khoa
         FROM nguoi_dung
         WHERE (
                LOWER(username) = LOWER($1)
                OR LOWER(email) = LOWER($1)
                OR (
                $2::TEXT IS NOT NULL
                AND regexp_replace(COALESCE(so_dien_thoai, ''), '[^0-9]', '', 'g')
                    = regexp_replace($2, '[^0-9]', '', 'g')
                )
            )
           AND thoi_gian_xoa IS NULL
         LIMIT 1`,
        [tenDangNhap, soDienThoaiChuan]
    );

    return ketQua.rows[0] || null;
}

async function tangLanDangNhapSai(nguoiDungId) {
    await pool.query(
        `UPDATE nguoi_dung
         SET so_lan_dang_nhap_that_bai = so_lan_dang_nhap_that_bai + 1,
             thoi_gian_khoa = CASE
                 WHEN so_lan_dang_nhap_that_bai + 1 >= 5
                     THEN NOW() + INTERVAL '15 minutes'
                 ELSE thoi_gian_khoa
             END,
             thoi_gian_cap_nhat = NOW()
         WHERE id = $1`,
        [nguoiDungId]
    );
}

async function capNhatThoiGianDangNhap(nguoiDungId, diaChiIp) {
    await pool.query(
        `UPDATE nguoi_dung
         SET thoi_gian_dang_nhap_cuoi = NOW(),
             dia_chi_ip_dang_nhap_cuoi = $2,
             so_lan_dang_nhap_that_bai = 0,
             thoi_gian_khoa = NULL,
             thoi_gian_cap_nhat = NOW()
         WHERE id = $1`,
        [nguoiDungId, diaChiIp || null]
    );
}

async function taoPhien({ nguoiDungId, tokenHash, thoiGianHetHan }) {
    await pool.query(
        `INSERT INTO nguoi_dung_phien (
            nguoi_dung_id, token_hash, het_han_luc
         ) VALUES ($1, $2, $3)`,
        [nguoiDungId, tokenHash, thoiGianHetHan]
    );
}

async function timNguoiDungTheoTokenHash(tokenHash) {
    const ketQua = await pool.query(
        `SELECT
                u.id, u.username, u.email, u.email_da_xac_minh,
                u.thoi_gian_xac_minh_email, u.so_dien_thoai,
                u.so_dien_thoai_da_xac_minh,
                u.thoi_gian_xac_minh_so_dien_thoai,
                u.ho_ten, u.ten_in_hoa, u.ten_khong_dau,
                u.ten_goi, u.anh_dai_dien, u.ngay_sinh, u.nam_sinh,
                u.gioi_tinh, u.quoc_tich, u.ma_quoc_gia, u.quoc_gia,
                u.ma_tinh_thanh_pho, u.tinh_thanh_pho,
                u.ma_phuong_xa, u.phuong_xa, u.ma_buu_chinh,
                u.dia_chi_cu_the, u.dia_chi_thuong_tru,
                u.dia_chi_hien_tai, u.nghe_nghiep,
                u.linh_vuc_lam_viec, u.ten_cong_ty, u.chuc_vu,
                u.ngon_ngu, u.mui_gio, u.dong_tien_mac_dinh,
                u.trang_thai, u.thoi_gian_tao, u.thoi_gian_cap_nhat
         FROM nguoi_dung_phien AS p
         JOIN nguoi_dung AS u ON u.id = p.nguoi_dung_id
         WHERE p.token_hash = $1
           AND p.het_han_luc > NOW()
           AND u.trang_thai = '20'
           AND u.thoi_gian_xoa IS NULL`,
        [tokenHash]
    );

    return ketQua.rows[0] || null;
}

async function xoaPhien(tokenHash) {
    await pool.query(
        'DELETE FROM nguoi_dung_phien WHERE token_hash = $1',
        [tokenHash]
    );
}

async function capNhatHoSo(nguoiDungId, duLieu) {
    const truong = Object.entries(cotHoSoTheoKey)
        .filter(([key]) => duLieu[key] !== undefined);

    if (truong.length === 0) return null;

    const setSql = truong.map(([, cot], index) => `${cot} = $${index + 2}`);
    const giaTri = [
        nguoiDungId,
        ...truong.map(([key]) => duLieu[key])
    ];

    const ketQua = await pool.query(
        `UPDATE nguoi_dung
         SET ${setSql.join(', ')}, thoi_gian_cap_nhat = NOW()
         WHERE id = $1 AND thoi_gian_xoa IS NULL
         RETURNING ${cotTraVeHoSo}`,
        giaTri
    );

    return ketQua.rows[0] || null;
}

module.exports = {
    timNguoiDungDangNhap,
    tangLanDangNhapSai,
    capNhatThoiGianDangNhap,
    taoPhien,
    timNguoiDungTheoTokenHash,
    xoaPhien,
    capNhatHoSo
};
