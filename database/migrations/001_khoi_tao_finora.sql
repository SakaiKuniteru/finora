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
    ngon_ngu VARCHAR(10) NOT NULL DEFAULT 'vi',
    mui_gio VARCHAR(50) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
    dong_tien_mac_dinh VARCHAR(3) NOT NULL DEFAULT 'VND',

    -- 7. THÔNG TIN HỆ THỐNG
    trang_thai VARCHAR(20) NOT NULL DEFAULT 'hoat_dong',

    thoi_gian_tao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    thoi_gian_cap_nhat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    thoi_gian_xoa TIMESTAMPTZ,

    -- 8. RÀNG BUỘC
    CONSTRAINT ck_nguoi_dung_trang_thai
        CHECK (trang_thai IN (
            'hoat_dong',
            'tam_khoa',
            'ngung_hoat_dong'
        )),

    CONSTRAINT ck_nguoi_dung_gioi_tinh
        CHECK (
            gioi_tinh IS NULL
            OR gioi_tinh IN ('nam', 'nu', 'khac')
        ),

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
        NOT NULL DEFAULT 'chua_xac_minh',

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
    CONSTRAINT ck_giay_to_loai
        CHECK (
            loai_giay_to IN (
                'CCCD',
                'CMND',
                'PASSPORT',
                'GPLX',
                'BAO_HIEM_XA_HOI',
                'BAO_HIEM_Y_TE',
                'KHAC'
            )
        ),

    -- Trạng thái xác minh
    CONSTRAINT ck_giay_to_trang_thai_xac_minh
        CHECK (
            trang_thai_xac_minh IN (
                'chua_xac_minh',
                'dang_xac_minh',
                'da_xac_minh',
                'tu_choi'
            )
        ),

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
        NOT NULL DEFAULT 'cho_ket_noi',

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
    CONSTRAINT ck_ket_noi_ngan_hang_trang_thai
        CHECK (
            trang_thai IN (
                'cho_ket_noi',
                'dang_ket_noi',
                'hoat_dong',
                'het_han',
                'tam_dung',
                'loi',
                'da_ngat'
            )
        ),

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
        NOT NULL DEFAULT 'VND',

    so_du_hien_tai NUMERIC(20,4),
    so_du_kha_dung NUMERIC(20,4),

    -- 5. THỜI GIAN ĐỒNG BỘ
    thoi_gian_dong_bo TIMESTAMPTZ,

    -- 6. TRẠNG THÁI
    trang_thai VARCHAR(20)
        NOT NULL DEFAULT 'hoat_dong',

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
        ),

    -- 10. LOẠI TÀI KHOẢN
    CONSTRAINT ck_tai_khoan_ngan_hang_loai
        CHECK (
            loai_tai_khoan IN (
                'thanh_toan',
                'tiet_kiem',
                'ngoai_te',
                'tin_dung',
                'khac'
            )
        ),

    -- 11. TRẠNG THÁI
    CONSTRAINT ck_tai_khoan_ngan_hang_trang_thai
        CHECK (
            trang_thai IN (
                'hoat_dong',
                'tam_dung',
                'da_dong'
            )
        ),

    -- 12. MÃ TIỀN TỆ
    CONSTRAINT ck_tai_khoan_ngan_hang_tien_te
        CHECK (
            loai_tien_te ~ '^[A-Z]{3}$'
        )
);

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
        NOT NULL DEFAULT 'dang_xu_ly',

    noi_dung_loi TEXT,

    -- 6. THÔNG TIN HỆ THỐNG
    thoi_gian_tao TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    -- 7. KHÓA NGOẠI
    CONSTRAINT fk_lich_su_dong_bo_ket_noi
        FOREIGN KEY (ket_noi_ngan_hang_id)
        REFERENCES ket_noi_ngan_hang(id),

    -- 8. LOẠI ĐỒNG BỘ
    CONSTRAINT ck_lich_su_dong_bo_loai
        CHECK (
            loai_dong_bo IN (
                'so_du',
                'giao_dich',
                'thong_tin_tai_khoan',
                'toan_bo'
            )
        ),

    -- 9. TRẠNG THÁI
    CONSTRAINT ck_lich_su_dong_bo_trang_thai
        CHECK (
            trang_thai IN (
                'dang_xu_ly',
                'thanh_cong',
                'that_bai',
                'mot_phan'
            )
        ),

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