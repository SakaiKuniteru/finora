const { z } = require('zod');
const { enums } = require('../enum/enum.data');

function lonHon14Tuoi(ngaySinh) {
    const [nam, thang, ngay] = ngaySinh.split('-').map(Number);
    const hienTai = new Date();

    const moc14Tuoi = Date.UTC(
        hienTai.getUTCFullYear() - 14,
        hienTai.getUTCMonth(),
        hienTai.getUTCDate()
    );

    return Date.UTC(nam, thang - 1, ngay) < moc14Tuoi;
}

const hoTenSchema = z.string()
    .transform((giaTri) =>
        giaTri.normalize('NFC').trim().replace(/\s+/g, ' ')
    )
    .pipe(
        z.string()
            .min(2, 'Họ tên phải có ít nhất 2 ký tự')
            .max(150)
            .regex(
                /^\p{L}+(?: \p{L}+)*$/u,
                'Họ tên chỉ được gồm chữ và khoảng trắng'
            )
    );

const usernameSchema = z.string()
    .trim()
    .toLowerCase()
    .pipe(
        z.string()
            .min(3, 'Username phải có ít nhất 3 ký tự')
            .max(50)
            .regex(
                /^(?=.*\p{L})[\p{L}\p{N}_]+$/u,
                'Username chỉ được gồm chữ, số và dấu gạch dưới; không được chỉ là số'
            )
    );

const soDienThoaiSchema = z.string()
    .trim()
    .transform((so) => so.replace(/[\s()-]/g, ''))
    .transform((so) => {
        if (so.startsWith('0')) return `+84${so.slice(1)}`;
        if (so.startsWith('84')) return `+${so}`;
        return so;
    })
    .pipe(
        z.string().regex(
            /^\+84[35789]\d{8}$/,
            'Số điện thoại Việt Nam không hợp lệ'
        )
    );

const chuoiTuyChon = (doDaiToiDa) => z.preprocess(
    (giaTri) => giaTri === '' ? undefined : giaTri,
    z.string().trim().max(doDaiToiDa).optional()
);

function enumBatBuoc(danhSach, tenTruong) {
    return z.string().refine(
        (giaTri) => danhSach.some((muc) => muc.value === giaTri),
        `${tenTruong} không hợp lệ`
    );
}

function enumTuyChon(danhSach, tenTruong) {
    return z.preprocess(
        (giaTri) => giaTri === '' ? undefined : giaTri,
        enumBatBuoc(danhSach, tenTruong).optional()
    );
}

const dangKySchema = z.object({
    // Bảy trường bắt buộc
    hoTen: hoTenSchema,
    username: usernameSchema,
    password: z.string()
        .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
        .max(128),

    // Dùng key email, không phải "emai"
    email: z.string()
        .trim()
        .toLowerCase()
        .email('Email không hợp lệ')
        .max(254),

    soDienThoai: soDienThoaiSchema,

    ngaySinh: z.iso.date({
        error: 'Ngày sinh phải có định dạng YYYY-MM-DD'
    }).refine(
        lonHon14Tuoi,
        'Người đăng ký phải trên 14 tuổi'
    ),

    gioiTinh: enumBatBuoc(enums.gioiTinh, 'Giới tính'),

    // Những trường hồ sơ bổ sung, không bắt buộc
    tenGoi: chuoiTuyChon(80),
    anhDaiDien: chuoiTuyChon(2000),

    quocGia: chuoiTuyChon(100),
    quocTich: chuoiTuyChon(100),

    maQuocGia: chuoiTuyChon(10),
    maTinhThanhPho: chuoiTuyChon(10),
    tinhThanhPho: chuoiTuyChon(100),
    maPhuongXa: chuoiTuyChon(10),
    phuongXa: chuoiTuyChon(100),
    maBuuChinh: chuoiTuyChon(20),

    diaChiCuThe: chuoiTuyChon(1000),
    diaChiThuongTru: chuoiTuyChon(1000),
    diaChiHienTai: chuoiTuyChon(1000),

    ngheNghiep: chuoiTuyChon(150),
    linhVucLamViec: chuoiTuyChon(150),
    tenCongTy: chuoiTuyChon(200),
    chucVu: chuoiTuyChon(150),

    ngonNgu: enumTuyChon(enums.ngonNgu, 'Ngôn ngữ'),
    muiGio: chuoiTuyChon(50),

    dongTienMacDinh: enumTuyChon(enums.loaiTien, 'Loại tiền'),
    // dongTienMacDinh: z.preprocess(
    //     (giaTri) => giaTri === '' ? undefined : giaTri,
    //     z.string()
    //         .trim()
    //         .regex(/^[A-Z]{3}$/, 'Mã tiền cần gồm 3 chữ in hoa')
    //         .optional()
    // )
}).strict();

const kenhOtpSchema = z.enum(['email', 'sms', 'zalo']);

const xacThucOtpSchema = z.object({
    kenh: kenhOtpSchema,
    maOtp: z.string().regex(/^\d{6}$/, 'OTP phải gồm 6 chữ số')
}).strict();

const dangNhapSchema = z.object({
    tenDangNhap: z.string().trim().min(1).max(254),
    password: z.string().min(1).max(128)
}).strict();

const themThongTinSchema = dangKySchema.pick({
    hoTen: true,
    ngaySinh: true,
    gioiTinh: true,
    tenGoi: true,
    anhDaiDien: true,
    quocTich: true,
    quocGia: true,
    maQuocGia: true,
    maTinhThanhPho: true,
    tinhThanhPho: true,
    maPhuongXa: true,
    phuongXa: true,
    maBuuChinh: true,
    diaChiCuThe: true,
    diaChiThuongTru: true,
    diaChiHienTai: true,
    ngheNghiep: true,
    linhVucLamViec: true,
    tenCongTy: true,
    chucVu: true,
    ngonNgu: true,
    muiGio: true,
    dongTienMacDinh: true
}).partial().strict().refine(
    (duLieu) => Object.keys(duLieu).length > 0,
    'Cần gửi ít nhất một thông tin hồ sơ'
);

const doiThongTinDangNhapSchema = z.object({
    username: dangKySchema.shape.username.optional(),
    password: dangKySchema.shape.password.optional(),
    email: dangKySchema.shape.email.optional(),
    soDienThoai: dangKySchema.shape.soDienThoai.optional(),

    matKhauHienTai: z.string().min(1),
    kenhOtp: z.enum(['email', 'sms', 'zalo'])
}).strict().refine(
    (duLieu) =>
        ['username', 'password', 'email', 'soDienThoai']
            .filter((key) => duLieu[key] !== undefined).length === 1,
    'Mỗi lần chỉ được thay đổi một thông tin đăng nhập'
);

const xacThucDoiThongTinSchema = z.object({
    maOtp: z.string().regex(/^\d{6}$/, 'OTP phải gồm 6 chữ số')
}).strict();

module.exports = {
    dangKySchema,
    kenhOtpSchema,
    xacThucOtpSchema,
    dangNhapSchema,
    themThongTinSchema,
    doiThongTinDangNhapSchema,
    xacThucDoiThongTinSchema
};