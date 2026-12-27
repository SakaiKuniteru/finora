const { z } = require('zod');
const { enums } = require('../enum/enum.data');

const dinhDangNgayHienTai = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
});

function ngaySinhTruocMocTuoi(ngaySinh, tuoi) {
    const [namSinh, thangSinh, ngaySinhTrongThang] =
        ngaySinh.split('-').map(Number);
    const cacPhanNgayHienTai = Object.fromEntries(
        dinhDangNgayHienTai.formatToParts(new Date())
            .map(({ type, value }) => [type, value])
    );
    const namHienTai = Number(cacPhanNgayHienTai.year);
    const thangHienTai = Number(cacPhanNgayHienTai.month);
    const ngayHienTai = Number(cacPhanNgayHienTai.day);
    const namMoc = namHienTai - tuoi;
    const ngayToiDaTrongThangMoc = new Date(
        Date.UTC(namMoc, thangHienTai, 0)
    ).getUTCDate();
    const ngayMoc = Math.min(ngayHienTai, ngayToiDaTrongThangMoc);

    return Date.UTC(namSinh, thangSinh - 1, ngaySinhTrongThang) <
        Date.UTC(namMoc, thangHienTai - 1, ngayMoc);
}

function lonHon14Tuoi(ngaySinh) {
    return ngaySinhTruocMocTuoi(ngaySinh, 14);
}

function khongVuotQua200Tuoi(ngaySinh) {
    return !ngaySinhTruocMocTuoi(ngaySinh, 200);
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
                /^(?=.*\p{L})[\p{L}\p{N}._]+$/u,
                'Username chỉ được gồm chữ, số, dấu chấm và dấu gạch dưới; không được chỉ là số'
            )
    );

const matKhauSchema = z.string()
    .pipe(
        z.string().regex(
            /^(?=.*\p{Lu})(?=.*\p{Ll})(?=.*\p{N})(?=.*[^\p{L}\p{N}\s])[\s\S]+$/u,
            'Mật khẩu phải gồm chữ hoa, chữ thường, số và ký tự đặc biệt'
        )
    )
    .pipe(
        z.string()
            .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
            .max(128, 'Mật khẩu không được dài quá 128 ký tự')
    );

const ngaySinhSchema = z.string({
    error: 'Ngày sinh phải có định dạng YYYY-MM-DD'
})
    .pipe(
        z.iso.date({
            error: 'Ngày sinh phải có định dạng YYYY-MM-DD'
        })
    )
    .pipe(
        z.string().refine(
            lonHon14Tuoi,
            'Người đăng ký phải trên 14 tuổi'
        )
    )
    .pipe(
        z.string().refine(
            khongVuotQua200Tuoi,
            'Tuổi người đăng ký không được vượt quá 200 tuổi'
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
    password: matKhauSchema,

    // Dùng key email, không phải "emai"
    email: z.string()
        .trim()
        .toLowerCase()
        .email('Email không hợp lệ')
        .max(254),

    soDienThoai: soDienThoaiSchema,

    ngaySinh: ngaySinhSchema,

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

const loaiOtpSchema = z.enum(
    enums.loaiOtp.map((muc) => muc.value)
);

const xacThucOtpSchema = z.object({
    kenh: loaiOtpSchema,
    maOtp: z.string().regex(/^\d{6}$/, 'OTP phải gồm 6 chữ số')
}).strict();

const dangNhapSchema = z.object({
    tenDangNhap: z.string().trim().min(1).max(254),
    matKhau: z.string().min(1).max(128)
}).strict();

const quenMatKhauGuiOtpSchema = z.object({
    username: usernameSchema,
    email: z.string()
        .trim()
        .toLowerCase()
        .email('Email không hợp lệ')
        .max(254)
        .optional(),
    soDienThoai: soDienThoaiSchema.optional(),
    loaiOtp: loaiOtpSchema.optional()
}).strict()
    .refine(
        (duLieu) => Boolean(duLieu.email) !== Boolean(duLieu.soDienThoai),
        {
            message: 'Gửi username cùng email hoặc số điện thoại',
            path: ['email']
        }
    )
    .refine(
        (duLieu) =>
            !duLieu.email ||
            duLieu.loaiOtp === undefined ||
            duLieu.loaiOtp === '10',
        {
            message: 'Email luôn nhận OTP qua email (loaiOtp 10)',
            path: ['loaiOtp']
        }
    )
    .refine(
        (duLieu) =>
            !duLieu.soDienThoai ||
            ['20', '30'].includes(duLieu.loaiOtp),
        {
            message: 'Số điện thoại cần chọn SMS (20) hoặc Zalo (30)',
            path: ['loaiOtp']
        }
    )
    .transform((duLieu) => ({
        ...duLieu,
        loaiOtp: duLieu.email ? '10' : duLieu.loaiOtp
    }));

const quenMatKhauXacThucSchema = z.object({
    username: usernameSchema,
    maOtp: z.string().regex(/^[0-9]{6}$/, 'OTP phải gồm 6 chữ số'),
    loaiOtp: loaiOtpSchema.optional()
}).strict();

const quenMatKhauDatLaiSchema = z.object({
    matKhau: matKhauSchema,
    xacNhanMatKhau: z.string().min(1).max(128)
}).strict().refine(
    (duLieu) => duLieu.matKhau === duLieu.xacNhanMatKhau,
    {
        message: 'Mật khẩu xác nhận không khớp',
        path: ['xacNhanMatKhau']
    }
);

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
    (duLieu) => Object.values(duLieu).some((giaTri) => giaTri !== undefined),
    'Cần gửi ít nhất một thông tin hồ sơ'
);

const doiThongTinDangNhapSchema = z.object({
    username: dangKySchema.shape.username.optional(),
    email: dangKySchema.shape.email.optional(),
    soDienThoai: dangKySchema.shape.soDienThoai.optional(),

    matKhauHienTai: z.string().min(1),
    loaiOtp: loaiOtpSchema
}).strict().refine(
    (duLieu) =>
        ['username', 'email', 'soDienThoai']
            .filter((key) => duLieu[key] !== undefined).length === 1,
    'Mỗi lần chỉ được thay đổi một thông tin đăng nhập'
);

const doiMatKhauSchema = z.object({
    matKhauHienTai: z.string().min(1).max(128),
    matKhauMoi: dangKySchema.shape.password,
    xacNhanMatKhauMoi: z.string().min(1).max(128),
    loaiOtp: loaiOtpSchema
}).strict().refine(
    (duLieu) => duLieu.matKhauMoi === duLieu.xacNhanMatKhauMoi,
    {
        message: 'Mật khẩu xác nhận không khớp',
        path: ['xacNhanMatKhauMoi']
    }
);

const xacThucDoiThongTinSchema = z.object({
    maOtp: z.string().regex(/^\d{6}$/, 'OTP phải gồm 6 chữ số')
}).strict();

module.exports = {
    dangKySchema,
    loaiOtpSchema,
    xacThucOtpSchema,
    dangNhapSchema,
    quenMatKhauGuiOtpSchema,
    quenMatKhauXacThucSchema,
    quenMatKhauDatLaiSchema,
    soDienThoaiSchema,
    themThongTinSchema,
    doiThongTinDangNhapSchema,
    doiMatKhauSchema,
    xacThucDoiThongTinSchema
};
