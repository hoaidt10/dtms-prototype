# Nhật ký — Người dùng tập trung (`iam`)

> Mỗi PR một mục, mới nhất trên cùng.

## 2026-12-01 · Phân hệ Người dùng tập trung: gộp menu người dùng + Nhóm quyền đa phân hệ
- Thẻ "Người dùng tập trung" ở Danh sách Phân hệ (`#/ph/he-iam`) mở phân hệ IAM (`#/iam/…`), sidebar riêng: Người dùng · Nhóm quyền · Quản lý vai trò · Quản lý đơn vị.
- SCR-IAM-01 Danh sách người dùng: gộp Người dùng SSO + Người dùng hệ thống, lọc Loại (SSO / Nội bộ / LDAP), chọn nhiều → Gán / Gỡ nhóm quyền (SCR-IAM-02).
- SCR-IAM-03 Chi tiết người dùng: form chung khoá trường theo loại (SSO/LDAP chỉ sửa Học hàm/Học vị, Lĩnh vực); tab Phân quyền có Quyền hiệu lực kèm nguồn.
- SCR-IAM-04/05/06 Nhóm quyền: bảng phân hệ × vai trò, "Áp dụng toàn bộ phân hệ", thành viên trộn SSO + Nội bộ, thêm theo đơn vị / chức danh. SCR-IAM-07 Chức danh có Nhóm quyền mặc định; SCR-IAM-08 Vai trò có cột Thuộc nhóm quyền.
- Nguồn: khảo sát IAM dev 01/12/2026 (users chung bảng, userType; 6 module; 2 cây đơn vị). Điểm treo mới: P-IAM-01…04.
