# Nhật ký — Quản lý sản xuất (`sx`)

> Mỗi PR một mục, mới nhất trên cùng: `## 2026-12-01 · Tổng quan: góp ý 01/12; Mức độ dự án Trọng điểm / Thông thường
- Biểu đồ: Dự án theo giai đoạn (ghi chú: nhấn để xem chi tiết tiến độ dự án), Dự án theo tiến độ; khối KPI tách khỏi khối trên.
- KPI: Tỷ lệ hoàn thành tiến độ trước sản xuất / sản xuất / sau sản xuất đúng hạn (giai đoạn 1–2 / giai đoạn 3 bước 8–11 / bước 12–15; hạng mục đến hạn hoàn thành đúng hạn ÷ hạng mục đến hạn).
- Việc chờ quyết định: mỗi cấp cuộn khi nhiều việc; việc của chính tài khoản đang dùng mở Việc của tôi; dòng phụ "Vào Việc của tôi để xử lý".
- Danh sách dự án trọng điểm, bị chậm: bộ lọc Mức độ (Tất cả / Trọng điểm), Tiến độ (Tất cả / Chậm tiến độ); Chậm ở đâu liệt kê mọi hạng mục kế hoạch quá hạn và bước quy trình chờ quá hạn (tên bước + người thực hiện), kèm Chậm bao lâu, Tiến độ % từng chỗ.
- Dự án sản xuất: thêm trường Mức độ (Trọng điểm / Thông thường, bắt buộc) ở Thêm mới / Chỉnh sửa và chi tiết; dữ liệu mẫu Quan trọng → Thông thường.

## YYYY-MM-DD — <việc> (#PR)` + 2–5 gạch đầu dòng (màn, thay đổi, nguồn, điểm treo mới).
> Lịch sử trước T77: [lich-su-chung.md](lich-su-chung.md).
## 2026-12-10 · Tab Đầu tư mua sắm: 3 tab con; Danh mục vật tư có Thêm mới, Phê duyệt
- Tab con: **Danh mục vật tư** (mặc định) · **Danh sách đề xuất mua sắm** · **Tiến độ VTLK**.
- Danh mục vật tư: nút **Thêm mới** (thêm vật tư vào module có sẵn hoặc module mới; PM, Sub PM, quản trị) và **Phê duyệt** (Giám đốc dự án / quản trị, xác nhận); đã phê duyệt thì cả hai nút bị khoá. Bước 2 đổi tên "Giám đốc dự án phê duyệt" (bỏ VOffice). Lưu localStorage `sx-proto-bom`.
- Test: sx-dau-tu-mua-sam, t71-sx-s4.

## 2026-12-10 · Tab Nghiệm thu sản phẩm (OQC): 2 bảng — Nghiệm thu sản phẩm; Kết quả nhập kho về VHT theo lô giao hàng (gộp xuất hàng)
- Bảng 1 Nghiệm thu sản phẩm (OQC, lô nghiệm thu, thông tin nghiệm thu — như trước). Bỏ khối Tổng hợp nhập kho, xuất hàng.
- Bảng 2 **Kết quả nhập kho về VHT theo lô giao hàng** gộp bảng Xuất hàng / kế hoạch giao hàng thành phẩm: cây Hợp đồng sản xuất → Lô; cột nhập kho (đã nhập, ngày nhập / phiếu nhập kho) + xuất hàng (đợt / đơn vị nhận, ngày kế hoạch xuất, đã xuất, phiếu xuất kho) + Tồn kho VHT; đợt xuất phân vào lô theo nhập trước – xuất trước. `SxKq.stockShip`.

## 2026-12-10 · Tab Đầu tư mua sắm: tab con Tiến độ VTLK
- Tab Đầu tư mua sắm chia 2 tab con: **Đề xuất mua sắm** (Danh mục vật tư + Danh sách đề xuất mua sắm) và **Tiến độ VTLK** (đã giao / dự kiến giao / bị chậm theo từng hợp đồng mua sắm của dự án — dùng lại `SxKq.vtlkBlock`, kèm CSS ô chỉ số).
- Test: sx-dau-tu-mua-sam.

## 2026-12-10 · Tab Đầu tư mua sắm: block Danh mục vật tư (eBOM); chỉ lập ĐXMS vật tư khi danh mục đã phê duyệt
- Block **Danh mục vật tư** đầu tab: 3 bước (Kỹ sư khai báo → Giám đốc dự án phê duyệt trên VOffice → Lập ĐXMS), bảng Sản phẩm → Module → Vật tư (Nguồn vốn, Loại chi phí, Khoản mục chi phí, ĐVT, Còn lại khả dụng, Số lượng đề xuất, Giá trị dự tính, Đề xuất mua sắm), tổng giá trị dự tính / còn lại khả dụng. Theo màn "Danh mục mua sắm theo sản phẩm (eBOM)".
- Danh mục chưa phê duyệt (hoặc chưa có): [Lập đề xuất mua sắm] › Vật tư / Linh kiện bị khoá; mở thẳng route lap-dxms cũng bị chặn. Tài sản cố định không phụ thuộc danh mục.
- Dữ liệu mẫu `D.sxBom` (DA-001 đã phê duyệt, DA-002 chờ phê duyệt). Test: sx-dau-tu-mua-sam, t71-sx-s4 (bảng danh sách đánh dấu `data-sxi-dx`).

## 2026-12-10 · Tab Hồ sơ chuyển giao: lý do / ngày thay đổi phiên bản, tải tệp; Sản phẩm sẵn sàng có lịch sử phiên bản
- Tab con Hồ sơ chuyển giao: bỏ cột Trạng thái; thêm Lý do thay đổi phiên bản, Ngày thay đổi; Ngày release = ngày release lần đầu; cột Tệp tải xuống được (icon + tên tệp). Dòng tóm tắt thêm "từ công đoạn Nghiên cứu".
- Tab con Sản phẩm sẵn sàng: thêm Lịch sử phiên bản (các phiên bản cùng mã đã release từ COP1), Lý do thay đổi phiên bản, Ngày thay đổi. `D.sxCop1` products thêm phần tử thứ 4 = lý do thay đổi (VT-25 v2.1_HW_Rev3).
- Tab con **Danh mục BOM** (đề xuất của Claude vì không đọc được artifact nguồn): Thông tin BOM (mã, sản phẩm, phiên bản BOM, ngày release, nguồn đồng bộ từ công đoạn Nghiên cứu, quy mô, lịch sử phiên bản, lý do thay đổi) + cây Sản phẩm → Module → Linh kiện (MPN, nhà sản xuất, ĐVT, SL / 1 sản phẩm, vị trí lắp, loại cung ứng, thay đổi so với bản trước). Chỉ xem. Dữ liệu `D.sxEbom` (VT-25, QĐ-12).

## 2026-12-10 · Thêm kế hoạch chọn mọi hạng mục cha; Danh sách đề xuất mua sắm bỏ ô Tất cả / thống kê
- Thêm kế hoạch: trường **Thuộc hạng mục** liệt kê mọi hạng mục đang có (giai đoạn, bước, mục con, hạng mục đã thêm kể cả chưa phê duyệt), thụt lề theo cấp. Hạng mục thêm dưới mục lá biến mục đó thành nhóm (`attach` trong sx-du-an.js); sau khi thêm, cây mở tới và tô sáng dòng mới.
- Tab Đầu tư mua sắm của dự án: bỏ ô "Tất cả" của Trạng thái (bấm lại trạng thái đang chọn để bỏ lọc). Menu Đầu tư mua sắm: bỏ ô thống kê Loại / Trạng thái, lọc bằng Tìm kiếm nâng cao.
- PASXKD: nhãn "Nhiệm vụ được giao (không bắt buộc)" → "Nhiệm vụ được giao".

## 2026-12-10 · Menu Đầu tư mua sắm; Bất thường bỏ Thao tác / Thêm mới; tìm kiếm nâng cao các danh sách
- Menu mới **Đầu tư mua sắm** (#/sx/dau-tu-mua-sam, SX-24): tổng hợp tab Đầu tư mua sắm của mọi dự án trong phạm vi xem, thêm cột Dự án (tên, mã), cột Đề xuất mua sắm 2 dòng (mã, tên); chỉ xem. Tìm kiếm nâng cao: Đề xuất mua sắm (mã / tên), Dự án, Loại, Trạng thái, Đề tài / nhiệm vụ, Giá trị đề xuất từ – đến, Người tạo.
- Bất thường sản xuất: bỏ cột Thao tác và Thêm mới ở danh sách (tab dự án giữ). Tìm kiếm nâng cao: Phiếu bất thường (tên / mã), Sản phẩm theo tên, Đơn vị xử lý; bỏ Mã SP.
- Nhiệm vụ đơn vị: ô Nhiệm vụ (tên / mã), Người đầu mối → Chủ nhiệm, bỏ Nguồn; thêm cột Dự án, Mức ưu tiên. Việc của tôi: ô Công việc (tên / mã), bỏ Người thực hiện.
- Phương án SXKD: chuyển sang khuôn danh sách chung — ô tìm kiếm, tìm kiếm nâng cao (Phương án, Sản phẩm, Điều kiện đầu vào, Trạng thái, Dự án sản xuất), Xuất Excel. Dự án sản xuất: tìm theo Dự án (tên / mã), Sản phẩm.
- Nút thao tác trong dòng danh sách (Sửa, Xoá…) không còn mở chi tiết theo dòng (sx-chung.js). Test `e2e/sx-danh-sach-tong-hop.spec.mjs`; sửa sx-cong-viec-con, t71-sx-s0.

## 2026-12-09 · Bỏ menu Thay đổi kỹ thuật, Nghiệm thu sản phẩm, Báo cáo, Mẫu thông báo
- Sidebar còn: Tổng quan, Quản lý nhiệm vụ, Phương án sản xuất kinh doanh, Dự án sản xuất, Bất thường sản xuất, Hồ sơ tài liệu, Quản lý quy trình.
- Route #/sx/thay-doi, #/sx/nghiem-thu, #/sx/bao-cao/…, #/sx/mau-thong-bao giữ cho liên kết từ Việc của tôi / Tổng quan / tab dự án.
- Test: t71-sx-s0 (danh sách menu), s12, s13 mở báo cáo / mẫu thông báo bằng route.

## 2026-12-09 · Bỏ menu Cung ứng vật tư; tab Đầu tư mua sắm của dự án; bước 4 kế hoạch theo trạng thái mua sắm
- Menu: bỏ nhóm **Cung ứng vật tư** (Nhu cầu vật tư, Đề xuất mua sắm). Route #/sx/nhu-cau, #/sx/mua-sam giữ cho liên kết từ Việc của tôi / Tổng quan / Báo cáo.
- Chi tiết dự án: tab Mua sắm & hợp đồng đổi thành **Đầu tư mua sắm**, bố cục theo màn Danh sách đề xuất mua sắm (lọc Loại: Vật tư / Tài sản cố định; Trạng thái: Dự thảo / Đã đề xuất / Hoàn thành; cột STT, Thao tác, Trạng thái, Loại, Mã đề xuất / hồ sơ, Tên, Đề tài / nhiệm vụ, Giá trị, Người tạo, Ngày tạo). Bỏ các khối Hợp đồng, Nhập kho, Tiến độ tập kết vật tư của tab.
- Nút **[Lập đề xuất mua sắm]** xổ 2 lựa chọn: Vật tư / Linh kiện → màn "Lập đề xuất mua sắm"; Tài sản cố định → màn "Thêm mới hồ sơ phê duyệt KĐT" (bản tượng trưng của màn ĐTMS, route #/sx/du-an/<mã>/lap-dxms | lap-kdt, SCR-SX-01).
- Tab Kế hoạch: bước 4 = **Đề xuất mua sắm vật tư** + nhóm **Đề xuất mua sắm tài sản cố định** (mục con = hạng mục TSCĐ của dự án); trạng thái Chưa bắt đầu / Đã đề xuất / Chờ mua sắm / Hoàn thành lấy từ tab Đầu tư mua sắm; bỏ **Tiến độ cung ứng**. Xem chi tiết bước 4 và mục con → tab Đầu tư mua sắm.
- Dữ liệu mẫu `D.sxInvestVt`, `D.sxTscd` (`js/sx-data.js`); test `e2e/sx-dau-tu-mua-sam.spec.mjs`, sửa t71-sx-s1, s4, qt, t74 theo màn mới.

## 2026-12-03 · Chi tiết dự án: góp ý VHT Khối 2 — kết quả sản xuất, IQC, nhập kho, xuất hàng, VTLK; tab Dữ liệu MES
- Tab Dữ liệu VMMS chỉ hiện ở dự án Khối 1; dự án Khối 2, 3 hiện tab **Dữ liệu MES** (`js/sx-mes.js`: đơn vị sản xuất, lệnh sản xuất, sản lượng theo ngày, đo kiểm IPQC / OQC theo trạm, IQC) — kết nối MES đối tác GIẢ LẬP.
- Tiến độ và chất lượng: thêm **Kết quả sản xuất** (sản lượng hôm nay, lũy kế / tổng dự án, 7 ngày gần nhất), **Tổng hợp lỗi đo kiểm IPQC / OQC** (trong ngày, lũy kế), **Tiến độ IQC** theo lô hàng về; nguồn VMMS (Khối 1) / MES đối tác (Khối 2, 3).
- Nghiệm thu sản phẩm: thêm **Nhập kho về VHT theo lô giao hàng** (gom theo hợp đồng sản xuất với đối tác / VMC), **Xuất hàng / kế hoạch giao hàng thành phẩm**, **Tiến độ VTLK** theo hợp đồng mua sắm (đã giao / dự kiến / bị chậm).
- Số liệu chung ở `js/sx-ket-qua.js` (SxKq, dữ liệu mẫu DA-001, DA-003, DA-005). Treo: kế hoạch giao hàng thành phẩm lấy từ Kho hay lập ở QLSX.

## 2026-11-30 · Bỏ link Lập đề xuất ở bảng Nhu cầu vật tư và banner ở chi tiết danh mục
- Bảng Nhu cầu vật tư: cột Đề xuất mua sắm chỉ hiện đề xuất đã lập. Chi tiết danh mục: bỏ banner "Danh mục đã được phê duyệt…" kèm nút. Lập đề xuất mua sắm còn ở icon Thao tác (bảng danh mục) và nút đầu màn chi tiết.

## 2026-11-30 · Bỏ link Lập đề xuất ở cột Đề xuất mua sắm (danh mục)
- Bảng Danh mục vật tư cần mua và màn chi tiết danh mục: ô Đề xuất mua sắm chỉ hiện đề xuất đã lập (chưa có → "-" / ẩn); Lập đề xuất qua icon Thao tác, banner, nút đầu màn. Bảng Nhu cầu vật tư giữ link.

## 2026-11-30 · Danh mục đã duyệt: Lập đề xuất mua sắm dễ thấy
- Chi tiết danh mục vật tư cần mua đã phê duyệt, chưa có đề xuất: banner "Danh mục đã được phê duyệt…" kèm nút **Lập đề xuất mua sắm**; ô Đề xuất mua sắm hiện link Lập đề xuất mua sắm (người không quản lý dự án thấy "Chưa lập đề xuất").
- Bảng Danh mục vật tư cần mua: icon riêng Lập đề xuất (tài liệu có dấu +, `SxChung.ib('propose')`) thay dấu + chung; cột Đề xuất mua sắm có link Lập đề xuất. Bảng Nhu cầu vật tư: dòng thuộc danh mục đã duyệt có cùng link.
- Test: t71-sx-s10 kiểm banner và các nút Lập đề xuất sau khi duyệt.

## 2026-11-30 · Đồng bộ dữ liệu Nhu cầu vật tư ↔ Danh mục vật tư cần mua ↔ Đề xuất mua sắm
- Dữ liệu mẫu (`js/sx-data.js`): mọi đề xuất mua sắm lập từ một danh mục đã duyệt — thêm DMVT-2026-002 (VT-25 đợt 1 → ĐXMS-2026-0058), DMVT-2026-003 (WM-6 → ĐXMS-2026-0066), DMVT-2026-004 (VT-25 đợt 2, đầu nối MIL → đề xuất gửi lỗi); DMVT-2026-001 số lượng = phần còn thiếu (10 / 12); đầu nối MIL không còn nằm ở cả hai đề xuất.
- Vật tư WM-6 trong đề xuất gia công trọn gói: Bên mua sắm = VHT mua trực tiếp (trước hiện "Đối tác mua" nhưng lại có đề xuất).
- Trạng thái danh mục đã lập đề xuất tách **Đang đề xuất** (chưa tạo trên ĐTMS) / **Đã đề xuất** (đã tạo trên ĐTMS) — trùng nhãn với dòng nhu cầu (`js/sx-nhu-cau.js`).
- Test: t71-sx-s4 cập nhật số lượng, nhãn trạng thái.

## 2026-11-30 · Phân trang đồng bộ cho mọi bảng
- `SxChung.table` (`js/sx-chung.js`): bảng của kit + bộ phân trang chung (`UI.pager`, 10 / 20 / 50 bản ghi/trang, Tổng số bản ghi) giống màn danh sách; STT đánh tiếp theo trang; trạng thái trang theo route + cột.
- Thay 57 bảng trong màn chi tiết / tab dự án / eForm của 14 file `js/sx-*.js` (Bất thường, Thay đổi, Nghiệm thu, Nhu cầu vật tư, DMVT, Đề xuất mua sắm, PASXKD, Kế hoạch, Nhân sự, Điều kiện sản xuất, VMMS, Báo cáo, luồng…).
- Tab Tài liệu: phân trang theo danh mục (tài liệu đi liền danh mục, STT 1.1, 1.2…); thêm danh mục mới mở trang cuối. Sửa lỗi cũ: Thêm danh mục tài liệu không lưu (lệnh lưu nằm trong chú thích).
- Không phân trang: bảng trong hộp thoại, bảng nhập liệu của form (Đề xuất mua sắm, sửa DMVT) và bảng cây (Kế hoạch, Công việc con) — đổi trang phải vẽ lại màn.
- Test: các spec sx / t71 / t74 không ca đỏ thêm.

## 2026-11-30 · Tab Kế hoạch: Xoá hạng mục
- Cột Thao tác của cây Kế hoạch (`js/sx-du-an.js`) thêm **Xoá** cho hạng mục người dùng thêm (Thêm kế hoạch) — `SxKh.delMode` (`js/sx-ke-hoach.js`):
  - lần bổ sung còn **Nháp / Bị trả lại** → xoá ngay (có xác nhận; lần bổ sung rỗng bị bỏ);
  - đã được **phê duyệt**, chưa hoàn thành, chưa giao công việc → **Gửi duyệt xoá** (bắt buộc lý do) = một lần điều chỉnh "Xoá hạng mục" ở tab Phê duyệt kế hoạch; được duyệt thì hạng mục mất khỏi cây. Đang chờ duyệt xoá thì không sửa / xoá thêm.
- 15 bước theo QT.VHT.TTSX.4A.1.1 và mục con chuẩn (bước 4, 9) không xoá — các màn mua sắm, bán thành phẩm, nghiệm thu gắn vào các bước này.
- Test: sx-cong-viec-con thêm 1 ca; các spec có Kế hoạch không ca đỏ thêm.

## 2026-11-30 · Nhu cầu vật tư: cột Đề xuất mua sắm đồng bộ với Danh mục vật tư cần mua
- Cột **Đề xuất mua sắm** của bảng Nhu cầu vật tư hiện như bảng Danh mục vật tư cần mua: tên đề xuất (link xem chi tiết) + dòng phụ mã ĐXMS (hoặc "Chưa có mã ĐXMS"); dùng chung hàm `propCell` (`js/sx-nhu-cau.js`). Cột rộng 260.

## 2026-11-30 · Link điều hướng: chỉ tooltip, bỏ con trỏ "?"
- Ở các màn Sản xuất, rê chuột vào link điều hướng (tên kèm mã, dự án…) chỉ hiện tooltip, con trỏ bàn tay thay cho con trỏ dấu "?" (`cursor: help` của `.link` trong `assets/app.css` dùng chung). Ghi đè trong `js/sx-chung.js` theo phạm vi `html.sx-on` (bật khi route `#/sx/…`) — không sửa CSS dùng chung, màn ĐTMS giữ nguyên.

## 2026-11-30 · Icon Gửi / Phê duyệt trong bảng rõ hơn
- Icon Gửi phê duyệt (Danh mục vật tư cần mua) và Trình phê duyệt (Phê duyệt kế hoạch) dùng icon tên lửa của UI vẽ nét trắng (cho nền đỏ) nên chìm trên nền trắng; icon dấu tích chỉ 12px. Thêm icon riêng của bảng trong `SxChung.ib` (`js/sx-chung.js`): **send** (máy bay giấy) và **approve** (dấu tích trong vòng tròn), 20px, nét currentColor như Sửa / Xoá.
- Dùng ở: Gửi phê duyệt danh mục (`js/sx-nhu-cau.js`), Trình phê duyệt / Phê duyệt kế hoạch (`js/sx-ke-hoach.js`), Sử dụng mẫu tài liệu (`js/sx-du-an.js`), Xác nhận hoàn thành OQC (`js/sx-nghiem-thu.js`).

## 2026-11-30 · Đồng bộ nút thao tác trong bảng: icon, cột Thao tác ngay sau STT
- Helper dùng chung của phân hệ (`js/sx-chung.js`): `SxChung.ib` (nút icon có tooltip + aria-label), `SxChung.upIcon` (tải tệp dạng icon), `SxChung.acts`.
- Nút chữ trong bảng đổi thành icon: Cập nhật / Cập nhật tiến độ / Tiếp nhận (bút), Xoá, Sửa, Tải file lên / Tải lại (tải lên), Phê duyệt (dấu tích), Trả lại (mũi tên quay lại), Trình phê duyệt / Gửi phê duyệt (tên lửa), Lập đề xuất mua sắm (dấu cộng), Gửi lại sang ĐTMS (làm mới), Sử dụng mẫu (dấu tích).
- Cột Thao tác chuyển lên ngay sau STT ở: Hoàn thiện đầu vào PASXKD (4 bảng), Hồ sơ của gói chuyển giao, Điều kiện sản xuất, Nhân sự, Phê duyệt kế hoạch, Tài liệu dự án, Chọn mẫu tài liệu, Nghiệm thu sản phẩm, Thông tin nghiệm thu nhập tay, Đánh giá OQC, Tiến độ tập kết vật tư, Nhu cầu vật tư (trước cột chọn). Đề xuất mua sắm: Gửi lại chuyển từ cột Trạng thái gửi ĐTMS vào cột Thao tác. Bảng cây Kế hoạch (không có STT) giữ nguyên.
- File: `js/sx-pasxkd.js`, `js/sx-chuyen-giao.js`, `js/sx-du-an.js`, `js/sx-ke-hoach.js`, `js/sx-nghiem-thu.js`, `js/sx-nhu-cau.js`, `js/sx-mua-sam.js`. Test: 2 assertion nút Cập nhật tiến độ đổi sang kiểm tra tooltip; các spec liên quan không ca đỏ thêm.

## 2026-11-30 · Nhu cầu vật tư bỏ tự tách 60/40; Đợt mua sắm theo Danh mục vật tư cần mua
- **Nhu cầu vật tư** (`js/sx-nhu-cau.js`): bỏ tự tách 2 đợt (60% / 40%, cách 30 ngày) — mỗi vật tư của dự án một dòng = tổng nhu cầu (định mức × số lượng dự án), cần trước ngày bắt đầu Tổ chức sản xuất. Cần chia theo mốc thì sửa số lượng / ngày cần.
- **Danh mục vật tư cần mua** có trường **Đợt mua sắm**: lập mới tự đánh số đợt tiếp theo của dự án, sửa được ở Chỉnh sửa; hiện ở bảng danh mục, chi tiết, form duyệt (`js/eforms/sx-ms.js`). Danh mục mẫu DMVT-2026-001: đợt 1 (`js/sx-data.js`).
- **Lập đề xuất mua sắm** (`js/sx-mua-sam.js`): Đợt mua sắm lấy theo danh mục (chỉ đọc), tên gợi ý "… đợt n theo <mã danh mục>"; lọc Đợt ở danh sách theo các đợt đang có.
- Test: t71-sx-s4, t71-sx-s10 (Pin VT-25: nhu cầu 80, tồn 30, thiếu 50), sx-cong-viec-con cập nhật — 25 ca xanh; các spec liên quan không ca đỏ thêm.

## 2026-11-30 · Rà soát Nhu cầu vật tư: tên bảng MBOM, danh mục theo từng dòng, đồng bộ / khoá số lượng
- Bảng MBOM đổi tên **Định mức vật tư (MBOM)** (trước: "Danh mục vật tư" — dễ nhầm với Danh mục vật tư cần mua) (`js/sx-nhu-cau.js`).
- Danh mục vật tư cần mua **gắn theo từng dòng nhu cầu** (giữ mã dòng): đưa đợt 1 vào danh mục thì đợt 2 cùng vật tư vẫn chọn, lập danh mục riêng được; số lượng cần mua gộp theo vật tư. Trạng thái Đang / Đã đề xuất của dòng lấy theo đề xuất lập từ danh mục của dòng đó (đề xuất cũ không qua danh mục vẫn khớp dự án + vật tư). Danh mục mẫu cũ (không có mã dòng) khớp dự án + vật tư.
- **Sửa dòng nhu cầu**: danh mục Nháp / Bị từ chối → số lượng cần mua của danh mục tính lại theo nhu cầu mới; danh mục đã gửi duyệt / đã duyệt hoặc đã có đề xuất → khoá số lượng (hộp thoại ghi lý do). Bỏ vật tư khỏi danh mục thì bỏ luôn các dòng nhu cầu của vật tư đó.
- Test: t71-sx-s10 ca "Nhu cầu vật tư" viết lại theo dòng theo đợt (đỏ từ trước, nay xanh); sx-cong-viec-con thêm 1 ca. Các spec có Nhu cầu / Mua sắm không ca đỏ thêm.

## 2026-11-30 · Nhiệm vụ đơn vị đồng bộ tên gọi; Nhu cầu vật tư → Danh mục vật tư cần mua (phê duyệt) → Đề xuất mua sắm
- **Nhiệm vụ đơn vị** (`js/sx-cong-viec.js`): Thêm mới, Chỉnh sửa, Xem chi tiết đổi "công việc" thành "nhiệm vụ đơn vị" (tiêu đề, Mã / Tên, cảnh báo quá hạn, thông báo lỗi); bỏ trường **Loại** và **Hạng mục kế hoạch**. Công việc từ kế hoạch giữ nguyên.
- **Danh mục vật tư cần mua** (mới, `js/sx-nhu-cau.js`): ở Nhu cầu vật tư chọn dòng còn thiếu (cùng dự án, VHT mua) → **Lập danh mục vật tư cần mua** (Nháp, số lượng = còn thiếu) → Sửa / Xoá / **Gửi phê duyệt** → luồng mới **SX-DMVT** (Lãnh đạo Khối Duyệt / Từ chối có lý do; `js/sx-data.js`, eForm `js/eforms/sx-ms.js`, `js/sx-flow.js`) → Đã phê duyệt mới **Lập đề xuất mua sắm**. Bảng Danh mục vật tư cần mua trên màn Nhu cầu vật tư, chi tiết `#/sx/nhu-cau/dm/<mã>`; trạng thái dòng nhu cầu thêm Đang lập danh mục / Danh mục chờ duyệt / bị từ chối / đã duyệt. Dữ liệu mẫu DMVT-2026-001 (QĐ-12, đã duyệt).
- **Lập đề xuất mua sắm** (`js/sx-mua-sam.js`): bắt buộc chọn **Danh mục vật tư cần mua đã phê duyệt** (một danh mục một đề xuất); dự án, vật tư, số lượng theo danh mục (không sửa). Đề xuất vẫn phải được duyệt ở QLSX (SX-MS) rồi mới tạo đề xuất mua sắm trên ĐTMS. Không còn lập đề xuất thẳng từ Nhu cầu vật tư. eForm duyệt đề xuất hiện tên đề xuất (chưa có mã ĐXMS).
- Test: t71-sx-s4 (sản phẩm chưa chuyển giao, Cảnh C), t71-sx-s10 (luồng danh mục) viết lại; sx-cong-viec-con thêm 1 ca.

## 2026-11-27 · Tab Nghiệm thu: Xuất Excel; tab Tài liệu: danh mục tự do (sửa / xoá cả danh mục mặc định)
- **Nghiệm thu sản phẩm** (tab dự án, `js/sx-nghiem-thu.js`): nút **Xuất Excel** — xuất đúng các dòng (thử nghiệm thực tế, OQC, đề nghị nghiệm thu, thông tin nghiệm thu) và cột đang hiện, bỏ cột Thao tác; tệp `Nghiem thu san pham <mã dự án>.csv` (GIẢ LẬP như Xuất Excel các danh sách — thật: .xlsx).
- **Tài liệu** (tab dự án, `js/sx-du-an.js`): danh mục không còn cố định — ngoài thêm danh mục, **Sửa tên / Xoá** được cả danh mục mặc định, theo từng dự án (`U.docKindName`, `U.docKindDel`); Xoá khi danh mục chưa có tài liệu. Mã danh mục thêm mới không trùng sau khi xoá.
- Test: sx-cong-viec-con thêm 1 ca; các spec có Nghiệm thu / Tài liệu không ca đỏ thêm.

## 2026-11-27 · Bất thường sản xuất: cột Thao tác Sửa / Xoá
- Danh sách **Bất thường sản xuất** và bảng **Phiếu bất thường** ở tab Bất thường & thay đổi của dự án (`js/sx-bat-thuong.js`): thêm cột **Thao tác** (Sửa, Xoá) — cùng quy tắc nút ở Chi tiết phiếu: phiếu **Lưu nháp** (chưa gửi vào luồng xử lý); người lập, Giám đốc dự án hoặc quản trị. Phiếu đã gửi xử lý theo luồng SX-BT (bị trả lại sửa ở bước 1, đang xử lý sửa tab Phân tích và xử lý).
- Bấm nút trong dòng không mở chi tiết; Xoá ở danh sách / tab dự án thì ở lại màn đang đứng.
- Test: sx-cong-viec-con thêm 1 ca, ca "Mục 3" đổi chỉ số cột (16 ca xanh); các spec có Bất thường không ca đỏ thêm.

## 2026-11-27 · Điều kiện sản xuất: Tài liệu, phương pháp công nghệ do người dùng tự cập nhật
- Nhóm **Tài liệu, phương pháp công nghệ (Method)**: MD1 (phiên bản sản phẩm có trong Kho sản phẩm sẵn sàng sản xuất) và MD2 (tài liệu sản xuất bàn giao cho đơn vị sản xuất) không còn do hệ thống tự đánh giá theo gói chuyển giao / luồng SX-BGNM — có **Cập nhật tiến độ**, Sửa, Xoá như các điều kiện khác (`js/sx-chuyen-giao.js`, `js/sx-data.js`).
- Mọi tiêu chí: kết quả người dùng đã xác nhận được ưu tiên; dự án đã qua sản xuất mà chưa có xác nhận thì hiện "Đạt trước khi đưa vào hệ thống" (trước đây ghi đè cả kết quả đã cập nhật). Luồng bàn giao tài liệu SX-BGNM vẫn chạy, bước cuối không còn tự cập nhật 4M. DA-SX-2026-002 thêm xác nhận MD1 vào dữ liệu mẫu (giữ 12/13).
- Test: sx-cong-viec-con thêm 1 ca; các spec có Điều kiện sản xuất không ca đỏ thêm (ca t71-sx-qt "… 4M tự đạt" đỏ từ trước, nay khác thiết kế).

## 2026-11-27 · Điều kiện sản xuất: Xoá mọi điều kiện; nút Cập nhật tiến độ
- Tab **Điều kiện sản xuất** của dự án (`js/sx-chuyen-giao.js`): nút **Xoá** ở mọi dòng — cả tiêu chí mặc định theo QT (trước chỉ dòng người dùng thêm), có hộp thoại xác nhận, ghi lịch sử dự án; tiêu chí hệ thống tự đánh giá (phát hành gói chuyển giao, bàn giao tài liệu) không sửa / xoá. Tiêu chí mặc định xoá theo từng dự án (`U.m4h`).
- Nút **Cập nhật** đổi thành **Cập nhật tiến độ**.
- Test: t74-comment-qlsx ca #97 cập nhật (tiêu chí mặc định xoá được); các spec có Điều kiện sản xuất không ca đỏ thêm.

## 2026-11-27 · PASXKD: tải kèm tài liệu cho từng mục đầu vào
- Tab **Hoàn thiện đầu vào** (`js/sx-pasxkd.js`): cả 4 bảng B1.1 đầu vào, B1.2 cấu hình / lô, B1.3 hạng mục / gói, B1.4 khoản chi phí thêm cột **Tài liệu** — **Tải lên** (nhiều tệp) và Xoá từng tệp (có xác nhận); ghi vào Lịch sử của phương án.
- Quyền: người lập khi phương án Đang chuẩn bị / Trả lại; ở B1.1 người được giao dòng đó cũng tải được. Chờ phê duyệt / Đã phê duyệt chỉ xem. Lưu tên tệp, ngày, người tải (GIẢ LẬP — thật: lưu Quản lý tài liệu).
- Test: sx-cong-viec-con thêm 1 ca; các spec có PASXKD (sx-cong-viec-con, t71-sx-qt, t71-sx-s12, ui-rules) không ca đỏ thêm.

## 2026-11-27 · PASXKD không cần nhiệm vụ; bỏ Lập dự án ở Chi tiết PASXKD; Quản lý quy trình chỉ quy trình Sản xuất
- **Phương án SXKD** (`js/sx-pasxkd.js`): Nhiệm vụ được giao không bắt buộc — lập và duyệt được khi chưa có nhiệm vụ / dự án (bỏ chặn "không có nhiệm vụ đơn vị"); dòng đầu vào nhiệm vụ không làm thiếu căn cứ.
- **Chi tiết PASXKD**: bỏ nút Lập dự án sản xuất — lập dự án ở menu Dự án sản xuất › Thêm mới (chọn PASXKD đã phê duyệt).
- **Quản lý quy trình** (menu Sản xuất): bỏ các quy trình ĐTMS, chỉ còn 3 quy trình Sản xuất (`D.sxWorkflows`, `js/sx-data.js`): Quy trình hoạt động sản xuất, Quy trình quản lý bất thường trong sản xuất, Quy trình quản lý thay đổi kỹ thuật trong sản xuất (mã Camunda, ngày deploy GIẢ LẬP; chưa có BPMN nên chưa có sơ đồ). Trường Quy trình của phiếu bất thường (`js/sx-bat-thuong.js`) lấy theo danh sách này.
- **File phân hệ khác** `js/quy-trinh.js` (quan-tri): thêm `wfs()` — route `#/sx/…` đọc `D.sxWorkflows`, ĐTMS giữ `WORKFLOWS`. Ma trận hành động, Giám sát tiến trình chưa đổi.
- Test: sx-cong-viec-con thêm 1 ca. So với trước khi sửa (t71-*, t74-*, sx-*, ui-rules, luong*, quy-trinh*, ma-tran*): không ca đỏ thêm.

## 2026-11-27 · Đề xuất mua sắm: phải được duyệt thì mới tạo ĐXMS trên ĐTMS
- Góp ý mới (thay "Lưu gọi API ngay" ở mục dưới): màn Lập đề xuất mua sắm có **Lưu nháp** / **Gửi phê duyệt**; Gửi phê duyệt khởi tạo hồ sơ SX-MS (Lãnh đạo Khối Duyệt / Từ chối). **Chưa duyệt thì chưa tạo ĐXMS, chưa có mã**; được duyệt thì hệ thống gọi API-01 tạo ĐXMS trên ĐTMS và đề xuất nhận mã ĐXMS (vẫn một mã, một tên) (`js/sx-mua-sam.js`).
- Hai cột: **Trạng thái phê duyệt** = duyệt nội bộ (Nháp, Chờ phê duyệt, Bị từ chối, Đã phê duyệt); **Trạng thái gửi ĐTMS** = Chưa gửi / Đã gửi (dòng phụ "Trên ĐTMS: <trạng thái ĐXMS>") / Gửi lỗi (Gửi lại, không phải duyệt lại). Sửa: Nháp, Bị từ chối; Xoá: Nháp chưa gửi phê duyệt; đã duyệt thì không sửa / xoá ở Sản xuất.
- Đề xuất chưa có mã dùng khoá nội bộ (DX0001…) cho đường dẫn và hồ sơ phê duyệt, không hiện trên màn. `js/sx-flow.js`: màn Xử lý công việc mở đối tượng theo khoá của hồ sơ (`c.obj`); Việc của tôi hiện tên đề xuất thay khoá (nhãn `SxMs.label`). Đề xuất mẫu gửi lỗi đã có người duyệt (`js/sx-data.js`).
- Test: t71-sx-s4 Cảnh C (chưa duyệt chưa tạo, từ chối → sửa gửi lại, duyệt → tạo ĐXMS, gửi lại, xoá nháp), t71-sx-s10 Lập đề xuất từ nhu cầu (Đang đề xuất → duyệt → Đã đề xuất) viết lại.

## 2026-11-27 · Đề xuất mua sắm: Lưu gọi API tạo ĐXMS trên ĐTMS (một mã, một tên); tách Trạng thái gửi ĐTMS / Trạng thái phê duyệt
- **Bỏ bước duyệt nội bộ Sản xuất** (luồng SX-MS không còn được khởi tạo) và mã ĐXSX riêng: màn **Lập đề xuất mua sắm** (`js/sx-mua-sam.js`) theo khuôn màn Lập ĐXMS của ĐTMS (Mã ĐXMS hệ thống tự sinh, Tên đề xuất mua sắm, Đơn vị đề xuất, Mức ưu tiên, Đợt, Thời gian thực hiện, Giá trị dự kiến, Người tạo) + Dự án sản xuất và bảng vật tư; nút **Lưu** = gọi API-01 tạo ĐXMS trên ĐTMS (GIẢ LẬP `Flow.createDxms`), phê duyệt theo quy trình ĐTMS.
- Danh sách và tab Mua sắm & hợp đồng của dự án: một mã (mã ĐXMS) dưới tên; hai cột **Trạng thái gửi ĐTMS** (Đã gửi / Gửi lỗi + nút **Gửi lại**) và **Trạng thái phê duyệt** (trạng thái ĐXMS trên ĐTMS: Chưa khởi tạo, Đang phê duyệt, Đã phê duyệt…); lọc theo cả hai. **Sửa / Xoá** theo quy tắc ĐTMS: gửi lỗi hoặc ĐXMS còn Chưa khởi tạo — Sửa gọi API cập nhật ĐXMS, Xoá xoá mềm ĐXMS (mã không dùng lại).
- Dữ liệu (`js/sx-data.js`): 2 đề xuất chuyển đổi mang mã ĐXMS-2026-0058 / 0066; thêm 1 đề xuất mẫu gửi lỗi (chưa có mã ĐXMS) để minh hoạ Gửi lại. Khoá lưu đổi `sx-proto-ms` → `sx-proto-ms2`. Nhu cầu vật tư (`js/sx-nhu-cau.js`) hiện mã ĐXMS.
- **File phân hệ khác** `js/luong.js` (luong-dxms) — sửa 1 dòng: Chi tiết ĐXMS nguồn Sản xuất bỏ "· đề xuất <mã ĐXSX>" (không còn mã riêng; yêu cầu một mã một tên).
- Test: t71-sx-s4 (3 ca), t71-sx-s10 ca Lập đề xuất từ nhu cầu và Gói thầu viết lại theo luồng mới. So với trước khi sửa (t71-*, t74-*, sx-*, ui-rules, luong*): không ca đỏ thêm, 53 → 49 ca đỏ cũ.

## 2026-11-27 · Thêm mới / Sửa / Xoá đồng bộ; Tiến độ và chất lượng 2 bảng; Hồ sơ dự án điều hướng tab Tài liệu
- **Điều kiện sản xuất** (`js/sx-chuyen-giao.js`): nút **Thêm mới** (thay "Thêm điều kiện"), có ở mọi giai đoạn trước khi dự án hoàn thành; dòng thêm có Sửa / Xoá.
- **Tiến độ và chất lượng** (`js/sx-btp.js`, tên tab bỏ "(Từ VMMS)"): bỏ Thêm kết quả IPQC; tách **bảng Tiến độ** và **bảng Chất lượng** (số đạt, số lỗi, tỷ lệ đạt, IPQC — bấm xem chi tiết).
- **Đề xuất mua sắm** (`js/sx-mua-sam.js`): menu hiện danh sách đề xuất của Sản xuất (thay danh sách ĐXMS chỉ xem T73) — **Thêm mới** (cùng màn Lập đề xuất của tab dự án), cột Thao tác **Sửa / Xoá** (đề xuất chưa gửi), cột ĐXMS mở ĐXMS đồng bộ; chi tiết có Chỉnh sửa.
- **Hồ sơ dự án** (`js/sx-ho-so.js`): danh sách dự án (số tài liệu, chưa có tệp, cập nhật gần nhất) — bấm mở **tab Tài liệu** của dự án; bỏ Tải file lên / Chọn mẫu ở màn này.
- Rà soát "có Thêm thì có Sửa, Xoá": **Phương án SXKD** thêm Xoá phương án (Đang chuẩn bị, chưa lập dự án) và Xoá dòng đầu vào / cấu hình / hạng mục / chi phí (`js/sx-pasxkd.js`); **Đề nghị nghiệm thu** Sửa / Xoá khi chưa đánh giá OQC (xoá thì huỷ hồ sơ — `SxFlow.cancelCase`); **OQC** thêm Sửa nội dung (`js/sx-nghiem-thu.js`, `js/sx-flow.js`); **Tài liệu** Sửa / Xoá danh mục riêng (xoá khi trống) và tài liệu người dùng thêm (`js/sx-du-an.js`). Các mục khác đã đủ (nhiệm vụ, công việc con, dự án, kế hoạch, nhân sự, nhu cầu vật tư, bất thường, nghiệm thu nhập tay, bài học).
- Test: t71-sx-s11 "Hồ sơ dự án" viết lại theo thiết kế mới; sx-cong-viec-con thêm 1 ca (12 ca xanh). So với trước khi sửa, toàn bộ t71-* / t74-* không có ca đỏ thêm.

## 2026-11-27 · Sửa lỗi dòng công việc con mở nhầm việc khác (trùng mã dữ liệu cũ)
- Nguyên nhân: dữ liệu mẫu đổi ngày 26/11 (việc theo bước kế hoạch thành CV-SX-2026-006…009); việc con người dùng tạo trước đó trong trình duyệt được cấp CV-SX-2026-006 → trùng mã việc mẫu "Bảo đảm máy móc…" (3 công việc con), bấm dòng 2.1 mở nhầm việc mẫu.
- Kho công việc có phiên bản dữ liệu (`VER = 3`, `js/sx-cong-viec.js`): dữ liệu cũ khác phiên bản được làm mới một lần; bản ghi người dùng trùng mã dữ liệu mẫu bị bỏ qua; mã mới cấp tiếp sau mã lớn nhất (CV-SX-2026-010…). e2e thêm ca trùng mã (11 ca xanh).

## 2026-11-27 · Việc của tôi: Hạng mục kế hoạch đầy đủ; công việc con 1 cấp cả với dữ liệu cũ
- Cột Hạng mục kế hoạch: công việc con kế thừa dự án / hạng mục của việc cha (form Thêm công việc con khoá sẵn); việc quy trình theo luồng / bước (Phê duyệt kế hoạch → bước 1–3, mua sắm → Đề xuất mua sắm, chuyển giao → bước 5, bất thường / thay đổi kỹ thuật → bước 9, nghiệm thu → bước 12–14); tên hạng mục tra trên toàn bộ cây kế hoạch; dữ liệu mẫu CV-SX-2026-004 / 005 / 008 / 009 gắn hạng mục (`js/sx-cong-viec.js`, `js/sx-flow.js`, `js/sx-data.js`).
- Dữ liệu cũ nhiều cấp (công việc con có việc con, tạo trước quy tắc 1 cấp) gom về việc gốc — hiện ở dòng n.j dưới việc gốc, không bị ẩn; chi tiết công việc con không có tab Công việc con.
- Dòng công việc con: cột Công việc cha là chữ thường (việc cha ở ngay dòng trên) — tránh bấm nhầm sang việc cha. e2e thêm 1 ca (10 ca xanh).

## 2026-11-27 · Việc của tôi: quyền sửa / xoá, công việc con 1 cấp, STT n.j, Ngày hoàn thành; Nhiệm vụ đơn vị bỏ Giai đoạn
- Việc của tôi (`js/sx-cong-viec.js`): không sửa / xoá công việc được giao; chỉ **Sửa / Xoá công việc con do mình chia, chưa cập nhật tiến độ** (màn sửa báo lý do nếu không được sửa). Nhiệm vụ đơn vị giữ quy tắc cũ.
- **Công việc con chỉ 1 cấp**: công việc con không có Thêm công việc con, chi tiết không có tab Công việc con.
- Danh sách: công việc con nằm ngay dưới việc cha, **STT 2.1, 2.2…** (lọc / tìm kiếm giữ việc cha khi việc cha hoặc công việc con khớp; phân trang theo việc cha; Xuất Excel kèm công việc con, STT n.j); thêm cột **Ngày hoàn thành**.
- Nhiệm vụ đơn vị: bỏ cột Giai đoạn; cột Thao tác thêm icon **Cập nhật tiến độ** (nhiệm vụ chưa gắn dự án, chưa xong). e2e thêm 1 ca (9 ca xanh).

## 2026-11-27 · Nhiệm vụ đơn vị: bỏ Công việc cha ở Xem chi tiết
- Chi tiết nhiệm vụ đơn vị không còn trường Công việc cha (công việc từ kế hoạch vẫn có, tên kèm mã) (`js/sx-cong-viec.js`).
- Rà soát Cập nhật tiến độ của nhiệm vụ đơn vị: chỉ có ở nhiệm vụ **chưa gắn dự án, chưa hoàn thành** (NV-SX-2026-005, 006), cho người đầu mối / người giao / quản trị; nhiệm vụ đã gắn dự án lấy % theo tiến độ dự án nên không có nút. Thêm ca e2e.

## 2026-11-26 · Mục 5, 6, 1: Thêm mới trong / ngoài dự án; tooltip điều hướng
- Mục 5–6 (BA chốt 26/11): Hồ sơ chuyển giao **bỏ Thêm mới** (`js/sx-chuyen-giao.js`); form Thêm mới / Sửa **nhiệm vụ đơn vị bỏ Công việc cha** (công việc con vẫn khoá việc cha khi mở từ Thêm công việc con) (`js/sx-cong-viec.js`); menu **Nghiệm thu sản phẩm** có **Đề nghị nghiệm thu** — chọn dự án rồi mở cùng hộp thoại với tab Nghiệm thu sản phẩm của dự án (`js/sx-nghiem-thu.js`). Đề xuất mua sắm ngoài menu vẫn lập từ Nhu cầu vật tư (cùng màn với tab dự án); Quản lý quy trình để như hiện tại.
- Mục 1: tooltip ở mọi chỗ điều hướng (`js/sx-chung.js` `tipOf`): link / nút icon có `data-go` chưa có title được gắn tooltip theo màn đích (Xem chi tiết dự án, nhiệm vụ, công việc, phiếu bất thường, yêu cầu thay đổi, đề nghị nghiệm thu, đề xuất mua sắm, Mở màn hình xử lý…); ô tên kèm mã dùng cùng bộ tooltip. Kiểm tra mọi màn / tab: không còn link điều hướng thiếu tooltip.
- `e2e/sx-cong-viec-con.spec.mjs`: thêm ca mục 5–6 và 1 (7 ca xanh).

## 2026-11-26 · Mục 4: Chi tiết dự án — mỗi tab một bảng, không rối mắt
- **Tiến độ và chất lượng (Từ VMMS)** (đổi tên Bán thành phẩm & tiến độ, `js/sx-btp.js`): một bảng theo hạng mục — tiến độ + Số lỗi, Tỷ lệ đạt (trạm đo VMMS / nhật ký), IPQC (bấm xem chi tiết; QA Thêm kết quả IPQC). Bỏ Nhật ký sản lượng, Trạm đo, Định mức vật tư; bỏ nút Cập nhật (số liệu đồng bộ — mục 5).
- **Bất thường & thay đổi**: bỏ Nhật ký quản lý dự án (`js/sx-thay-doi.js`).
- **Nghiệm thu sản phẩm** (đổi tên Chất lượng & nghiệm thu, `js/sx-nghiem-thu.js`): một bảng gồm Thử nghiệm thực tế, OQC (xem / thêm nội dung / xác nhận trong hộp thoại, thao tác ở dòng), từng đề nghị nghiệm thu theo lô (biên bản, chứng chỉ, phiếu nhập kho), nội dung nghiệm thu nhập tay. IPQC chuyển sang Tiến độ và chất lượng, IQC sang Dữ liệu VMMS.
- **Dữ liệu VMMS** (`js/sx-vmms.js`): thêm Định mức vật tư, Đơn vị sản xuất, Trạm đo, IQC.
- **Tài liệu** (`js/sx-du-an.js`): bỏ Chọn mẫu tài liệu và nút Tải file lên chung; thêm **Thêm danh mục tài liệu** (danh mục riêng của dự án); một bảng theo danh mục — dòng danh mục có **(+)** thêm tên tài liệu, mỗi dòng tài liệu có **Tải file lên** (gắn tệp / lên phiên bản). Sửa test t74 #97 theo bố cục mới.

## 2026-11-26 · Mục 3: không hiện cột mã riêng — mã kèm tên, rà soát mọi màn của phân hệ
- Hàm dùng chung `SxChung.nameCode` / `projCell` (`js/sx-chung.js`): ô tên (link có tooltip "Xem chi tiết …" nếu mở được) + mã dòng nhỏ bên dưới; cột Dự án hiện tên dự án kèm mã.
- Bỏ cột Mã riêng, gộp vào tên ở mọi bảng: Việc của tôi, Nhiệm vụ đơn vị, công việc con, Dự án, Phương án SXKD, Hồ sơ chuyển giao / sản phẩm / danh mục hồ sơ, Nhu cầu vật tư, Đề xuất mua sắm, hợp đồng, phiếu nhập kho, Bất thường, Thay đổi kỹ thuật, Nghiệm thu (đề nghị, IPQC, đánh giá, nghiệm thu thủ công), Bán thành phẩm (trạm đo, định mức), Dữ liệu VMMS (thiết bị, lệnh sản xuất), Bài học, Báo cáo / Tổng quan (popup dự án, vật tư leadtime, sự kiện).
- Cột tham chiếu sang đối tượng khác bỏ chữ "Mã" (ĐXMS, ECO, ECN, Thay đổi kỹ thuật liên kết…). Chi tiết dự án: Mã / Tên nhiệm vụ → Nhiệm vụ đơn vị (tên kèm mã). Danh mục dùng chung (Danh mục) là màn chung của người tích hợp — chưa đổi.
- Kiểm tra: mở mọi màn / tab của phân hệ không lỗi, không còn tiêu đề cột "Mã …"; thêm ca e2e mục 3.

## 2026-11-26 · Việc của tôi = giao diện Việc cá nhân cũ; việc giao theo kế hoạch là công việc (không phải nhiệm vụ đơn vị); nhiệm vụ đơn vị theo tiến độ dự án
- **Việc của tôi** (`#/sx/viec-cua-toi`, `js/sx-cong-viec.js` list('CN')): giao diện danh sách Việc cá nhân cũ (ô chỉ số, tìm kiếm nâng cao, phân trang, Xuất Excel), tiêu đề Việc của tôi; tổng hợp **công việc từ kế hoạch** (tôi thực hiện / tôi giao) và **công việc từ quy trình** (user task — `SxFlow.flowItems`) — cột + lọc nâng cao **Phân loại**. Việc quy trình: không Thêm công việc con / Cập nhật tiến độ, mở màn Xử lý (menu sáng mục nghiệp vụ), dòng phụ link tới phiếu / yêu cầu / lô; dự án không còn là link.
- **Việc giao theo bước kế hoạch** (kick-off `fromPlan`, Giao việc theo hạng mục) tạo **công việc** (CN, nguồn Từ kế hoạch) ở Việc của tôi của người được giao, không tạo nhiệm vụ đơn vị. Dữ liệu mẫu: các việc theo bước 6, 7 và việc lẻ chuyển thành CV-SX-2026-006…009 (CV-SX-2026-006 có 3 công việc con) (`js/sx-data.js`).
- **Nhiệm vụ đơn vị** = nhiệm vụ sản xuất của đơn vị, theo dõi tiến độ dự án thuộc nhiệm vụ: % / Hoàn thành lấy theo tiến độ kế hoạch dự án ("Theo tiến độ dự án"), không cập nhật tay, không có công việc con (chi tiết 2 tab). Mẫu NV-SX-2026-001…003 cho DA-SX-2026-002 / 001 / 003.
- Công việc con chỉ ở công việc từ kế hoạch (chi tiết 3 tab, người cùng đơn vị, % việc cha tự tính). Đệm cây công việc trong một lượt render (Tổng quan ~25 s → 0,25 s). `e2e/sx-cong-viec-con.spec.mjs` 4 ca xanh.

## 2026-11-26 · Việc của tôi: về giao diện cũ, tổng hợp 2 nguồn (Kế hoạch / Quy trình); công việc con chỉ ở việc từ Kế hoạch
- Khôi phục nghiệp vụ, giao diện Việc của tôi trước 26/11 (`js/sx-flow.js`, `js/sx-cong-viec.js`, dữ liệu mẫu `js/sx-data.js` — NV-SX-2026-001 có lại 3 công việc con); bỏ các thay đổi thử nghiệm bên dưới (chia việc con từ việc Camunda, tự hoàn thành user task, khối việc quy trình ở Việc cá nhân, danh sách n.1 / n.2, ô chỉ số, lọc Loại / Phạm vi).
- Việc của tôi tổng hợp **công việc từ Kế hoạch** (nhiệm vụ đơn vị, việc cá nhân, công việc con giao cho tôi — có Thêm công việc con, Cập nhật tiến độ; bấm mở chi tiết 3 tab Thông tin chung · Công việc con · Lịch sử cập nhật) và **việc được giao từ quy trình** (không có 2 nút trên; mở màn Xử lý; tên công việc link tới màn nghiệp vụ, vd phiếu bất thường). Cột + lọc **Phân loại**; bỏ link dự án. Menu chỉ còn Việc của tôi (Việc cá nhân gộp vào).
- Màn Xử lý việc quy trình: menu bên trái sáng mục nghiệp vụ tương ứng (Bất thường sản xuất, Thay đổi kỹ thuật, Nghiệm thu…) (`js/sx.js`).
- Công việc con: người thực hiện cùng đơn vị với người thực hiện việc cha; PM dự án, lãnh đạo cấp cao xem được. Giữ bỏ nhãn trạng thái ở cây Kế hoạch. `e2e/sx-cong-viec-con.spec.mjs` viết lại (3 ca xanh).

## 2026-11-26 · Việc của tôi: không phân loại, công việc con là dòng n.1 / n.2, ô chỉ số, tìm kiếm nâng cao, phân trang
- Mọi việc được giao cho tôi (việc quy trình, việc giao trực tiếp) về một danh sách, **bỏ cột / lọc Loại và Phạm vi** (`js/sx-flow.js`).
- **Công việc con** hiện ngay dưới đầu việc được chia: việc cha STT 2 → **2.1, 2.2…** (người thực hiện, tiến độ, hạn); không lặp lại ở cấp việc cha. Lịch sử xử lý ghi mã việc (`tok`) để việc đã xử lý vẫn kèm công việc con.
- Dùng khuôn danh sách chung: **ô chỉ số** (Tổng số, Chưa xử lý, Đã xử lý, Quá hạn, Sắp đến hạn — bấm lọc nhanh), **tìm kiếm nâng cao** (tên / nội dung, dự án, trạng thái, giai đoạn, hạn xử lý từ – đến, chu kỳ), **phân trang** theo việc cha, Xuất Excel (STT n / n.j).
- PM dự án, lãnh đạo cấp cao theo dõi công việc con ở tiến trình hồ sơ và chi tiết công việc con. `e2e/sx-cong-viec-con.spec.mjs` cập nhật (5 ca xanh).

## 2026-11-26 · Gộp Việc cá nhân vào Việc của tôi (một màn, một danh sách)
- Menu Quản lý nhiệm vụ: **Việc của tôi** (số = việc quy trình chờ xử lý + việc cá nhân chưa xong của tôi) thay cho Việc cá nhân; `#/sx/cong-viec/ca-nhan` chuyển về `#/sx/viec-cua-toi` (`js/sx-data.js`, `js/sx.js`, `js/sx-cong-viec.js`).
- Màn Việc của tôi (`js/sx-flow.js`): một danh sách gồm việc theo quy trình (Camunda), công việc con, việc cá nhân — cột **Loại**; lọc **Phạm vi** (Việc của tôi / Việc tôi giao / Việc tôi theo dõi — PM dự án, lãnh đạo cấp cao theo dõi công việc con), **Loại**, Chu kỳ, từ khoá; **Xuất Excel**. Cột Thao tác đầu bảng: mở Xử lý / Xem, + Chia công việc con, Cập nhật tiến độ, Sửa, Xoá.
- Bỏ khối "Việc theo quy trình chờ xử lý" vừa thêm ở Việc cá nhân; màn Xử lý, chi tiết công việc quay về Việc của tôi.
- `e2e/sx-cong-viec-con.spec.mjs` cập nhật (5 ca xanh).

## 2026-11-26 · Việc cá nhân: khối Việc theo quy trình chờ xử lý (nơi chia công việc con)
- Menu không còn Việc của tôi (bỏ 18/11) → màn **Việc cá nhân** có khối *Việc theo quy trình chờ xử lý* ở đầu: việc Camunda của người dùng, cột Thao tác đầu bảng (mở màn Xử lý, **+** Chia công việc con), tiến độ công việc con dưới trạng thái (`js/sx-flow.js` flowCard, `js/sx-cong-viec.js`).
- Màn Xử lý: nút quay lại và xử lý xong về Việc cá nhân; sidebar sáng Việc cá nhân khi ở màn Xử lý / Việc của tôi (mở từ chuông) (`js/sx.js`).
- `e2e/sx-cong-viec-con.spec.mjs` thêm ca Việc cá nhân (5 ca xanh).

## 2026-11-26 · Công việc con: chốt Q-SX-01 — luôn tự hoàn thành việc cha, chia cho người cùng đơn vị, PM + lãnh đạo cấp cao theo dõi
- Công việc con cuối xong → hệ thống **luôn tự hoàn thành** việc cha và chuyển bước (`js/sx-flow.js`): bước nhiều kết quả áp kết quả người được giao chọn khi chia việc (ô *Kết quả khi hoàn thành hết công việc con*, chỉ nút đồng ý / đạt); trường bắt buộc còn trống điền tổng hợp công việc con (chữ) / ngày hoàn thành (ngày). Không chia việc ở bước ký số; ngoại lệ còn lại: bộ chặn nghiệp vụ của bước → Chờ hoàn tất.
- Hộp thoại Chia công việc con, form sửa công việc con: người thực hiện chỉ trong **đơn vị của người được giao việc** (`js/sx-cong-viec.js`). Thêm 2 kỹ sư Trung tâm Nghiên cứu thiết kế — Khối 1 (Ngô Đức Anh, Trịnh Thu Trang) làm người thực hiện mẫu (`js/sx-data.js`).
- Người theo dõi công việc con: người giao, PM dự án, **lãnh đạo cấp cao** (Ban Giám đốc Khối, Ban Tổng Giám đốc).
- `e2e/sx-cong-viec-con.spec.mjs` cập nhật (4 ca xanh).

## 2026-11-26 · Công việc con chia từ Việc của tôi; bỏ công việc con của nhiệm vụ đơn vị; bỏ nhãn trạng thái ở cây Kế hoạch
- Chi tiết dự án › tab Kế hoạch (`js/sx-du-an.js`): bỏ nhãn trạng thái cạnh tên từng bước (Chờ duyệt điều chỉnh); cột Trạng thái giữ nguyên.
- Nhiệm vụ đơn vị (`js/sx-cong-viec.js`): bỏ nút Thêm công việc con, tab Công việc con, trường Công việc cha, % tính từ việc con — % do người đầu mối cập nhật; dữ liệu mẫu bỏ liên kết cha–con của NV-SX-2026-001 (`js/sx-data.js`).
- **Chia công việc con** (`js/sx-flow.js`, `js/sx-cong-viec.js`): việc ở Việc của tôi (user task Camunda) có icon / nút Chia công việc con → nhiều việc cá nhân giao cho mình hoặc người khác, hạn ≤ hạn xử lý. % việc cha = trung bình công việc con, hiện ở Việc của tôi, thẻ Công việc con của màn Xử lý, bảng tiến trình hồ sơ; PM dự án, Lãnh đạo Khối xem được công việc con ở Việc cá nhân.
- Còn công việc con chưa xong thì không gửi được việc (trả lại / từ chối thì công việc con chưa xong chuyển Đã huỷ, có xác nhận). Công việc con cuối xong → tự hoàn thành việc cha khi bước không chọn kết quả, không ký số, đủ trường bắt buộc; còn lại chuyển **Chờ hoàn tất**. Mẫu: 3 công việc con của bước 5 phiếu BT-2026-002. Câu hỏi chờ chốt **Q-SX-01**.
- Test mới `e2e/sx-cong-viec-con.spec.mjs` (4 ca xanh). Các spec cũ t71-sx-s2 / s6 / s9, t74-comment-qlsx đã đỏ 14 ca trước thay đổi này (lệch giao diện nhánh hoaidt10) — chưa sửa.

## 2026-11-25 · Phiếu bất thường: trường Quy trình
- Form Thêm mới / Sửa phiếu bất thường (`js/eforms/sx-bt.js`, BM.QLBT.01): thêm trường **Quy trình** (bắt buộc, có tìm kiếm) đầu nhóm Thông tin bất thường.
- Danh sách lấy từ menu **Quản lý quy trình** (`QuyTrinh.WORKFLOWS`, quy trình có phiên bản đang hoạt động); lưu vào phiếu (`proc`), hiện ở Thông tin phiếu của màn chi tiết (`js/sx-bat-thuong.js`).
- Lưu ý: danh sách Quản lý quy trình hiện chỉ có quy trình ĐTMS (MS01…MS19); phiếu mẫu cũ chưa có quy trình, sửa lại phiếu thì phải chọn.

## 2026-11-25 · Menu Quản lý quy trình
- Thêm nhóm menu **Quản lý quy trình** (Quản lý quy trình, Ma trận hành động, Giám sát tiến trình) dùng nguyên màn của ĐTMS, route `#/sx/quy-trinh`, `#/sx/ma-tran/…`, `#/sx/giam-sat-tien-trinh` (giữ sidebar Sản xuất; link trong màn tự thêm tiền tố `sx/` — `js/app.js`, `js/ma-tran.js`).
- Đổi tài khoản trong phân hệ Sản xuất có thêm Người dùng quản trị quy trình (Cao Thị Hạnh).

## 2026-11-25 · Việc của tôi: một danh sách, trạng thái chi tiết, kết quả xử lý
- Việc của tôi (`js/sx-flow.js`): gộp 2 tab thành 1 danh sách, việc chưa xử lý lên trước; bỏ Mã dự án (hiện tên dự án, link + tooltip "Xem chi tiết dự án"), bỏ Ngày nhận việc, bỏ đếm bước n/N; cột Nội dung cần thực hiện (bấm mở màn Xử lý) + cột Thao tác (icon mở); Ngày xử lý kèm giờ.
- Thêm cột Kết quả xử lý (Đồng ý / Bị từ chối), bộ lọc Chu kỳ (hôm nay, tuần, tháng, quý, năm); trạng thái chi tiết theo việc của bước (Đang soạn hồ sơ, Chờ phê duyệt, Chờ tiếp nhận…).
- Màn Xử lý công việc của dự án: Thông tin chung rút gọn còn thông tin chính. Danh sách dự án sản xuất: link mã dự án có tooltip "Xem chi tiết dự án".

## 2026-11-25 · Dashboard: góp ý lần 2
- Số liệu tổng hợp lên đầu trang; bỏ bảng Dự án trọng yếu, quan trọng — gộp vào **Danh sách dự án trọng yếu, bị chậm** (thêm cột Giai đoạn hiện tại, Tiến độ; Mức độ chỉ gắn thẻ Trọng yếu).
- Cảnh báo 5 nhóm: Chuyển giao từ nghiên cứu, Cung ứng vật tư, Bất thường sản xuất, Thay đổi kỹ thuật, Nghiệm thu — quá hạn hoặc sắp đến hạn (ghi chú: sắp đến hạn = trong 1 tuần tới).
- Nhấn ô cảnh báo / biểu đồ: điều hướng sang màn danh sách tương ứng, lọc sẵn đúng bản ghi (dải Đang lọc từ Dashboard + Bỏ lọc, `js/thau.js` listPage dùng chung) thay cho ngăn chi tiết.
- Link dự án có tooltip "Xem chi tiết dự án".

## 2026-11-25 · Dashboard theo nhóm vai
- Dashboard (SX-01, `js/sx-bao-cao.js`) chia 4 nhóm vai: Tổng Giám đốc (toàn VHT; thêm vai mẫu `sxceo`), Phó TGĐ / Ban Giám đốc Khối / Giám đốc Trung tâm (đơn vị mình), PM (dự án mình), Chuyên viên quản lý tiến độ (cảnh báo lên đầu).
- Thêm khối **Việc chờ quyết định** dạng Step (kiểu Trello): Tổng Giám đốc → Phó TGĐ → Ban Giám đốc Khối → Ban Giám đốc Trung tâm; thẻ gồm tên dự án, việc, hạn xử lý. Việc mẫu GIẢ LẬP + hồ sơ luồng đang chờ thật.
- Thêm **Danh sách dự án bị chậm**: chậm ở đơn vị nào, bao lâu, tiến độ thực tế so với kế hoạch.
- Ô cảnh báo hiện nội dung chữ và tên dự án (không hiện mã); bảng dự án chỉ lấy dự án Trọng yếu, Quan trọng (thuộc tính `tier` của dự án). Số liệu tổng hợp đẩy xuống dưới, giữ nguyên bộ lọc.

## 2026-11-23 · Luồng Nhiệm vụ → Phương án sản xuất kinh doanh → Dự án
- Menu "Tiếp nhận nhiệm vụ, đầu vào" đổi thành **Phương án sản xuất kinh doanh** (`js/sx-pasxkd.js`, thay `sx-dau-vao.js`): danh sách (KPI theo trạng thái), chi tiết (Thông tin chung · Hoàn thiện đầu vào B1.1–B1.4 · Lịch sử), lập từ nhiệm vụ đơn vị, Trình (chỉ khi đủ 4 nội dung), Ban Giám đốc Khối Phê duyệt / Trả lại (lý do), nút Lập dự án sản xuất.
- Bỏ tab Đầu vào (B1) và cảnh báo ở Chi tiết dự án — giữ nguyên các tab cũ.
- Thêm mới dự án: căn cứ cố định PASXKD, chỉ chọn PASXKD **Đã phê duyệt** chưa lập dự án; điền sẵn mô hình tổ chức, giám đốc dự án, ngày bắt đầu; lưu xong gắn dự án vào nhiệm vụ. Văn bản căn cứ ở Chi tiết dự án mở PASXKD.
- Nhiệm vụ đơn vị: không bắt buộc Dự án (nhiệm vụ giao trước khi có dự án); chi tiết có nút Lập phương án SXKD và liên kết PASXKD; thêm 4 nhiệm vụ mẫu NV-SX-2026-005…008.

## 2026-11-19 · Đề xuất mua sắm: cột Dự án
- Danh sách Đề xuất mua sắm (phân hệ Sản xuất): cột Đề tài / dự án đổi thành Dự án, hiện mã — tên dự án sản xuất; bộ lọc nâng cao theo Dự án (`js/luong.js`, chỉ ở chế độ Sản xuất).

## 2026-11-19 · Thay đổi kỹ thuật: bỏ Thêm mới (đồng bộ từ KHCN); bất thường: khoảng cách khối
- Thay đổi kỹ thuật (`js/sx-thay-doi.js`): bỏ Thêm mới ở danh sách, bỏ Thêm mới ECR ở tab dự án và nút Mở yêu cầu thay đổi kỹ thuật ở phiếu bất thường Loại 2; dữ liệu đồng bộ từ phân hệ KHCN.
- Bất thường › Phân tích và xử lý: các khối cách nhau 20px như màn khác.

## 2026-11-19 · Bất thường: phiếu Lưu nháp (Xóa, Sửa), Chỉnh sửa tab Phân tích và xử lý
- Thêm trạng thái Lưu nháp: nút Lưu nháp ở form Thêm mới giờ lưu phiếu nháp; chi tiết phiếu nháp có Xóa, Sửa (Sửa mở lại form, Xác nhận thì gửi phiếu vào luồng). Dữ liệu mẫu BT-2026-005.
- Tab Phân tích và xử lý: nút Chỉnh sửa chỉ hiện khi phiếu Đang xử lý (không hiện khi Đã đóng hoặc trạng thái khác); 4 khối thẻ như các màn khác, bỏ chữ Khối 1–4.

## 2026-11-19 · Bất thường: form Thêm mới; Dự án: Kế hoạch 11–15, OQC, Nghiệm thu
- Thêm mới phiếu bất thường: bỏ bắt buộc BM.QLBT.01; Các tài liệu liên quan = tải nhiều tệp, có nút xoá tệp chọn nhầm (eform-run: filepicker `accumulate`); Thời gian xảy ra lỗi = một ô ngày giờ (datetime `withTime`).
- Dự án › Kế hoạch: nút Xem chi tiết thêm mục 11–13 → tab Chất lượng & nghiệm thu, 14 → Nghiệm thu sản phẩm, 15 → tab Tài liệu; route `#/sx/du-an/<mã>/<tab>`.
- Tab Chất lượng & nghiệm thu: thêm khối Đánh giá chất lượng xuất xưởng (OQC) — tự thêm nội dung đánh giá, đạt đủ thì xác nhận hoàn thành, có nội dung không đạt thì liên kết Tạo phiếu bất thường, bảng lưu dữ liệu OQC; đổi Nghiệm thu theo lô thành Nghiệm thu, thêm bảng Thông tin nghiệm thu nhập tay (thêm / sửa / xoá).

## 2026-11-19 · Bất thường: chi tiết phiếu theo BM.QLBT.02
- Tab Thông tin phiếu: thêm khối Thông tin xác nhận của hai bên tại hiện trường (đã có ảnh / video lỗi, hồ sơ đính kèm, đối sách tức thời).
- Tab Phân tích và xử lý: 4 khối — Xác minh & phân tích nguyên nhân (6M+1), Phương án xử lý (số PAXL, cấp duyệt, 2 bảng khắc phục / ngăn ngừa, lịch sử NOK), Triển khai & bàn giao tiền xử lý, Lịch sử nghiệm thu & bài học kinh nghiệm (tag).
- Tab Tiến trình: tách Hạn xử lý (SLA) / Hoàn thành thực tế (`js/sx-flow.js`), chọn phiên bản hồ sơ HSBT-…-01/-02; route `#/sx/bat-thuong/<mã>/<info|xl|tt>`. Dữ liệu mẫu BT-2026-001 có 2 vòng (vòng 1 NOK).

## 2026-11-19 · Dự án sản xuất: Thông tin chung theo BM.QLHDSX.01, tab Kế hoạch
- Tab Kế hoạch & mốc đổi tên Kế hoạch; cột Công việc thay bằng cột Thao tác với nút Xem chi tiết: mục 4 → Đề xuất mua sắm, mục 5 → Hồ sơ chuyển giao, mục 6, 7 → tab Điều kiện sản xuất, mục 9 → tab Bán thành phẩm & tiến độ, mục 10 → tab Chất lượng & nghiệm thu (`js/sx-du-an.js`).
- Thông tin chung thêm theo BM.QLHDSX.01: Số kế hoạch, Ngày phê duyệt, Cấp phê duyệt, Đơn vị lập, Đơn vị phối hợp, Mục tiêu (Objective), OKRs, Yêu cầu, Rủi ro đề xuất (GIẢ LẬP dữ liệu mẫu).

## 2026-11-19 · Nhu cầu vật tư có Danh mục; Đề xuất mua sắm đồng bộ ĐXMS
- Nhu cầu vật tư (`js/sx-nhu-cau.js`): 2 khối — Danh mục vật tư (tổng số theo MBOM × số lượng dự án) và Nhu cầu vật tư (số lượng cần trước ngày cần); cột Mã nhu cầu → Mã đề xuất, bỏ cột Đề xuất mua sắm; dữ liệu mẫu tách 2 đợt, tồn kho trừ dần theo ngày cần.
- Nhu cầu vật tư: Danh mục vật tư chuyển xuống dưới bảng Nhu cầu, phân trang 10 dòng; bảng Nhu cầu xếp Chưa đề xuất / Trễ hạn lên trước.
- Bỏ menu "Gói thầu, hợp đồng" (`js/sx-data.js`); route `#/sx/goi-thau-hd` giữ nguyên.
- Đề xuất mua sắm (`js/sx-mua-sam.js`, `js/luong.js`): danh sách và chi tiết dùng lại nguyên giao diện ĐXMS (7 tab, chỉ ĐXMS nguồn Sản xuất), bỏ Thêm, Sửa, Xóa, Xuất Excel, Điều chỉnh; thêm ĐXMS-2026-0058 / 0066 vào `js/data.js`.

## 2026-11-18 · Bỏ menu Việc của tôi, thêm biểu đồ Dashboard
- Bỏ mục menu "Việc của tôi" khỏi nhóm Quản lý nhiệm vụ (`js/sx-data.js`); route `#/sx/viec-cua-toi` và màn xử lý việc giữ nguyên, vẫn mở được từ Gợi ý cho bạn.
- Dashboard (`js/sx-bao-cao.js`): thêm khối Biểu đồ — tiến độ dự án (thực hiện so với kế hoạch), dự án theo trạng thái, phiếu bất thường theo trạng thái, thay đổi kỹ thuật theo trạng thái, KPI quy trình so với mục tiêu.
- Dashboard: khối Số dự án đổi thành 2 biểu đồ tròn (dự án theo trạng thái, dự án đang thực hiện theo tiến độ); bỏ khối Gợi ý cho bạn và biểu đồ cột trùng trạng thái.
- Việc cá nhân (`js/sx-cong-viec.js`): bỏ nút Nhập Excel và Thêm mới, giữ Xuất Excel; Nhiệm vụ đơn vị giữ nguyên.
- Danh sách dự án (`js/sx-du-an.js`): thêm hàng ô tổng hợp số lượng theo trạng thái và có mốc chậm, bấm để lọc nhanh như Nhiệm vụ đơn vị.

## 2026-11-18 · Quản lý bất thường, Dashboard lọc theo năm
- Dashboard: thêm bộ lọc Năm (dự án có thời gian thực hiện giao với năm chọn), áp cho mọi chỉ số, biểu đồ và Báo cáo dùng chung bộ lọc.
- Danh sách bất thường (`js/sx-bat-thuong.js`): thêm cột Ngày xử lý, Mã SP, Serial, Nhóm nguyên nhân, Mã TĐKT liên kết; tìm kiếm nâng cao thêm Mã SP, Serial, Nhóm nguyên nhân, Mã TĐKT liên kết.
- Thêm mới bất thường (`js/eforms/sx-bt.js`, form lap): bổ sung thông tin sản phẩm (tên, mã, khách hàng, đơn vị sản xuất, serial, cỡ mẫu → tự tính % lỗi), Thời gian xảy ra lỗi dạng Ngày + Giờ, Nơi phát hiện / Công đoạn / Ca sản xuất / Đơn vị tính từ danh mục, Số hiệu thao tác, Yêu cầu kỹ thuật vi phạm, Loại và Mức độ (Rất nghiêm trọng, Nghiêm trọng, Trung bình, Thấp), bảng Đối sách tức thời (thêm, xoá dòng; người thực hiện dạng dropdown tìm kiếm), Phân tích sơ bộ và xác nhận hiện trường (7 nhóm nguyên nhân, nhân sự kiểm tra, nhân sự tham gia), tài liệu tách Ảnh / video lỗi và Tài liệu liên quan.
- Danh mục mới (`js/sx-data.js`): Nơi phát hiện, Đơn vị tính số lượng, Công đoạn sản xuất, Ca sản xuất, Nhóm nguyên nhân bất thường; mức độ 4 đổi tên Thấp.
- File dùng chung: `js/eform-run.js` thêm `properties.rowNo` cho bảng lặp (hiện TT 1, 2, 3 trên mỗi dòng).
