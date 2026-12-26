# Hướng dẫn quản lý nhánh Git của Finora

## 1. Luồng làm việc

`develop → test → stable → main → production`

| Nhánh | Mục đích |
| --- | --- |
| `develop` | Phát triển và tổng hợp tính năng mới |
| `test` | Kiểm thử các thay đổi từ develop |
| `stable` | Tập hợp bản đã qua kiểm thử để xác nhận ổn định |
| `main` | Bản phát hành đã được chấp nhận |
| `production` | Bản dành cho môi trường vận hành |

Tên nhánh production tự nó chưa triển khai website. Việc triển khai cần được thiết lập riêng.

## 2. Tình trạng khi lập hướng dẫn

Dự án ở `/Users/quochuy/finora`. Khi kiểm tra, Git đang ở nhánh main và có nhánh theo dõi origin/main. Chưa thấy các nhánh còn lại trong danh sách nhánh local và remote đã lưu trên máy.

## 3. Tạo các nhánh lần đầu

Mở Terminal và chạy lần lượt.

~~~bash
cd /Users/quochuy/finora
git status
git fetch origin
git branch -avv
~~~

Nếu có thay đổi chưa lưu bằng commit, xử lý các thay đổi đó trước. Nếu origin đã có một trong các nhánh cần tạo, dùng nhánh có sẵn theo mục 4.

Cập nhật main trước khi tạo nhánh.

~~~bash
git switch main
git pull --ff-only origin main
~~~

Nếu bốn nhánh chưa tồn tại, tạo chúng từ cùng một mốc main.

~~~bash
git branch develop main
git branch test main
git branch stable main
git branch production main
~~~

Đẩy các nhánh lên GitHub và đặt nhánh theo dõi.

~~~bash
git push -u origin develop test stable production
git branch -avv
~~~

Các lệnh tạo nhánh chỉ cần chạy một lần. Nếu một lệnh báo lỗi, đọc thông báo trước khi chạy tiếp.

## 4. Nếu nhánh đã có trên GitHub

Sau khi `git fetch origin`, nếu thấy `origin/develop` mà chưa có nhánh local develop, chạy

~~~bash
git switch --track origin/develop
~~~

Làm tương tự cho nhánh khác nếu cần.

~~~bash
git switch --track origin/test
git switch --track origin/stable
git switch --track origin/production
~~~

Chỉ chạy dòng tương ứng với nhánh local chưa tồn tại. Khi đã có nhánh local, dùng `git switch tên-nhánh`.

## 5. Làm việc hằng ngày trên develop

~~~bash
git switch develop
git pull --ff-only origin develop
~~~

Sửa mã nguồn trong dự án. Xem thay đổi và chọn các file cần đưa vào commit.

~~~bash
git status
git add src database
git diff --cached --stat
git commit -m "Hoan thanh chuc nang moi"
git push origin develop
~~~

Nếu thay đổi nằm ở file khác, thêm đúng file đó vào lệnh git add. Kiểm tra danh sách trước khi commit. Thay nội dung thông điệp commit bằng việc vừa hoàn thành.

## 6. Chuyển develop sang test

Hoàn tất commit và push trên develop trước. Khi đứng ở test, lệnh merge sẽ đưa thay đổi từ develop vào test.

~~~bash
git status
git fetch origin
git switch test
git pull --ff-only origin test
git merge origin/develop
~~~

Nếu merge hoàn tất, chạy kiểm thử trên test, sau đó đẩy lên GitHub.

~~~bash
git push origin test
~~~

## 7. Chuyển test sang stable

Sau khi kiểm thử đạt yêu cầu và test đã được push.

~~~bash
git fetch origin
git switch stable
git pull --ff-only origin stable
git merge origin/test
~~~

Kiểm tra bản stable rồi đẩy lên GitHub.

~~~bash
git push origin stable
~~~

## 8. Chuyển stable sang main

Khi bản stable được chấp nhận để phát hành.

~~~bash
git fetch origin
git switch main
git pull --ff-only origin main
git merge origin/stable
~~~

Xem thay đổi và đẩy lên GitHub.

~~~bash
git push origin main
~~~

## 9. Chuyển main sang production

Chỉ thực hiện khi bản main đã được chọn để vận hành.

~~~bash
git fetch origin
git switch production
git pull --ff-only origin production
git merge origin/main
~~~

Sau khi xác nhận phiên bản đúng, đẩy nhánh production.

~~~bash
git push origin production
~~~

## 10. Xem đang đứng ở đâu

~~~bash
git branch --show-current
git status
git branch -avv
git log --oneline --graph --decorate --all -20
~~~

Xem thay đổi giữa hai nhánh sau khi fetch.

~~~bash
git fetch origin
git log --oneline origin/test..origin/develop
git diff --stat origin/test origin/develop
~~~

## 11. Khi có xung đột merge

Git sẽ liệt kê file bị xung đột. Dừng trước bước push.

~~~bash
git status
~~~

Mở từng file bị xung đột, đối chiếu nội dung hai bên và sửa thành nội dung mong muốn. Sau đó thêm từng file đã xử lý và hoàn tất merge.

~~~bash
git add duong-dan-file-da-sua
git commit
~~~

Thay đường dẫn mẫu bằng tên file thực tế. Nếu muốn hủy lần merge đang dở, dùng

~~~bash
git merge --abort
~~~

Nếu pull --ff-only báo nhánh đã phân kỳ hoặc push bị từ chối, kiểm tra git status và lịch sử trước khi làm tiếp. Tránh dùng push --force để vượt qua lỗi.

## 12. Quay về phát triển

Sau khi chuyển bản phát hành, quay về develop.

~~~bash
git switch develop
git pull --ff-only origin develop
~~~

Nếu có bản sửa trực tiếp ở nhánh phát hành, cần đưa bản sửa đó trở lại develop qua merge có kiểm tra để các bản sau tiếp tục chứa bản sửa.

## 13. Bảng tra nhanh

| Nguồn | Đích | Lệnh merge khi đã đứng ở đích |
| --- | --- | --- |
| develop | test | git merge origin/develop |
| test | stable | git merge origin/test |
| stable | main | git merge origin/stable |
| main | production | git merge origin/main |

Trước mỗi lần merge, commit và push nhánh nguồn, fetch origin, chuyển sang nhánh đích và cập nhật nhánh đích theo các mục trên. Nếu bất kỳ lệnh nào báo lỗi, dừng để xử lý trước khi chạy lệnh tiếp theo.

