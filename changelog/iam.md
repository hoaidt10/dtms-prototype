# Nhật ký — Người dùng tập trung (`iam`)

> Mỗi PR một mục, mới nhất trên cùng.

## 2026-12-02 · Toàn quyền dạng công tắc; popup xác nhận Vô hiệu nhóm quyền
- Form vai trò: Toàn quyền đổi sang công tắc giống form nhóm quyền.
- Vô hiệu / Kích hoạt nhóm quyền: popup xác nhận theo khuôn dev (Không / Có), đồng ý là áp dụng ngay.

## 2026-12-02 · Toàn quyền ở form vai trò; Vô hiệu nhóm quyền
- Form vai trò (Thêm mới / Chỉnh sửa): tích Toàn quyền để chọn / bỏ mọi thao tác áp dụng được của phân hệ; tự bật khi đã tích đủ.
- Chỉnh sửa nhóm quyền: nút Vô hiệu / Kích hoạt (áp dụng khi Lưu). Nhóm vô hiệu có nhãn ở danh sách, thành viên không nhận quyền của nhóm.

## 2026-12-02 · Danh sách người dùng theo đơn vị cùng cột với Danh sách người dùng
- Dùng chung bộ cột (Họ và tên … Trạng thái); màn đơn vị bỏ cột chọn, cột Thao tác và các nút Thêm mới / Gán / Gỡ nhóm quyền.

## 2026-12-02 · Bộ thao tác chuẩn cho phân quyền
- 11 thao tác: Xem danh sách, Xem chi tiết, Thêm mới, Chỉnh sửa, Xóa, Phê duyệt, Lập đề xuất, Kích hoạt, Hủy kích hoạt, Xuất file, Nhập file.
- Form vai trò: khối Phân quyền người dùng thành bảng Chức năng × 11 thao tác; ô "–" là thao tác không áp dụng cho chức năng.
- Form người dùng: cột Thao tác được phép hiện theo bộ thao tác chuẩn, đúng thứ tự.

## 2026-12-02 · Tìm kiếm nâng cao cho vai trò, nhóm quyền, người dùng theo đơn vị
- Quản lý vai trò: Mã vai trò, Tên vai trò, Phân hệ, Thuộc nhóm quyền (bỏ ô Phân hệ trên thanh công cụ).
- Quản lý nhóm quyền: Mã nhóm quyền, Tên nhóm quyền, Phân hệ, Vai trò.
- Quản lý người dùng: thêm điều kiện Đơn vị (chọn nhiều, gồm đơn vị con).
- Danh sách người dùng theo đơn vị: tìm kiếm nâng cao như Danh sách người dùng, bỏ Đơn vị.

## 2026-12-02 · Danh sách người dùng: cột Trạng thái
- Thêm cột Trạng thái cuối bảng: Hoạt động / Khoá tài khoản.

## 2026-12-02 · Form người dùng: khối Phân quyền theo nhóm quyền; Đổi mật khẩu lên thanh nút
- Gộp khối Nhóm quyền + Phân quyền hiệu lực thành "Phân quyền theo nhóm quyền": ô chọn Nhóm quyền, bảng STT · Phân hệ · Nhóm quyền · Vai trò · Thao tác được phép (áp dụng cả Thêm mới và Chỉnh sửa).
- Chỉnh sửa người dùng Local: nút Đổi mật khẩu chuyển lên thanh nút trên cùng, cạnh Khoá tài khoản / Huỷ / Lưu; bỏ ô Mật khẩu trong form sửa.

## 2026-12-02 · Loại tài khoản: SSO, AD, Local
- Dữ liệu mẫu và bộ lọc dùng 3 loại tài khoản SSO / AD / Local (thay "Người dùng hệ thống"); AD + Local là người dùng hệ thống (tạo tay, sửa toàn bộ, xoá được).
- Thêm mới người dùng: chọn Loại tài khoản AD hoặc Local; Local nhập mật khẩu, AD xác thực qua Active Directory (không có mật khẩu).

## 2026-12-02 · Quản lý đơn vị: Danh sách người dùng theo đơn vị thay Danh sách chức danh
- Khối phải là danh sách người dùng của đơn vị đang chọn (gồm đơn vị con): Họ và tên, Mã nhân viên, Tên đăng nhập, Loại tài khoản, Đơn vị, Chức danh, Nhóm quyền; không có cột Thao tác, bấm mã nhân viên mở form người dùng.
- Bỏ danh sách, Thêm mới / Chỉnh sửa / Xoá chức danh và mục ⋮ Thêm mới chức danh. Đơn vị nhánh SSO không còn nút ⋮.

## 2026-12-02 · Thêm cột Chức danh khoa học, Lĩnh vực (người dùng) và Vai trò (nhóm quyền)
- Danh sách người dùng: thêm cột Chức danh khoa học, Lĩnh vực (form thêm / sửa đã có hai trường này).
- Danh sách nhóm quyền: thêm cột Vai trò (nhóm Toàn quyền ghi "Vai trò quản trị của mọi phân hệ").

## 2026-12-02 · Danh sách nhóm quyền: bỏ cột Thành viên
- Hoàn tác thay đổi "chức danh không mang quyền" (giữ gắn nhóm quyền / vai trò theo chức danh, tuỳ chọn).
- Bảng danh sách nhóm quyền bỏ cột Thành viên; thành viên xem trong form nhóm quyền.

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
