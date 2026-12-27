CREATE TABLE IF NOT EXISTS nguoi_dung_quen_mat_khau (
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
