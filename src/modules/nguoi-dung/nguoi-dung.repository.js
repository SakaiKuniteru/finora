const pool = require('../../config/database');

const cotTheoKey = {
    username: 'username',
    passwordHash: 'password',
    email: 'email',
    hoTen: 'ho_ten',
    soDienThoai: 'so_dien_thoai',
    ngaySinh: 'ngay_sinh',
    gioiTinh: 'gioi_tinh',

    tenGoi: 'ten_goi',
    anhDaiDien: 'anh_dai_dien',
    quocTich: 'quoc_tich',

    maQuocGia: 'ma_quoc_gia',
    quocGia: 'quoc_gia',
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
    dongTienMacDinh: 'dong_tien_mac_dinh',
    trangThai: 'trang_thai'
};

async function taoNguoiDung(duLieu) {
    const cacTruong = Object.entries(cotTheoKey)
        .filter(([key]) => duLieu[key] !== undefined);

    const cacCot = cacTruong.map(([, cot]) => cot);
    const cacGiaTri = cacTruong.map(([key]) => duLieu[key]);
    const thamSo = cacGiaTri.map((_, index) => `$${index + 1}`);

    const truyVan = `
        INSERT INTO nguoi_dung (${cacCot.join(', ')})
        VALUES (${thamSo.join(', ')})
        RETURNING
            id,
            username,
            email,
            email_da_xac_minh,
            thoi_gian_xac_minh_email,
            so_dien_thoai,
            so_dien_thoai_da_xac_minh,
            thoi_gian_xac_minh_so_dien_thoai,

            ho_ten,
            ten_in_hoa,
            ten_khong_dau,
            ten_goi,
            anh_dai_dien,
            ngay_sinh,
            nam_sinh,
            gioi_tinh,
            quoc_tich,

            ma_quoc_gia,
            quoc_gia,
            ma_tinh_thanh_pho,
            tinh_thanh_pho,
            ma_phuong_xa,
            phuong_xa,
            ma_buu_chinh,
            dia_chi_cu_the,
            dia_chi_thuong_tru,
            dia_chi_hien_tai,

            nghe_nghiep,
            linh_vuc_lam_viec,
            ten_cong_ty,
            chuc_vu,

            ngon_ngu,
            mui_gio,
            dong_tien_mac_dinh,
            trang_thai,
            thoi_gian_tao,
            thoi_gian_cap_nhat
    `;

    const ketQua = await pool.query(truyVan, cacGiaTri);
    const dong = ketQua.rows[0];

    return {
        id: dong.id,
        username: dong.username,
        email: dong.email,
        emailDaXacMinh: dong.email_da_xac_minh,
        thoiGianXacMinhEmail: dong.thoi_gian_xac_minh_email,
        soDienThoai: dong.so_dien_thoai,
        soDienThoaiDaXacMinh: dong.so_dien_thoai_da_xac_minh,
        thoiGianXacMinhSoDienThoai: dong.thoi_gian_xac_minh_so_dien_thoai,

        hoTen: dong.ho_ten,
        tenInHoa: dong.ten_in_hoa,
        tenKhongDau: dong.ten_khong_dau,
        tenGoi: dong.ten_goi,
        anhDaiDien: dong.anh_dai_dien,
        ngaySinh: dong.ngay_sinh,
        namSinh: dong.nam_sinh,
        gioiTinh: dong.gioi_tinh,
        quocTich: dong.quoc_tich,

        maQuocGia: dong.ma_quoc_gia,
        quocGia: dong.quoc_gia,
        maTinhThanhPho: dong.ma_tinh_thanh_pho,
        tinhThanhPho: dong.tinh_thanh_pho,
        maPhuongXa: dong.ma_phuong_xa,
        phuongXa: dong.phuong_xa,
        maBuuChinh: dong.ma_buu_chinh,
        diaChiCuThe: dong.dia_chi_cu_the,
        diaChiThuongTru: dong.dia_chi_thuong_tru,
        diaChiHienTai: dong.dia_chi_hien_tai,

        ngheNghiep: dong.nghe_nghiep,
        linhVucLamViec: dong.linh_vuc_lam_viec,
        tenCongTy: dong.ten_cong_ty,
        chucVu: dong.chuc_vu,

        ngonNgu: dong.ngon_ngu,
        muiGio: dong.mui_gio,
        dongTienMacDinh: dong.dong_tien_mac_dinh,
        trangThai: dong.trang_thai,

        thoiGianTao: dong.thoi_gian_tao,
        thoiGianCapNhat: dong.thoi_gian_cap_nhat
    };
}

module.exports = { taoNguoiDung };
