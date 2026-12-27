const crypto = require('node:crypto');
const repository = require('./auth.repository');
const { soDienThoaiSchema } = require('../nguoi-dung.validation');
const { xacMinhMatKhau } = require('../thay-doi-tai-khoan/mat-khau');
const { enums } = require('../../enum/enum.data');

function taoLoi(message, statusCode) {
    const loi = new Error(message);
    loi.statusCode = statusCode;
    return loi;
}

function bamToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

function layTenEnum(danhSach, value) {
    return danhSach.find((muc) => muc.value === value)?.name;
}

function taoThongTinCongKhai(nguoiDung) {
    const doc = (camel, snake = camel) =>
        nguoiDung[camel] !== undefined
            ? nguoiDung[camel]
            : nguoiDung[snake];
    const gioiTinh = doc('gioiTinh', 'gioi_tinh');
    const ngonNgu = doc('ngonNgu', 'ngon_ngu');
    const loaiTien = doc('dongTienMacDinh', 'dong_tien_mac_dinh');
    const trangThai = doc('trangThai', 'trang_thai');

    return {
        id: doc('id'),
        username: doc('username'),
        email: doc('email'),
        emailDaXacMinh: doc('emailDaXacMinh', 'email_da_xac_minh'),
        thoiGianXacMinhEmail: doc(
            'thoiGianXacMinhEmail',
            'thoi_gian_xac_minh_email'
        ),
        soDienThoai: doc('soDienThoai', 'so_dien_thoai'),
        soDienThoaiDaXacMinh: doc(
            'soDienThoaiDaXacMinh',
            'so_dien_thoai_da_xac_minh'
        ),
        thoiGianXacMinhSoDienThoai: doc(
            'thoiGianXacMinhSoDienThoai',
            'thoi_gian_xac_minh_so_dien_thoai'
        ),
        hoTen: doc('hoTen', 'ho_ten'),
        tenInHoa: doc('tenInHoa', 'ten_in_hoa'),
        tenKhongDau: doc('tenKhongDau', 'ten_khong_dau'),
        tenGoi: doc('tenGoi', 'ten_goi'),
        anhDaiDien: doc('anhDaiDien', 'anh_dai_dien'),
        ngaySinh: doc('ngaySinh', 'ngay_sinh'),
        namSinh: doc('namSinh', 'nam_sinh'),
        gioiTinh,
        tenGioiTinh: layTenEnum(enums.gioiTinh, gioiTinh),
        quocTich: doc('quocTich', 'quoc_tich'),
        maQuocGia: doc('maQuocGia', 'ma_quoc_gia'),
        quocGia: doc('quocGia', 'quoc_gia'),
        maTinhThanhPho: doc('maTinhThanhPho', 'ma_tinh_thanh_pho'),
        tinhThanhPho: doc('tinhThanhPho', 'tinh_thanh_pho'),
        maPhuongXa: doc('maPhuongXa', 'ma_phuong_xa'),
        phuongXa: doc('phuongXa', 'phuong_xa'),
        maBuuChinh: doc('maBuuChinh', 'ma_buu_chinh'),
        diaChiCuThe: doc('diaChiCuThe', 'dia_chi_cu_the'),
        diaChiThuongTru: doc('diaChiThuongTru', 'dia_chi_thuong_tru'),
        diaChiHienTai: doc('diaChiHienTai', 'dia_chi_hien_tai'),
        ngheNghiep: doc('ngheNghiep', 'nghe_nghiep'),
        linhVucLamViec: doc('linhVucLamViec', 'linh_vuc_lam_viec'),
        tenCongTy: doc('tenCongTy', 'ten_cong_ty'),
        chucVu: doc('chucVu', 'chuc_vu'),
        ngonNgu,
        tenNgonNgu: layTenEnum(enums.ngonNgu, ngonNgu),
        muiGio: doc('muiGio', 'mui_gio'),
        dongTienMacDinh: loaiTien,
        tenLoaiTien: layTenEnum(enums.loaiTien, loaiTien),
        trangThaiTaiKhoan: trangThai,
        tenTrangThaiTaiKhoan: layTenEnum(
            enums.trangThaiTaiKhoan,
            trangThai
        ),
        thoiGianTao: doc('thoiGianTao', 'thoi_gian_tao'),
        thoiGianCapNhat: doc('thoiGianCapNhat', 'thoi_gian_cap_nhat')
    };
}

function chuanHoaSoDienThoaiDangNhap(tenDangNhap) {
    if (!/^[+\d\s()-]+$/.test(tenDangNhap) || !/\d/.test(tenDangNhap)) {
        return null;
    }

    const ketQua = soDienThoaiSchema.safeParse(tenDangNhap);
    return ketQua.success ? ketQua.data : null;
}

async function dangNhap({ tenDangNhap, matKhau }, diaChiIp) {
    const soDienThoai = chuanHoaSoDienThoaiDangNhap(tenDangNhap);
    const nguoiDung = await repository.timNguoiDungDangNhap(
        tenDangNhap,
        soDienThoai
    );

    if (!nguoiDung) {
        throw taoLoi('Tên đăng nhập hoặc mật khẩu không đúng', 401);
    }

    if (
        nguoiDung.thoi_gian_khoa &&
        new Date(nguoiDung.thoi_gian_khoa).getTime() > Date.now()
    ) {
        throw taoLoi('Tài khoản tạm bị khóa do đăng nhập sai nhiều lần', 429);
    }

    if (!xacMinhMatKhau(matKhau, nguoiDung.password)) {
        await repository.tangLanDangNhapSai(nguoiDung.id);
        throw taoLoi('Tên đăng nhập hoặc mật khẩu không đúng', 401);
    }

    if (nguoiDung.trang_thai === '10') {
        return {
            canXacMinh: true,
            nguoiDungId: nguoiDung.id,
            trangThaiTaiKhoan: nguoiDung.trang_thai,
            loaiOtp: enums.loaiOtp
        };
    }

    if (nguoiDung.trang_thai !== '20') {
        throw taoLoi('Tài khoản hiện không thể đăng nhập', 403);
    }

    const accessToken = crypto.randomBytes(512).toString('base64url');
    const thoiGianHetHan = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await repository.taoPhien({
        nguoiDungId: nguoiDung.id,
        tokenHash: bamToken(accessToken),
        thoiGianHetHan
    });
    await repository.capNhatThoiGianDangNhap(
        nguoiDung.id,
        diaChiIp
    );

    return {
        accessToken,
        loaiToken: 'Bearer',
        thoiGianHetHan,
        nguoiDung: taoThongTinCongKhai(nguoiDung)
    };
}

async function dangXuat(tokenHash) {
    await repository.xoaPhien(tokenHash);
}

async function themThongTin(nguoiDungId, duLieu) {
    const nguoiDung = await repository.capNhatHoSo(
        nguoiDungId,
        duLieu
    );

    if (!nguoiDung) {
        throw taoLoi('Không tìm thấy tài khoản', 404);
    }

    return taoThongTinCongKhai(nguoiDung);
}

module.exports = {
    dangNhap,
    dangXuat,
    themThongTin,
    bamToken,
    taoThongTinCongKhai
};
