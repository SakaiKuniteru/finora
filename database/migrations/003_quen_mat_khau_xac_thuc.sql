ALTER TABLE nguoi_dung_quen_mat_khau
    ADD COLUMN IF NOT EXISTS xac_thuc_luc TIMESTAMPTZ;

ALTER TABLE nguoi_dung_quen_mat_khau
    ADD COLUMN IF NOT EXISTS ma_dat_lai_mat_khau_hash CHAR(64);
