# Nhật ký — Người dùng tập trung (`iam`)

> Mỗi PR một mục, mới nhất trên cùng.

## 2026-12-02 · Chức danh không mang quyền
- Chốt: chức danh (Giám đốc, Trưởng phòng…) tách khỏi Vai trò và Nhóm quyền.
- Danh sách chức danh: bỏ cột Nhóm quyền, Vai trò; thêm cột Người đứng đầu đơn vị. Form chức danh: bỏ khối Nhóm quyền và Phân quyền theo chức danh, thêm công tắc Người đứng đầu đơn vị.
- Nhánh Viettel High Tech: chức danh đồng bộ từ Nhân sự, chỉ xem (khoá Thêm mới, bỏ Sửa / Xoá, không có nút ⋮). Nhánh nội bộ giữ Thêm / Sửa / Xoá.
- Phân quyền hiệu lực của người dùng = Nhóm quyền + Vai trò gán lẻ (bỏ nguồn Chức danh). Thêm điểm chưa chốt P-IAM-05.

## 2026-12-01 · Bỏ nhãn "Mới" trên các trường / cột thêm so với dev

## 2026-12-01 · Thêm / sửa đơn vị: chọn Đơn vị cha, không bắt buộc
- Hộp thoại đơn vị có ô Đơn vị cha (chọn, có tìm kiếm, xoá được); bỏ trống = đơn vị gốc. Chỉ chọn trong nhánh nội bộ; khi sửa không chọn được chính nó / đơn vị con.

## 2026-12-01 · Thêm mới nhóm quyền có khối Thành viên
- Khối Thành viên có ở cả Thêm mới và Chỉnh sửa nhóm quyền; thêm / gỡ thành viên áp dụng khi bấm Lưu.

## 2026-12-01 · Gộp lại 1 menu Quản lý người dùng; Tìm kiếm nâng cao như dev
- Một menu Quản lý người dùng (SSO + Người dùng hệ thống), cột Loại tài khoản; nút Gán nhóm quyền luôn trên thanh công cụ.
- Tìm kiếm nâng cao theo khuôn dev (Mã nhân viên, Tên đăng nhập, Họ và tên, Email, Số điện thoại, Lĩnh vực, Chức danh khoa học) + Loại tài khoản, Nhóm quyền (có "Chưa có nhóm quyền").

## 2026-12-01 · Chỉ đổi chỗ giảm thao tác: giữ 2 menu người dùng như dev
- Giữ menu Người dùng SSO / Người dùng hệ thống và 2 cây đơn vị như dev (bỏ gộp — không giảm thao tác).
- Danh sách người dùng: thêm cột chọn + nút Gán nhóm quyền luôn hiện trên thanh công cụ, cột Nhóm quyền. Gán trộn SSO + hệ thống qua Nhóm quyền → Thêm thành viên.
- Cây tổ chức đơn vị: nút "+ Thêm đơn vị" nổi bật.

## 2026-12-01 · Làm lại theo khuôn giao diện dev; thêm CRUD vai trò, Quản lý đơn vị
- Route đổi sang `#/qlnd/…`, bỏ chữ IAM trên giao diện; menu: Quản lý người dùng · Quản lý vai trò · Quản lý nhóm quyền · Quản lý đơn vị.
- Quản lý người dùng: cây đơn vị bên trái lọc danh sách (2 nhánh: Viettel High Tech đồng bộ SSO, Đơn vị nội bộ); 2 loại tài khoản SSO / Người dùng hệ thống; form chung khoá trường theo loại như dev.
- Quản lý vai trò: danh sách + Thêm mới / Chỉnh sửa / Xem / Xoá (form Thông tin vai trò + Phân quyền người dùng theo chức năng × thao tác).
- Quản lý nhóm quyền: form theo khuôn "Phân quyền theo chức danh" của dev (Phân hệ công tắc × Vai trò chọn nhiều + Toàn quyền), khối Thành viên.
- Quản lý đơn vị: Cây tổ chức đơn vị (+, ⋮ Thêm đơn vị con / Thêm chức danh / Sửa / Xoá) + Danh sách chức danh; form chức danh thêm ô Nhóm quyền.

## 2026-12-01 · Phân hệ Người dùng tập trung: gộp menu người dùng + Nhóm quyền đa phân hệ
- Thẻ "Người dùng tập trung" ở Danh sách Phân hệ (`#/ph/he-iam`) mở phân hệ IAM (`#/iam/…`), sidebar riêng: Người dùng · Nhóm quyền · Quản lý vai trò · Quản lý đơn vị.
- SCR-IAM-01 Danh sách người dùng: gộp Người dùng SSO + Người dùng hệ thống, lọc Loại (SSO / Nội bộ / LDAP), chọn nhiều → Gán / Gỡ nhóm quyền (SCR-IAM-02).
- SCR-IAM-03 Chi tiết người dùng: form chung khoá trường theo loại (SSO/LDAP chỉ sửa Học hàm/Học vị, Lĩnh vực); tab Phân quyền có Quyền hiệu lực kèm nguồn.
- SCR-IAM-04/05/06 Nhóm quyền: bảng phân hệ × vai trò, "Áp dụng toàn bộ phân hệ", thành viên trộn SSO + Nội bộ, thêm theo đơn vị / chức danh. SCR-IAM-07 Chức danh có Nhóm quyền mặc định; SCR-IAM-08 Vai trò có cột Thuộc nhóm quyền.
- Nguồn: khảo sát IAM dev 01/12/2026 (users chung bảng, userType; 6 module; 2 cây đơn vị). Điểm treo mới: P-IAM-01…04.
