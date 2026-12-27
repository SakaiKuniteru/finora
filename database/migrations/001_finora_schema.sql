CREATE EXTENSION IF NOT EXISTS unaccent;

-- =====================================================
-- 1. BẢNG NGƯỜI DÙNG
-- =====================================================

CREATE TABLE nguoi_dung (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    -- 1. THÔNG TIN TÀI KHOẢN
    username VARCHAR(50) NOT NULL,
    password TEXT NOT NULL,
    email VARCHAR(254) NOT NULL,

    email_da_xac_minh BOOLEAN NOT NULL DEFAULT FALSE,
    thoi_gian_xac_minh_email TIMESTAMPTZ,

    so_dien_thoai VARCHAR(20),
    so_dien_thoai_da_xac_minh BOOLEAN NOT NULL DEFAULT FALSE,
    thoi_gian_xac_minh_so_dien_thoai TIMESTAMPTZ,

    -- 2. THÔNG TIN BẢO MẬT
    mfa_bat_buoc BOOLEAN NOT NULL DEFAULT FALSE,
    thoi_gian_dang_nhap_cuoi TIMESTAMPTZ,
    dia_chi_ip_dang_nhap_cuoi VARCHAR(45),
    so_lan_dang_nhap_that_bai INT NOT NULL DEFAULT 0,
    thoi_gian_khoa TIMESTAMPTZ,
    thoi_gian_doi_mat_khau TIMESTAMPTZ,

    -- 3. THÔNG TIN CÁ NHÂN
    ho_ten VARCHAR(150) NOT NULL,

    ten_in_hoa TEXT GENERATED ALWAYS AS (
        UPPER(ho_ten)
    ) STORED,

    ten_khong_dau TEXT,
    ten_goi VARCHAR(80),
    anh_dai_dien TEXT,

    ngay_sinh DATE,

    nam_sinh INT GENERATED ALWAYS AS (
        EXTRACT(YEAR FROM ngay_sinh)::INT
    ) STORED,

    gioi_tinh VARCHAR(20),
    quoc_tich VARCHAR(100) DEFAULT 'Việt Nam',

    -- 4. THÔNG TIN ĐỊA CHỈ
    ma_quoc_gia VARCHAR(10),
    quoc_gia VARCHAR(100),

    ma_tinh_thanh_pho VARCHAR(10),
    tinh_thanh_pho VARCHAR(100),

    ma_phuong_xa VARCHAR(10),
    phuong_xa VARCHAR(100),

    ma_buu_chinh VARCHAR(20),

    dia_chi_cu_the TEXT,
    dia_chi_thuong_tru TEXT,
    dia_chi_hien_tai TEXT,

    -- 5. THÔNG TIN NGHỀ NGHIỆP
    nghe_nghiep VARCHAR(150),
    linh_vuc_lam_viec VARCHAR(150),
    ten_cong_ty VARCHAR(200),
    chuc_vu VARCHAR(150),

    -- 6. THIẾT LẬP CÁ NHÂN
    ngon_ngu VARCHAR(10) NOT NULL DEFAULT '10',
    mui_gio VARCHAR(50) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
    dong_tien_mac_dinh VARCHAR(3) NOT NULL DEFAULT '10',

    -- 7. THÔNG TIN HỆ THỐNG
    trang_thai VARCHAR(20) NOT NULL DEFAULT '20',

    thoi_gian_tao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    thoi_gian_cap_nhat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    thoi_gian_xoa TIMESTAMPTZ,

    -- 8. RÀNG BUỘC
    

    

    CONSTRAINT ck_nguoi_dung_ngay_sinh
        CHECK (
            ngay_sinh IS NULL
            OR ngay_sinh <= CURRENT_DATE
        ),

    CONSTRAINT ck_nguoi_dung_so_lan_dang_nhap
        CHECK (so_lan_dang_nhap_that_bai >= 0)
);

-- Chỉ mục người dùng
CREATE UNIQUE INDEX uq_nguoi_dung_username
    ON nguoi_dung (LOWER(username));

CREATE UNIQUE INDEX uq_nguoi_dung_email
    ON nguoi_dung (LOWER(email));

CREATE INDEX idx_nguoi_dung_ten_khong_dau
    ON nguoi_dung (ten_khong_dau);

CREATE INDEX idx_nguoi_dung_trang_thai
    ON nguoi_dung (trang_thai);

-- =====================================================
-- TỰ ĐỘNG TẠO TÊN NGƯỜI DÙNG KHÔNG DẤU
-- =====================================================

CREATE OR REPLACE FUNCTION fn_nguoi_dung_ten_khong_dau()
RETURNS TRIGGER AS $$
BEGIN
    NEW.ten_khong_dau := LOWER(unaccent(NEW.ho_ten));

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_nguoi_dung_ten_khong_dau
ON nguoi_dung;

CREATE TRIGGER trg_nguoi_dung_ten_khong_dau
BEFORE INSERT OR UPDATE ON nguoi_dung
FOR EACH ROW
EXECUTE FUNCTION fn_nguoi_dung_ten_khong_dau();

-- =====================================================
-- 2. BẢNG GIẤY TỜ TÙY THÂN NGƯỜI DÙNG
-- =====================================================

CREATE TABLE nguoi_dung_giay_to (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    nguoi_dung_id BIGINT NOT NULL,

    loai_giay_to VARCHAR(30) NOT NULL,

    qr_code TEXT,

    -- Dữ liệu nhạy cảm: không lưu số giấy tờ dạng văn bản thuần
    so_giay_to_ma_hoa TEXT NOT NULL,

    -- HMAC dùng để đối chiếu số giấy tờ trùng lặp
    so_giay_to_hmac BYTEA NOT NULL,

    bon_so_cuoi VARCHAR(4),

    ma_quoc_gia VARCHAR(10) NOT NULL DEFAULT 'VN',
    quoc_gia VARCHAR(100) DEFAULT 'Việt Nam',
    ma_tinh_thanh_pho VARCHAR(10),
    tinh_thanh_pho VARCHAR(100),
    ma_phuong_xa VARCHAR(10),
    phuong_xa VARCHAR(100),

    dia_chi_cu_the TEXT,
    dia_chi_thuong_tru TEXT,

    ho_ten VARCHAR(150),
    ngay_sinh DATE,

    ngay_cap DATE,
    ngay_het_han DATE,

    noi_cap TEXT,
    co_quan_cap VARCHAR(200),

    -- Chỉ lưu khóa tham chiếu đến file trong kho lưu trữ riêng
    anh_mat_truoc_key TEXT,
    anh_mat_sau_key TEXT,

    la_mac_dinh BOOLEAN NOT NULL DEFAULT FALSE,

    trang_thai_xac_minh VARCHAR(30)
        NOT NULL DEFAULT '10',

    thoi_gian_xac_minh TIMESTAMPTZ,

    ghi_chu TEXT,

    thoi_gian_tao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    thoi_gian_cap_nhat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    thoi_gian_xoa TIMESTAMPTZ,

    -- Khóa ngoại
    CONSTRAINT fk_giay_to_nguoi_dung
        FOREIGN KEY (nguoi_dung_id)
        REFERENCES nguoi_dung(id),

    -- Loại giấy tờ
    

    -- Trạng thái xác minh
    

    -- Ngày cấp và ngày hết hạn
    CONSTRAINT ck_giay_to_ngay_cap
        CHECK (
            ngay_cap IS NULL
            OR ngay_het_han IS NULL
            OR ngay_het_han >= ngay_cap
        )
);

-- Tra cứu giấy tờ theo người dùng
CREATE INDEX idx_giay_to_nguoi_dung
    ON nguoi_dung_giay_to (nguoi_dung_id);

-- Mỗi người chỉ có một giấy tờ mặc định chưa bị xóa
CREATE UNIQUE INDEX uq_giay_to_mac_dinh
    ON nguoi_dung_giay_to (nguoi_dung_id)
    WHERE la_mac_dinh = TRUE
      AND thoi_gian_xoa IS NULL;

-- Hạn chế thêm trùng cùng một giấy tờ cho cùng một người
CREATE UNIQUE INDEX uq_giay_to_so_giay_to
    ON nguoi_dung_giay_to (
        nguoi_dung_id,
        loai_giay_to,
        ma_quoc_gia,
        so_giay_to_hmac
    )
    WHERE thoi_gian_xoa IS NULL;


-- =====================================================
-- 3. BẢNG KẾT NỐI NGÂN HÀNG
-- =====================================================

CREATE TABLE ket_noi_ngan_hang (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    -- 1. NGƯỜI SỞ HỮU
    nguoi_dung_id BIGINT NOT NULL,

    -- 2. THÔNG TIN NHÀ CUNG CẤP
    nha_cung_cap VARCHAR(50) NOT NULL,

    ma_ngan_hang VARCHAR(30) NOT NULL,
    ten_ngan_hang VARCHAR(150) NOT NULL,

    provider_connection_id VARCHAR(255),

    -- 3. THÔNG TIN KẾT NỐI
    access_token_ma_hoa TEXT,
    refresh_token_ma_hoa TEXT,
    token_het_han_luc TIMESTAMPTZ,

    -- 4. TRẠNG THÁI
    trang_thai VARCHAR(30)
        NOT NULL DEFAULT '10',

    -- 5. THÔNG TIN ĐỒNG BỘ
    thoi_gian_dong_bo TIMESTAMPTZ,
    loi_dong_bo TEXT,

    -- 6. THÔNG TIN HỆ THỐNG
    thoi_gian_tao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    thoi_gian_cap_nhat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    thoi_gian_xoa TIMESTAMPTZ,

    -- 7. KHÓA NGOẠI
    CONSTRAINT fk_ket_noi_ngan_hang_nguoi_dung
        FOREIGN KEY (nguoi_dung_id)
        REFERENCES nguoi_dung(id),

    -- 8. RÀNG BUỘC TRẠNG THÁI
    

    -- 9. KHÓA DUY NHẤT DÙNG ĐỂ LIÊN KẾT TÀI KHOẢN
    CONSTRAINT uq_ket_noi_ngan_hang_nguoi_dung
        UNIQUE (id, nguoi_dung_id)
);

-- Chỉ mục kết nối ngân hàng
CREATE INDEX idx_ket_noi_ngan_hang_nguoi_dung
    ON ket_noi_ngan_hang (nguoi_dung_id);

CREATE INDEX idx_ket_noi_ngan_hang_ma_ngan_hang
    ON ket_noi_ngan_hang (ma_ngan_hang);

CREATE INDEX idx_ket_noi_ngan_hang_trang_thai
    ON ket_noi_ngan_hang (trang_thai);

-- Tránh trùng mã kết nối của cùng nhà cung cấp và người dùng
-- trong các bản ghi chưa xóa
CREATE UNIQUE INDEX uq_ket_noi_ngan_hang_provider
    ON ket_noi_ngan_hang (
        nguoi_dung_id,
        nha_cung_cap,
        provider_connection_id
    )
    WHERE provider_connection_id IS NOT NULL
      AND thoi_gian_xoa IS NULL;


-- =====================================================
-- 4. BẢNG TÀI KHOẢN NGÂN HÀNG
-- =====================================================

CREATE TABLE tai_khoan_ngan_hang (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    -- 1. LIÊN KẾT
    ket_noi_ngan_hang_id BIGINT NOT NULL,
    nguoi_dung_id BIGINT NOT NULL,

    -- 2. MÃ TÀI KHOẢN TỪ NHÀ CUNG CẤP
    provider_account_id VARCHAR(255) NOT NULL,

    -- 3. THÔNG TIN TÀI KHOẢN
    so_tai_khoan_ma_hoa TEXT,
    so_tai_khoan_hien_thi VARCHAR(30),

    ten_chu_tai_khoan VARCHAR(150),
    ten_chu_tai_khoan_in_hoa TEXT GENERATED ALWAYS AS (
        UPPER(ten_chu_tai_khoan)
    ) STORED,
    ten_chu_tai_khoan_khong_dau TEXT,
    ten_tai_khoan VARCHAR(150),

    loai_tai_khoan VARCHAR(30) NOT NULL,

    -- 4. TIỀN TỆ VÀ SỐ DƯ
    loai_tien_te VARCHAR(3)
        NOT NULL DEFAULT '10',

    so_du_hien_tai NUMERIC(20,4),
    so_du_kha_dung NUMERIC(20,4),

    -- 5. THỜI GIAN ĐỒNG BỘ
    thoi_gian_dong_bo TIMESTAMPTZ,

    -- 6. TRẠNG THÁI
    trang_thai VARCHAR(20)
        NOT NULL DEFAULT '10',

    -- 7. THÔNG TIN HỆ THỐNG
    thoi_gian_tao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    thoi_gian_cap_nhat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    thoi_gian_xoa TIMESTAMPTZ,

    -- 8. KHÓA NGOẠI NGƯỜI DÙNG
    CONSTRAINT fk_tai_khoan_ngan_hang_nguoi_dung
        FOREIGN KEY (nguoi_dung_id)
        REFERENCES nguoi_dung(id),

    -- 9. KHÓA NGOẠI KẾT NỐI VÀ NGƯỜI SỞ HỮU
    CONSTRAINT fk_tai_khoan_ngan_hang_ket_noi
        FOREIGN KEY (
            ket_noi_ngan_hang_id,
            nguoi_dung_id
        )
        REFERENCES ket_noi_ngan_hang (
            id,
            nguoi_dung_id
        ));

-- Chỉ mục tài khoản ngân hàng
CREATE INDEX idx_tai_khoan_ngan_hang_nguoi_dung
    ON tai_khoan_ngan_hang (nguoi_dung_id);

CREATE INDEX idx_tai_khoan_ngan_hang_ket_noi
    ON tai_khoan_ngan_hang (ket_noi_ngan_hang_id);

CREATE INDEX idx_tai_khoan_ngan_hang_loai
    ON tai_khoan_ngan_hang (loai_tai_khoan);

-- Không tạo trùng mã tài khoản của nhà cung cấp
-- trong cùng một kết nối đối với bản ghi chưa xóa
CREATE UNIQUE INDEX uq_tai_khoan_ngan_hang_provider
    ON tai_khoan_ngan_hang (
        ket_noi_ngan_hang_id,
        provider_account_id
    )
    WHERE thoi_gian_xoa IS NULL;

-- =====================================================
-- TỰ ĐỘNG TẠO TÊN CHỦ TÀI KHOẢN KHÔNG DẤU
-- =====================================================

CREATE OR REPLACE FUNCTION fn_tai_khoan_ngan_hang_ten_khong_dau()
RETURNS TRIGGER AS $$
BEGIN
    NEW.ten_chu_tai_khoan_khong_dau :=
        LOWER(unaccent(NEW.ten_chu_tai_khoan));

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_tai_khoan_ngan_hang_ten_khong_dau
ON tai_khoan_ngan_hang;

CREATE TRIGGER trg_tai_khoan_ngan_hang_ten_khong_dau
BEFORE INSERT OR UPDATE ON tai_khoan_ngan_hang
FOR EACH ROW
EXECUTE FUNCTION fn_tai_khoan_ngan_hang_ten_khong_dau();

-- =====================================================
-- 5. BẢNG LỊCH SỬ ĐỒNG BỘ NGÂN HÀNG
-- =====================================================

CREATE TABLE lich_su_dong_bo_ngan_hang (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    -- 1. LIÊN KẾT KẾT NỐI
    ket_noi_ngan_hang_id BIGINT NOT NULL,

    -- 2. LOẠI ĐỒNG BỘ
    loai_dong_bo VARCHAR(30) NOT NULL,

    -- 3. THỜI GIAN ĐỒNG BỘ
    thoi_gian_bat_dau TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    thoi_gian_ket_thuc TIMESTAMPTZ,

    -- 4. KẾT QUẢ ĐỒNG BỘ
    tong_ban_ghi INT NOT NULL DEFAULT 0,
    ban_ghi_thanh_cong INT NOT NULL DEFAULT 0,
    ban_ghi_that_bai INT NOT NULL DEFAULT 0,

    -- 5. TRẠNG THÁI
    trang_thai VARCHAR(20)
        NOT NULL DEFAULT '10',

    noi_dung_loi TEXT,

    -- 6. THÔNG TIN HỆ THỐNG
    thoi_gian_tao TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    -- 7. KHÓA NGOẠI
    CONSTRAINT fk_lich_su_dong_bo_ket_noi
        FOREIGN KEY (ket_noi_ngan_hang_id)
        REFERENCES ket_noi_ngan_hang(id),

    -- 8. LOẠI ĐỒNG BỘ
    

    -- 9. TRẠNG THÁI
    

    -- 10. SỐ LƯỢNG BẢN GHI
    CONSTRAINT ck_lich_su_dong_bo_so_luong
        CHECK (
            tong_ban_ghi >= 0
            AND ban_ghi_thanh_cong >= 0
            AND ban_ghi_that_bai >= 0
            AND ban_ghi_thanh_cong
                + ban_ghi_that_bai <= tong_ban_ghi
        ),

    -- 11. THỜI GIAN
    CONSTRAINT ck_lich_su_thoi_gian_dong_bo
        CHECK (
            thoi_gian_ket_thuc IS NULL
            OR thoi_gian_ket_thuc >= thoi_gian_bat_dau
        )
);

-- Chỉ mục lịch sử đồng bộ
CREATE INDEX idx_lich_su_dong_bo_ket_noi
    ON lich_su_dong_bo_ngan_hang (
        ket_noi_ngan_hang_id
    );

CREATE INDEX idx_lich_su_thoi_gian_dong_bo
    ON lich_su_dong_bo_ngan_hang (
        ket_noi_ngan_hang_id,
        thoi_gian_bat_dau DESC
    );

CREATE INDEX idx_lich_su_dong_bo_trang_thai
    ON lich_su_dong_bo_ngan_hang (
        trang_thai
    );

-- =====================================================
-- 6. UNIQUE SỐ ĐIỆN THOẠI
-- =====================================================

CREATE UNIQUE INDEX IF NOT EXISTS uq_nguoi_dung_so_dien_thoai
    ON nguoi_dung (so_dien_thoai);

-- =====================================================
-- 7. OTP XÁC MINH TÀI KHOẢN
-- Giá trị kenh (10/20/30) được kiểm tra ở BE/FE theo enum loaiOtp.
-- =====================================================

CREATE TABLE nguoi_dung_otp (
    nguoi_dung_id BIGINT PRIMARY KEY
        REFERENCES nguoi_dung(id) ON DELETE CASCADE,

    kenh VARCHAR(10) NOT NULL,
    ma_otp_hash CHAR(64) NOT NULL,
    het_han_luc TIMESTAMPTZ NOT NULL,
    gui_luc_cuoi TIMESTAMPTZ NOT NULL,

    so_lan_nhap_sai SMALLINT NOT NULL DEFAULT 0
        CHECK (so_lan_nhap_sai BETWEEN 0 AND 5),

    xac_thuc_luc TIMESTAMPTZ,
    thoi_gian_tao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    thoi_gian_cap_nhat TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 8. ZALO ZBS CREDENTIAL
-- =====================================================

CREATE TABLE zalo_credential (
    id SMALLINT PRIMARY KEY CHECK (id = 1),
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    access_token_het_han_luc TIMESTAMPTZ NOT NULL,
    thoi_gian_cap_nhat TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 9. PHIÊN ĐĂNG NHẬP
-- =====================================================

CREATE TABLE nguoi_dung_phien (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nguoi_dung_id BIGINT NOT NULL
        REFERENCES nguoi_dung(id) ON DELETE CASCADE,

    token_hash CHAR(64) NOT NULL UNIQUE,
    het_han_luc TIMESTAMPTZ NOT NULL,
    thoi_gian_tao TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_nguoi_dung_phien_nguoi_dung
    ON nguoi_dung_phien (nguoi_dung_id);

-- =====================================================
-- 10. OTP ĐỔI THÔNG TIN ĐĂNG NHẬP
-- Giá trị kenh_otp được kiểm tra ở BE/FE theo enum loaiOtp.
-- =====================================================

CREATE TABLE nguoi_dung_thay_doi_dang_nhap (
    nguoi_dung_id BIGINT PRIMARY KEY
        REFERENCES nguoi_dung(id) ON DELETE CASCADE,

    kenh_otp VARCHAR(10) NOT NULL,
    noi_nhan VARCHAR(254) NOT NULL,
    du_lieu_thay_doi JSONB NOT NULL,
    ma_otp_hash CHAR(64) NOT NULL,

    het_han_luc TIMESTAMPTZ NOT NULL,
    gui_luc_cuoi TIMESTAMPTZ NOT NULL,
    so_lan_nhap_sai SMALLINT NOT NULL DEFAULT 0
        CHECK (so_lan_nhap_sai BETWEEN 0 AND 5),

    thoi_gian_tao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    thoi_gian_cap_nhat TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- OTP đặt lại mật khẩu, độc lập với OTP xác minh và đổi thông tin.
CREATE TABLE nguoi_dung_quen_mat_khau (
    nguoi_dung_id BIGINT PRIMARY KEY
        REFERENCES nguoi_dung(id) ON DELETE CASCADE,

    loai_otp VARCHAR(10) NOT NULL,
    ma_otp_hash CHAR(64) NOT NULL,
    het_han_luc TIMESTAMPTZ NOT NULL,
    xac_thuc_luc TIMESTAMPTZ,
    ma_dat_lai_mat_khau_hash CHAR(64),
    gui_luc_cuoi TIMESTAMPTZ NOT NULL,
    so_lan_nhap_sai SMALLINT NOT NULL DEFAULT 0
        CHECK (so_lan_nhap_sai BETWEEN 0 AND 5),

    thoi_gian_tao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    thoi_gian_cap_nhat TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
