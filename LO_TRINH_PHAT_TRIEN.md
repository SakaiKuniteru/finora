# Lộ trình phát triển Finora

## 1. Mục đích và cách dùng

Finora là ứng dụng quản lý tài chính cá nhân và nhóm. File này hướng dẫn bạn triển khai lần lượt từ cơ sở dữ liệu đã khởi tạo đến ứng dụng chạy được trên trình duyệt.

Đọc theo thứ tự. Mỗi bước có mục tiêu, việc cần làm, vị trí file dự kiến và cách nhận biết đã xong. Những tên bảng, đường dẫn và API chưa tồn tại là đề xuất để bạn triển khai. Có thể điều chỉnh tên trước khi viết file tương ứng.

Quy ước

- Dùng Node.js và Express cho phần xử lý phía máy chủ.
- Dùng Express Handlebars cho giao diện HBS. Dùng CSS và JavaScript trình duyệt cho tương tác.
- Dùng PostgreSQL và thư viện pg để truy vấn dữ liệu.
- Dùng Zod để kiểm tra dữ liệu đầu vào theo quy tắc nghiệp vụ.
- Tên bảng, cột và phần lớn tên file dùng tiếng Việt không dấu, ngăn cách bằng dấu gạch dưới hoặc gạch nối theo cấu trúc hiện có.
- Mỗi bước nên có một kết quả chạy thử trước khi chuyển bước tiếp theo.

## 2. Dự án hiện tại

### 2.1. Những gì đã có trên ổ đĩa

Thư mục dự án là `/Users/quochuy/finora`.

| Thành phần | Trạng thái quan sát được |
| --- | --- |
| `package.json` và `package-lock.json` | Đã có |
| `node_modules` | Đã có thư mục |
| `express`, `express-handlebars`, `pg`, `dotenv`, `zod` | Đã khai báo trong package.json |
| `.env`, `.env.example`, `.gitignore` | Đã có file |
| `database/migrations/001_khoi_tao_finora.sql` | Đã có file khởi tạo |
| `database/seeds` | Mới có thư mục |
| `src` | Đã chia thư mục, chưa thấy file nguồn |
| `tests` | Chưa thấy file kiểm thử |
| Script `test` | Hiện là lệnh báo chưa cấu hình kiểm thử |

Lần chạy SQL bạn gửi trước đó cho thấy các lệnh tạo bảng, hàm và trigger đã hoàn tất. File lộ trình này không kết nối trực tiếp đến PostgreSQL để xác nhận trạng thái hiện tại.

### 2.2. Nền dữ liệu đã thiết kế

| Bảng | Vai trò |
| --- | --- |
| `nguoi_dung` | Hồ sơ và thông tin tài khoản |
| `nguoi_dung_giay_to` | Giấy tờ của người dùng |
| `ket_noi_ngan_hang` | Kết nối với nhà cung cấp ngân hàng |
| `tai_khoan_ngan_hang` | Tài khoản ngân hàng và số dư gần nhất |
| `lich_su_dong_bo_ngan_hang` | Lịch sử các lần đồng bộ |

SQL hiện có hai trigger tạo tên không dấu cho người dùng và chủ tài khoản ngân hàng. Bảng ngân hàng đã có quan hệ với người dùng và kết nối ngân hàng.

### 2.3. Những gì còn thiếu để có website hoạt động

- Điểm khởi động Express, cấu hình HBS và trang đầu tiên.
- Lớp truy cập PostgreSQL và cách xử lý kết quả truy vấn.
- Các phần xử lý hồ sơ, danh mục, ví, giao dịch, ngân sách và mục tiêu.
- Các bảng cho giao dịch, ngân sách, mục tiêu và tài chính nhóm.
- Luồng nhập dữ liệu ngân hàng, lịch sử đồng bộ thực tế.
- Trang tổng quan, báo cáo, thông báo và các màn hình nhóm.
- Dữ liệu mẫu, kiểm thử và hướng dẫn vận hành.

Ưu tiên đầu tiên là chạy được một trang HBS đọc PostgreSQL. Sau đó hoàn thiện một luồng ghi và đọc giao dịch cá nhân từ đầu đến cuối.

## 3. Cấu trúc thư mục đề xuất

Giữ các thư mục hiện có. Tạo thêm file khi đến bước cần dùng.

~~~text
finora/
├── database/
│   ├── migrations/
│   │   ├── 001_khoi_tao_finora.sql
│   │   ├── 002_danh_muc_va_vi.sql
│   │   ├── 003_giao_dich.sql
│   │   ├── 004_ngan_sach_va_muc_tieu.sql
│   │   └── 005_tai_chinh_nhom.sql
│   └── seeds/
│       ├── 001_danh_muc_mau.sql
│       └── 002_du_lieu_demo.sql
├── src/
│   ├── may-chu.js
│   ├── ung-dung.js
│   ├── cau-hinh/
│   │   └── co-so-du-lieu.js
│   ├── middleware/
│   │   ├── khong-tim-thay.js
│   │   └── xu-ly-loi.js
│   ├── routes/
│   │   └── trang.js
│   ├── modules/
│   │   ├── nguoi-dung/
│   │   ├── danh-muc/
│   │   ├── vi-tai-chinh/
│   │   ├── giao-dich/
│   │   ├── ngan-sach/
│   │   ├── muc-tieu/
│   │   ├── ngan-hang/
│   │   ├── nhom/
│   │   └── bao-cao/
│   ├── tien-ich/
│   │   ├── dinh-dang-tien.js
│   │   └── dinh-dang-ngay.js
│   ├── views/
│   │   ├── layouts/
│   │   │   └── main.hbs
│   │   ├── partials/
│   │   │   ├── thanh-ben.hbs
│   │   │   └── thanh-dau.hbs
│   │   ├── pages/
│   │   │   └── tong-quan.hbs
│   │   └── errors/
│   │       ├── 404.hbs
│   │       └── 500.hbs
│   └── public/
│       ├── css/
│       ├── js/
│       └── images/
├── tests/
├── .env
├── .env.example
├── .gitignore
├── package.json
└── LO_TRINH_PHAT_TRIEN.md
~~~

Các file migration từ 002 trở đi là tên dự kiến. Mỗi file chỉ tạo khi bạn đã chốt cấu trúc dữ liệu của bước đó.

Trong một module, ví dụ giao dịch, có thể chia như sau

~~~text
src/modules/giao-dich/
├── giao-dich.routes.js       # Khai báo đường dẫn
├── giao-dich.controller.js   # Nhận yêu cầu và trả kết quả
├── giao-dich.service.js      # Xử lý quy tắc nghiệp vụ
├── giao-dich.repository.js   # Truy vấn PostgreSQL
└── giao-dich.schema.js        # Mô tả dữ liệu đầu vào
~~~

Controller gọi service. Service gọi repository khi cần đọc hoặc ghi dữ liệu. View nhận dữ liệu đã chuẩn bị từ controller. Module nhỏ có thể bắt đầu với ít file hơn và tách khi cần.

## 4. Bước 8 và 9 — Xác nhận nền dữ liệu

### Việc cần làm

1. Mở Terminal và chuyển vào dự án.
2. Kiểm tra danh sách bảng trong database finora.
3. Kiểm tra hai trigger và thử hàm bỏ dấu.
4. Ghi nhận kết quả trước khi bắt đầu ứng dụng.

~~~bash
cd /Users/quochuy/finora
psql -U postgres -d finora -c "\\dt"
~~~

~~~bash
psql -U postgres -d finora -c "SELECT event_object_table, trigger_name, event_manipulation FROM information_schema.triggers WHERE trigger_schema = 'public' ORDER BY event_object_table, event_manipulation;"
~~~

~~~bash
psql -U postgres -d finora -c "SELECT LOWER(unaccent('Nguyễn Văn Đặng')) AS ten_khong_dau;"
~~~

Kết quả cuối dự kiến là `nguyen van dang`. Hai trigger đã tạo cho mỗi sự kiện INSERT và UPDATE thường xuất hiện thành bốn dòng trong truy vấn trên.

Nếu thấy đủ 5 bảng và hai trigger, chuyển sang bước 10. File 001 dùng để khởi tạo database mới. Không chạy lại toàn bộ file trên database đã có các bảng. Thay đổi cấu trúc sau này nên đặt trong migration mới, theo thứ tự tăng dần.

## 5. Bước 10 — Khởi động Express, HBS và PostgreSQL

### Mục tiêu

Mở được trang tổng quan tại localhost và nhìn thấy số bảng cùng số người dùng lấy từ PostgreSQL.

### 10.1. Chuẩn bị

1. Chuyển vào thư mục dự án.
2. Kiểm tra Node.js và npm đã dùng được.
3. Giữ các thư viện đã khai báo trong package.json.
4. Đối chiếu thông tin kết nối trong .env với database finora trên máy.
5. Thống nhất tên biến cổng chạy và thông tin kết nối với file cấu hình ứng dụng.

~~~bash
cd /Users/quochuy/finora
node --version
npm --version
npm ls --depth=0
~~~

Nếu thiếu thư viện đã khai báo, chạy `npm install` trong thư mục dự án.

### 10.2. Tạo các file đầu tiên

| File | Nội dung cần viết |
| --- | --- |
| `src/cau-hinh/co-so-du-lieu.js` | Khởi tạo pool của pg, xuất pool để các module dùng chung |
| `src/ung-dung.js` | Tạo app Express, đăng ký HBS, thư mục views, public và routes |
| `src/may-chu.js` | Đọc cấu hình, khởi động app trên cổng đã chọn |
| `src/routes/trang.js` | Khai báo GET / và lấy dữ liệu cho trang tổng quan |
| `src/views/layouts/main.hbs` | Khung HTML chung, vị trí nội dung và file CSS |
| `src/views/pages/tong-quan.hbs` | Hiển thị số bảng và số người dùng |
| `src/public/css/` | Chứa CSS chung của trang |
| `src/middleware/` | Xử lý trang không tìm thấy và lỗi ứng dụng |

Dùng express-handlebars vì dự án đã khai báo thư viện này. Đăng ký engine cho phần mở rộng .hbs, trỏ views về src/views và dùng layout main.

### 10.3. Thứ tự xử lý trang đầu

1. Trình duyệt gửi GET /.
2. Route gọi hàm lấy dữ liệu tổng quan.
3. Hàm truy vấn số người dùng và số bảng trong schema public.
4. Controller đưa kết quả vào trang tong-quan.hbs.
5. HBS trả HTML cho trình duyệt.
6. Nếu truy vấn không thực hiện được, trang hiển thị thông báo lỗi phù hợp.

Hai truy vấn thử

~~~sql
SELECT COUNT(*) AS tong FROM nguoi_dung;

SELECT COUNT(*) AS tong
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE';
~~~

### 10.4. Script và cách chạy

Bổ sung trong mục scripts của package.json sau khi đã tạo may-chu.js

~~~json
{
  "start": "node src/may-chu.js",
  "dev": "node --watch src/may-chu.js"
}
~~~

Giữ các mục khác trong package.json. Nếu đã có scripts thì sửa bên trong mục đó.

~~~bash
npm run dev
~~~

Mở địa chỉ localhost theo cổng ứng dụng thông báo. Với cổng 3000, địa chỉ là http://localhost:3000.

### Điều kiện hoàn thành

- Máy chủ khởi động được.
- Trang HBS hiển thị trên trình duyệt.
- Số người dùng trùng với kết quả SELECT trong PostgreSQL.
- Nếu public chỉ có 5 bảng ban đầu, số bảng hiển thị là 5.
- Dừng và khởi động lại ứng dụng được.

## 6. Bước 11 — Hồ sơ và tài khoản người dùng

### Mục tiêu

Có màn hình thông tin cá nhân và các luồng tài khoản theo thiết kế sản phẩm.

### Công việc

1. Tạo module nguoi-dung theo cấu trúc routes, controller, service, repository và schema.
2. Viết chức năng đọc hồ sơ theo người dùng hiện tại.
3. Viết biểu mẫu sửa họ tên, ngày sinh, số điện thoại và các trường hồ sơ được chọn.
4. Khi lưu, kiểm tra dữ liệu đầu vào và cập nhật thoi_gian_cap_nhat.
5. Để PostgreSQL tự cập nhật ten_khong_dau qua trigger hiện có.
6. Thiết kế các màn hình đăng ký, đăng nhập và xác minh theo luồng sản phẩm trước khi nối chúng với phần xử lý tài khoản tương ứng.
7. Tách màn hình giấy tờ tùy thân thành phần riêng khi luồng hồ sơ đã ổn định.

### File giao diện dự kiến

- `src/views/pages/nguoi-dung/ho-so.hbs`
- `src/views/pages/nguoi-dung/chinh-sua.hbs`
- `src/views/pages/nguoi-dung/dang-nhap.hbs`
- `src/views/pages/nguoi-dung/dang-ky.hbs`

### Đường dẫn dự kiến

| Phương thức | Đường dẫn | Mục đích |
| --- | --- | --- |
| GET | /ho-so | Xem hồ sơ |
| GET | /ho-so/chinh-sua | Mở biểu mẫu |
| POST | /ho-so/chinh-sua | Lưu thay đổi |

### Kiểm tra

- Sửa họ tên rồi tải lại trang, tên mới vẫn còn.
- Tên không dấu thay đổi tương ứng.
- Ngày sinh nhập sai định dạng được báo tại biểu mẫu.
- Các trường chưa nhập được xử lý theo quy tắc bắt buộc hoặc tùy chọn của từng trường.

## 7. Bước 12 — Danh mục và ví tài chính

### Mục tiêu

Tạo nơi phân loại thu chi và nơi ghi nhận tiền. Đây là nền cho giao dịch.

### 12.1. Thiết kế dữ liệu

Dự kiến tạo migration `002_danh_muc_va_vi.sql`.

**Bảng danh_muc**

- id, nguoi_dung_id nếu là danh mục riêng.
- ten_danh_muc, loai_danh_muc gồm thu hoặc chi.
- danh_muc_cha_id nếu hỗ trợ danh mục con.
- bieu_tuong, mau_sac, trang_thai và thời gian tạo, cập nhật.

Quyết định trước cách nhận biết danh mục dùng chung của hệ thống. Có thể dùng nguoi_dung_id để trống cho danh mục chung và có giá trị cho danh mục riêng.

**Bảng vi_tai_chinh**

- id, nguoi_dung_id, ten_vi, loai_vi.
- loai_tien_te, so_du_ban_dau, ngay_bat_dau.
- tai_khoan_ngan_hang_id nếu ví được liên kết với tài khoản ngân hàng.
- trang_thai và thời gian tạo, cập nhật.

Ví có thể là tiền mặt hoặc ví nhập tay. Với ví liên kết ngân hàng, cần thống nhất nguồn số dư ở bước 16.

### 12.2. Dữ liệu mẫu

Tạo file seeds/001_danh_muc_mau.sql với các nhóm như

- Thu nhập, lương, thưởng.
- Ăn uống, đi lại, nhà ở, mua sắm, sức khỏe.
- Giải trí, học tập và khoản chi khác.

Không gắn danh mục mẫu với một ID người dùng cố định nếu chưa tạo bản ghi tương ứng.

### 12.3. Màn hình và thao tác

1. Danh sách ví và số dư.
2. Tạo ví, sửa tên ví, chuyển trạng thái ví.
3. Danh sách danh mục theo loại thu hoặc chi.
4. Tạo danh mục riêng và chọn danh mục cha nếu cần.

### Điều kiện hoàn thành

Tạo được một ví tiền mặt và một danh mục chi. Tải lại trang vẫn thấy dữ liệu đã lưu. Các lựa chọn danh mục xuất hiện đúng loại ở biểu mẫu giao dịch của bước sau.

## 8. Bước 13 — Giao dịch thu, chi và chuyển tiền

### Mục tiêu

Hoàn thành luồng quan trọng nhất của Finora. Người dùng nhập giao dịch, xem lịch sử và thấy số dư thay đổi theo quy tắc đã thống nhất.

### 13.1. Thiết kế dữ liệu

Dự kiến tạo `003_giao_dich.sql` sau khi bước 12 hoàn tất.

**Bảng giao_dich**

- id, nguoi_dung_id.
- loai_giao_dich gồm thu, chi hoặc chuyen.
- vi_nguon_id và vi_dich_id theo loại giao dịch.
- danh_muc_id cho thu hoặc chi.
- so_tien dùng NUMERIC, loai_tien_te.
- thoi_gian_giao_dich, mo_ta, trang_thai.
- thoi_gian_tao, thoi_gian_cap_nhat và thoi_gian_xoa nếu dùng xóa mềm.
- ma_giao_dich_nguon nếu giao dịch đến từ hệ thống ngân hàng.

Quy ước nguồn và đích trước khi tạo bảng. Ví dụ thu vào ví đích, chi từ ví nguồn, chuyển giữa hai ví khác nhau. Nếu hỗ trợ chuyển khác tiền tệ, cần thêm số tiền nhận và tỷ giá. Có thể để tính năng này sang giai đoạn sau.

### 13.2. Quy tắc tính số dư

1. Số dư ví nhập tay bằng số dư ban đầu cộng thu, trừ chi, cộng chuyển đến và trừ chuyển đi của giao dịch đã hoàn tất.
2. Chuyển tiền giữa hai ví của cùng người dùng không làm tăng tổng tài sản nếu cùng tiền tệ.
3. Khi sửa, hủy hoặc xóa giao dịch, số dư phải phản ánh trạng thái mới.
4. Khi một thao tác cần cập nhật nhiều bản ghi, thực hiện chúng trong cùng một giao dịch PostgreSQL.
5. Không tính lặp giao dịch ngân hàng đã nhập theo cùng mã nguồn.
6. Thống nhất cách lưu số tiền thập phân và hiển thị theo loại tiền tệ.

### 13.3. Thứ tự làm

1. Tạo migration và kiểm tra quan hệ với người dùng, ví, danh mục.
2. Viết repository thêm, đọc chi tiết và tìm danh sách.
3. Viết service kiểm tra số tiền, loại giao dịch và điều kiện ví.
4. Viết biểu mẫu HBS thêm giao dịch.
5. Viết trang lịch sử với bộ lọc ngày, loại, ví và danh mục.
6. Bổ sung sửa, hủy và chuyển tiền.
7. Kiểm tra số dư sau từng thao tác.

### 13.4. Đường dẫn dự kiến

| Phương thức | Đường dẫn | Mục đích |
| --- | --- | --- |
| GET | /giao-dich | Danh sách |
| GET | /giao-dich/them | Mở biểu mẫu |
| POST | /giao-dich | Ghi giao dịch |
| GET | /giao-dich/:id | Xem chi tiết |
| POST | /giao-dich/:id/cap-nhat | Lưu thay đổi |
| POST | /giao-dich/:id/huy | Hủy giao dịch |

### 13.5. Bài thử cụ thể

Tạo ví có số dư đầu 1.000.000 VND. Thêm khoản chi 100.000 VND, số dư dự kiến là 900.000 VND. Sửa khoản chi thành 120.000 VND, số dư còn 880.000 VND. Hủy khoản chi, số dư trở lại 1.000.000 VND.

Sau đó tạo ví thứ hai và chuyển 200.000 VND. Ví nguồn giảm, ví đích tăng cùng số tiền. Tổng hai ví giữ nguyên.

## 9. Bước 14 — Trang tổng quan tài chính

### Mục tiêu

Thay trang kiểm tra kỹ thuật ở bước 10 bằng dashboard có số liệu tài chính thật.

### Dữ liệu cần hiển thị

- Tổng tài sản theo phạm vi ví được tính.
- Tổng thu và tổng chi trong kỳ.
- Số dư từng ví.
- Biểu đồ thu chi theo ngày hoặc tháng.
- Cơ cấu chi theo danh mục.
- Danh sách giao dịch gần đây.

### Công việc

1. Chốt khoảng thời gian mặc định là tháng hiện tại theo múi giờ người dùng.
2. Viết truy vấn tổng hợp trong module bao-cao hoặc tong-quan.
3. Tách logic tính tổng khỏi file HBS.
4. Dùng partial cho thẻ chỉ số và các thành phần lặp lại.
5. Thêm bộ chọn kỳ và xử lý trường hợp chưa có giao dịch.
6. Khi có nhiều tiền tệ, hiển thị riêng từng loại hoặc chỉ cộng sau khi đã có quy tắc quy đổi.

### Giao diện

Theo tông màu thiết kế đã chọn, dùng #173B83 cho màu chính, #006B68 cho điểm nhấn tăng trưởng, #EC1C24 cho chi tiêu hoặc cảnh báo và #FDB71A cho điểm nhấn mục tiêu. Nền sáng #F3F6FA, thẻ trắng và chữ #192B45.

### Điều kiện hoàn thành

Tổng thu chi trên dashboard phải khớp với các giao dịch đã hoàn tất trong cùng kỳ. Khi đổi bộ lọc, số liệu và biểu đồ cùng đổi. Tài khoản chưa có dữ liệu hiển thị trạng thái trống dễ hiểu.

## 10. Bước 15 — Ngân sách và mục tiêu

### 10.1. Ngân sách

Dự kiến tạo bảng `ngan_sach` với người dùng, danh mục, hạn mức, loại tiền tệ, ngày bắt đầu và ngày kết thúc. Nếu ngân sách áp dụng cho nhiều danh mục, cần bảng liên kết riêng.

Công việc

1. Tạo migration cho ngân sách.
2. Viết màn hình tạo ngân sách theo tháng hoặc khoảng ngày.
3. Tính số đã chi từ giao dịch phù hợp kỳ và danh mục.
4. Hiển thị mức sử dụng và số còn lại.
5. Thêm trạng thái khi sắp hết hoặc vượt hạn mức theo ngưỡng đã chọn.

Bài thử với ngân sách ăn uống 2.000.000 VND và tổng chi 1.500.000 VND, kết quả còn 500.000 VND và đã dùng 75%.

### 10.2. Mục tiêu

Dự kiến tạo bảng `muc_tieu` và `dong_gop_muc_tieu`. Mục tiêu lưu tên, số tiền cần đạt, loại tiền tệ, hạn hoàn thành và trạng thái. Mỗi lần góp có số tiền và thời điểm.

Công việc

1. Tạo migration cho mục tiêu và lần đóng góp.
2. Làm trang danh sách, tạo mới và chi tiết mục tiêu.
3. Ghi từng lần góp và tính tiến độ.
4. Chốt việc góp có gắn với giao dịch hoặc chuyển ví hay chỉ là phân bổ theo dõi.
5. Kiểm tra việc sửa hoặc hủy lần góp.

Không tự cộng tiền đóng góp vào tổng tài sản nếu số tiền đó đã nằm trong ví.

## 11. Bước 16 — Ngân hàng và đồng bộ

### Mục tiêu

Hiển thị tài khoản ngân hàng và lịch sử đồng bộ dựa trên ba bảng đã có.

### 11.1. Làm giao diện trước

1. Trang danh sách kết nối ngân hàng.
2. Trang chi tiết kết nối và các tài khoản thuộc kết nối.
3. Hiển thị loại tiền, số dư gần nhất và thời gian đồng bộ.
4. Trang lịch sử đồng bộ với loại, trạng thái và số bản ghi.
5. Dùng dữ liệu giả lập trong môi trường phát triển để hoàn thiện giao diện.

### 11.2. Tích hợp nhà cung cấp khi đã chọn dịch vụ

1. Xác định nhà cung cấp thực tế và các loại dữ liệu họ hỗ trợ.
2. Lập bảng đối chiếu mã ngân hàng, mã kết nối và mã tài khoản của họ với các trường hiện có.
3. Viết module ngân-hàng để tiếp nhận kết quả và cập nhật kết nối, tài khoản.
4. Mỗi lần đồng bộ tạo lịch sử, ghi thời gian và kết quả.
5. Khi nhập giao dịch, lưu mã giao dịch nguồn để nhận biết bản ghi đã xử lý.
6. Chốt cách xử lý giao dịch bị thay đổi từ phía nhà cung cấp.

### 11.3. Quy ước số dư

Số dư ngân hàng lấy từ lần đồng bộ gần nhất. Số dư ví nhập tay tính từ giao dịch trong Finora. Khi một ví liên kết tài khoản ngân hàng, thống nhất cách hiển thị số dư ngân hàng và giao dịch chưa đồng bộ để tránh cộng hai lần.

### Điều kiện hoàn thành

- Một kết nối có thể hiển thị nhiều tài khoản.
- Tài khoản thuộc đúng kết nối và người dùng.
- Một lần đồng bộ có bản ghi lịch sử.
- Nhập lại cùng giao dịch nguồn không làm tăng số liệu thêm lần nữa.
- Khi chưa có nhà cung cấp, ghi rõ giao diện đang dùng dữ liệu giả lập.

## 12. Bước 17 — Tài chính nhóm

### Mục tiêu

Cho phép tạo nhóm, ghi khoản chi chung, chia phần và theo dõi khoản cần thanh toán giữa thành viên.

### 12.1. Dữ liệu dự kiến

Dự kiến tạo migration `005_tai_chinh_nhom.sql` sau khi đã chốt mô hình.

- `nhom_tai_chinh` lưu tên, loại tiền tệ, người tạo và trạng thái.
- `thanh_vien_nhom` liên kết người dùng với nhóm, vai trò nghiệp vụ và ngày tham gia.
- `khoan_chi_nhom` lưu nội dung, số tiền, người đã trả, ngày chi và danh mục.
- `phan_bo_khoan_chi` lưu phần tiền mỗi thành viên chịu.
- `thanh_toan_nhom` lưu lần một thành viên thanh toán cho thành viên khác.

### 12.2. Thứ tự làm

1. Tạo nhóm và danh sách thành viên.
2. Ghi khoản chi với người trả và người tham gia chia.
3. Hỗ trợ chia đều trước, sau đó mới thêm chia theo số tiền hoặc tỷ lệ.
4. Tính số tiền mỗi người đã trả và phần mỗi người phải chịu.
5. Hiển thị ai cần thanh toán cho ai.
6. Ghi nhận thanh toán và tính lại số còn lại.
7. Thêm trang lịch sử nhóm.

### 12.3. Quy tắc nghiệp vụ

Tổng phần phân bổ phải bằng tổng khoản chi. Khi chia tiền không đều do làm tròn, quy định cách phân bổ phần dư. Thanh toán giữa thành viên làm giảm khoản phải trả, không tạo thêm chi tiêu chung. Nếu muốn đồng bộ khoản chi nhóm vào ví cá nhân, cần xác định bản ghi liên kết để tránh tính trùng.

### Bài thử

Ba người cùng chia một bữa ăn 300.000 VND. Người A trả toàn bộ, mỗi người chịu 100.000 VND. B và C mỗi người cần trả A 100.000 VND. Khi B thanh toán, khoản còn lại của B về 0 và phần của C giữ nguyên.

## 13. Bước 18 — Báo cáo và thông báo

### Báo cáo

1. Tạo bộ lọc khoảng ngày, ví, danh mục và nhóm.
2. Tổng hợp thu chi theo kỳ.
3. Hiển thị cơ cấu chi tiêu và xu hướng.
4. Cho phép xem danh sách giao dịch tạo nên một con số báo cáo.
5. Nếu cần xuất file, chốt định dạng và cột trước khi triển khai.

### Thông báo

Có thể bổ sung bảng `thong_bao` gồm người nhận, tiêu đề, nội dung, loại, thời điểm tạo và thời điểm đã đọc.

Ưu tiên các sự kiện nghiệp vụ

- Ngân sách đạt ngưỡng đã chọn.
- Mục tiêu gần đến hạn.
- Có kết quả đồng bộ ngân hàng.
- Có khoản chi hoặc thanh toán mới trong nhóm.

Làm danh sách thông báo và trạng thái đã đọc trước khi thêm kênh gửi bên ngoài.

### Điều kiện hoàn thành

Báo cáo khớp dữ liệu giao dịch của cùng kỳ. Mở một chỉ số có thể truy về các giao dịch liên quan. Thông báo đã đọc vẫn giữ trạng thái sau khi tải lại trang.

## 14. Bước 19 — Hoàn thiện giao diện và liên kết với Figma

### Việc cần làm

1. Đối chiếu từng màn hình đã triển khai với thiết kế Figma Finora.
2. Dùng layout chung cho thanh bên, thanh đầu trang và vùng nội dung.
3. Tách partial cho thẻ số liệu, bảng, biểu mẫu và phân trang.
4. Thêm trạng thái đang tải, chưa có dữ liệu, thành công và lỗi.
5. Kiểm tra ở kích thước máy tính và điện thoại.
6. Dùng JavaScript phía trình duyệt cho bộ lọc hoặc thao tác tương tác cần thiết.
7. Giữ màu sắc, khoảng cách và kiểu chữ nhất quán giữa các trang.

### Danh sách màn hình cần đối chiếu

- Tổng quan.
- Hồ sơ và thiết lập cá nhân.
- Danh sách và chi tiết ví.
- Danh sách, tạo và chi tiết giao dịch.
- Danh mục.
- Ngân sách.
- Mục tiêu.
- Kết nối ngân hàng và lịch sử đồng bộ.
- Danh sách nhóm, chi tiết nhóm, khoản chi và thanh toán.
- Báo cáo và thông báo.

Có thể bổ sung phần gợi ý tài chính sau khi dữ liệu và báo cáo đã ổn định. Trước tiên xác định quy tắc tạo gợi ý và dữ liệu cần dùng.

## 15. Bước 20 — Kiểm thử và chuẩn bị vận hành

### 15.1. Kiểm thử nghiệp vụ

Dùng thư mục tests hiện có. Chọn công cụ kiểm thử phù hợp với Node.js đang dùng và cập nhật script test sau khi có bài kiểm thử thực tế.

Ưu tiên các trường hợp

- Tên tiếng Việt chuyển thành tên không dấu đúng.
- Giao dịch thu và chi thay đổi số dư đúng.
- Sửa và hủy giao dịch cho kết quả đúng.
- Chuyển tiền giữ nguyên tổng tài sản cùng loại tiền.
- Ngân sách tính đúng theo kỳ.
- Mục tiêu cập nhật đúng sau mỗi lần góp.
- Phân bổ khoản chi nhóm bằng tổng khoản chi.
- Thanh toán nhóm làm thay đổi số còn phải trả đúng.
- Đồng bộ lặp không tạo thêm giao dịch trùng.

### 15.2. Kiểm thử tích hợp

1. Chuẩn bị database thử riêng.
2. Chạy migration theo đúng thứ tự trên database thử.
3. Nạp dữ liệu mẫu phù hợp.
4. Chạy các luồng tạo ví, giao dịch, ngân sách và nhóm.
5. Kiểm tra trang HBS, kết quả truy vấn và thông báo lỗi.

### 15.3. Quản lý migration

- Giữ file 001 đã chạy làm mốc khởi tạo.
- Mỗi thay đổi cấu trúc mới có file migration riêng.
- Ghi lại migration đã áp dụng cho từng database.
- Thử migration trên database thử trước khi áp dụng vào dữ liệu đang dùng.
- Chuẩn bị bản sao dữ liệu và cách khôi phục trước các thay đổi lớn.

### 15.4. Tài liệu chạy dự án

Tạo README.md khi ứng dụng đã chạy ổn định. Ghi phiên bản môi trường đã dùng, cách cài thư viện, cách chuẩn bị database, cách chạy ứng dụng, chạy kiểm thử và danh sách biến cấu hình cần điền.

### Điều kiện hoàn thành

Người khác có thể làm theo README để khởi động dự án trên môi trường thử. Các luồng thu chi, báo cáo và nhóm có kết quả kiểm thử ghi nhận được.

## 16. Thứ tự thực hiện đề xuất

| Thứ tự | Hạng mục | Kết quả cần có |
| --- | --- | --- |
| 1 | Xác nhận bước 8–9 | 5 bảng và trigger hiện có được kiểm tra |
| 2 | Bước 10 | Trang HBS đọc PostgreSQL |
| 3 | Bước 11 | Màn hình hồ sơ và luồng tài khoản |
| 4 | Bước 12 | Ví và danh mục dùng được |
| 5 | Bước 13 | Nhập thu chi, lịch sử và số dư đúng |
| 6 | Bước 14 | Dashboard dùng dữ liệu thật |
| 7 | Bước 15 | Ngân sách và mục tiêu |
| 8 | Bước 16 | Màn hình ngân hàng, sau đó tích hợp nhà cung cấp |
| 9 | Bước 17 | Nhóm, chia khoản chi, thanh toán |
| 10 | Bước 18 | Báo cáo và thông báo |
| 11 | Bước 19 | Giao diện hoàn chỉnh theo Figma |
| 12 | Bước 20 | Kiểm thử và tài liệu vận hành |

Kiểm tra từng phần ngay khi làm xong. Bước 20 tổng hợp kiểm thử toàn hệ thống, không phải thời điểm đầu tiên bạn kiểm tra ứng dụng.

## 17. Việc nên làm ngay trong buổi tiếp theo

1. Mở Terminal tại /Users/quochuy/finora.
2. Xác nhận database bằng các lệnh ở mục 4 nếu chưa kiểm tra sau lần chạy SQL.
3. Tạo src/cau-hinh/co-so-du-lieu.js.
4. Tạo src/ung-dung.js và src/may-chu.js.
5. Tạo layout main.hbs và trang tong-quan.hbs.
6. Tạo route GET / để đọc số lượng người dùng.
7. Thêm script dev rồi chạy ứng dụng.
8. Mở trình duyệt và đối chiếu số liệu với PostgreSQL.

Dừng ở kết quả trang đầu hiển thị đúng dữ liệu. Sau đó chuyển sang hồ sơ người dùng và các nghiệp vụ tiếp theo.

## 18. Những quyết định cần chốt khi đến từng bước

| Chủ đề | Quyết định cần ghi lại |
| --- | --- |
| Ví và ngân hàng | Nguồn số dư của ví liên kết và cách tránh tính trùng |
| Giao dịch | Trạng thái nào được tính vào số dư, cách xử lý sửa và hủy |
| Tiền tệ | Phạm vi hỗ trợ, số chữ số thập phân và thời điểm cần tỷ giá |
| Ngân sách | Theo danh mục hay cả ví, kỳ cố định hay tùy chọn |
| Mục tiêu | Khoản góp là theo dõi hay có giao dịch chuyển tiền tương ứng |
| Nhóm | Thành viên tham gia, cách chia và cách ghi nhận thanh toán |
| Ngân hàng | Nhà cung cấp nào hỗ trợ tài khoản và giao dịch cần dùng |

Ghi lại lựa chọn thực tế vào tài liệu dự án trước khi viết migration liên quan. Các bảng mới và đường dẫn trong file này là phương án triển khai để bạn đọc và điều chỉnh.

