/* Phân hệ Người dùng tập trung — route #/qlnd/…, vào từ thẻ "Người dùng tập trung" ở Danh sách Phân hệ (#/ph/he-iam).
   Khuôn giao diện theo app dev (repo-web-iam, vht-iam-dev 01/12/2026): cây đơn vị trái + danh sách phải, cột STT / Thao tác,
   mã là link đỏ gạch chân, trang form có Huỷ / Lưu góc phải, khối "Phân quyền theo …" = bảng Phân hệ (công tắc) × Vai trò (chọn nhiều) + Toàn quyền.
   Đề xuất 01/12/2026:
   - Gộp menu Người dùng SSO + Người dùng hệ thống thành Quản lý người dùng (2 loại tài khoản: SSO, Người dùng hệ thống).
   - Thêm Quản lý nhóm vai trò: gói vai trò của nhiều phân hệ, gán một lần cho nhiều người dùng (cả SSO và hệ thống).
   Hiện trạng dev: users chung bảng (userType SSO / INTERNAL / LDAP — INTERNAL + LDAP hiển thị là "Người dùng hệ thống"); vai trò thuộc 1 phân hệ;
   quyền của user lấy theo Chức danh của đơn vị (title-management) khi lưu; 2 cây đơn vị: type=VHT (SSO) và type=INTERNAL.
   Dữ liệu mẫu, tên người hư cấu; thay đổi giữ trong bộ nhớ trang. */
(function () {
  const D = window.D;
  const { esc, icon, infoBtn, toast, vModal, vSelect } = window.UI;
  const ini = (n) => n.split(' ').slice(-2).map((w) => w[0]).join('').toUpperCase();
  const norm = window.UI.norm || ((x) => String(x || '').toLowerCase());
  const NOW = '01/12/2026 09:30';

  /* ---------- Điểm chưa chốt ---------- */
  Object.assign(D.openPoints, {
    'P-IAM-01': { q: 'Giữ cơ chế quyền theo Chức danh song song với Nhóm vai trò, hay chuyển hẳn sang Nhóm vai trò?', src: 'IAM dev title-management; trao đổi 01/12/2026',
      def: 'GIẢ LẬP — giữ song song: quyền hiệu lực = Nhóm vai trò ∪ Chức danh ∪ Vai trò gán lẻ', scr: 'SCR-ND-03' },
    'P-IAM-02': { q: 'Thêm thành viên nhóm vai trò theo đơn vị / chức danh: thêm một lần hay tự động thêm người nhận chức danh sau này?', src: 'trao đổi 01/12/2026',
      def: 'GIẢ LẬP — thêm một lần, người dùng rà lại trước khi lưu', scr: 'SCR-ND-07' },
    'P-IAM-03': { q: 'Nhóm vai trò bật "Toàn quyền": mỗi phân hệ cần một vai trò quản trị mặc định để nhóm tự nhận khi có phân hệ mới?', src: 'trao đổi 01/12/2026',
      def: 'GIẢ LẬP — vai trò đầu danh sách của phân hệ là vai trò quản trị mặc định', scr: 'SCR-ND-07' },
    'P-IAM-04': { q: 'Cho người dùng hệ thống là nhân sự VHT chọn đơn vị trên cây VHT (đồng bộ SSO) để khai báo chức danh / quyền một lần cho cả hai loại tài khoản?', src: 'IAM dev units/all-tree type=VHT, type=INTERNAL',
      def: 'Chưa áp dụng — giữ 2 cây như dev', scr: 'SCR-ND-08' },
  });

  /* ---------- Dữ liệu mẫu ---------- */
  const MODULES = [
    { id: 'LOG', name: 'Quản lý log hệ thống' },
    { id: 'IAM', name: 'Phân quyền & Xác thực' },
    { id: 'CAT', name: 'Danh mục dùng chung' },
    { id: 'BPM', name: 'Quản trị quy trình' },
    { id: 'HR', name: 'Quản lý nhân công' },
    { id: 'DTMS', name: 'Đầu tư mua sắm' },
    { id: 'QLSX', name: 'Quản lý sản xuất' },
    { id: 'KHCN', name: 'Quản lý khoa học công nghệ' },
  ];
  /* Chức năng của từng phân hệ (khối Phân quyền người dùng trong form vai trò). */
  /* Bộ thao tác chuẩn (chốt 02/12/2026) — thứ tự cột ở form vai trò và thứ tự chip "Thao tác được phép" ở form người dùng. */
  const ACTS = ['Xem danh sách', 'Xem chi tiết', 'Thêm mới', 'Chỉnh sửa', 'Xóa', 'Phê duyệt', 'Lập đề xuất', 'Kích hoạt', 'Hủy kích hoạt', 'Xuất file', 'Nhập file'];
  const XEM = ['Xem danh sách', 'Xem chi tiết']; const CRUD = [...XEM, 'Thêm mới', 'Chỉnh sửa', 'Xóa'];
  /* Chức năng của từng phân hệ và các thao tác áp dụng được (ô không áp dụng hiện "–"). */
  const FEATURES = {
    LOG: [['Nhật ký hệ thống', [...XEM, 'Xuất file']]],
    IAM: [['Quản lý người dùng SSO', [...XEM, 'Chỉnh sửa']], ['Quản lý người dùng hệ thống', CRUD], ['Quản lý vai trò', CRUD], ['Quản lý nhóm vai trò', CRUD], ['Quản lý đơn vị', CRUD]],
    CAT: [['Danh mục', [...CRUD, 'Kích hoạt', 'Hủy kích hoạt', 'Xuất file', 'Nhập file']], ['Biểu mẫu e-form', [...CRUD, 'Kích hoạt', 'Hủy kích hoạt']]],
    BPM: [['Quy trình', [...CRUD, 'Kích hoạt', 'Hủy kích hoạt']], ['Giám sát tiến trình', [...XEM, 'Xuất file']]],
    HR: [['Nhân sự', [...XEM, 'Chỉnh sửa', 'Xuất file', 'Nhập file']], ['Bảng lương', [...XEM, 'Phê duyệt', 'Xuất file', 'Nhập file']]],
    DTMS: [['Đề xuất mua sắm', [...CRUD, 'Lập đề xuất', 'Phê duyệt', 'Xuất file']], ['Gói thầu', [...CRUD, 'Phê duyệt', 'Xuất file']], ['Hợp đồng', [...CRUD, 'Phê duyệt', 'Xuất file']]],
    QLSX: [['Dự án sản xuất', [...CRUD, 'Xuất file']], ['Kế hoạch sản xuất', [...CRUD, 'Lập đề xuất', 'Phê duyệt', 'Xuất file', 'Nhập file']], ['Báo cáo sản xuất', [...XEM, 'Xuất file']]],
    KHCN: [['Nhiệm vụ', [...CRUD, 'Phê duyệt', 'Xuất file']], ['Hồ sơ', [...CRUD, 'Lập đề xuất', 'Phê duyệt', 'Xuất file']], ['Hội đồng', [...CRUD, 'Phê duyệt']], ['Văn bản pháp quy', [...CRUD, 'Kích hoạt', 'Hủy kích hoạt']], ['Sản phẩm nghiên cứu', [...CRUD, 'Xuất file']]],
  };
  const R = (id, code, name, mod, perms) => ({ id, code, name, mod, perms: perms || [], upd: 'system' });
  const ROLES = [
    R('r1', 'LOG_ADMIN', 'Quản trị log', 'LOG', ['Nhật ký hệ thống:Xem', 'Nhật ký hệ thống:Xuất']),
    R('r2', 'LOG_VIEW', 'Xem log', 'LOG', ['Nhật ký hệ thống:Xem']),
    R('r3', 'IAM_ADMIN', 'Quản trị người dùng tập trung', 'IAM'),
    R('r4', 'IAM_USER', 'Quản lý người dùng', 'IAM', ['Quản lý người dùng SSO:Xem', 'Quản lý người dùng hệ thống:Xem', 'Quản lý người dùng hệ thống:Thêm', 'Quản lý người dùng hệ thống:Sửa']),
    R('r5', 'CAT_ADMIN', 'Quản trị danh mục', 'CAT'),
    R('r6', 'CAT_VIEW', 'Xem danh mục', 'CAT', ['Danh mục:Xem']),
    R('r7', 'BPM_ADMIN', 'Quản trị quy trình', 'BPM'),
    R('r8', 'BPM_MON', 'Xem giám sát tiến trình', 'BPM', ['Giám sát tiến trình:Xem']),
    R('r9', 'HRT_FULL', 'Full quyền Chi phí nhân công', 'HR'),
    R('r10', 'HR_LUONG', 'Xem bảng lương', 'HR', ['Bảng lương:Xem']),
    R('r11', 'DTMS_FULL', 'Toàn quyền Đầu tư mua sắm', 'DTMS'),
    R('r12', 'DTMS_CV', 'Chuyên viên mua sắm', 'DTMS', ['Đề xuất mua sắm:Xem', 'Đề xuất mua sắm:Lập', 'Gói thầu:Xem', 'Gói thầu:Lập']),
    R('r13', 'DTMS_KSNB', 'Kiểm soát nội bộ (chỉ xem)', 'DTMS', ['Đề xuất mua sắm:Xem', 'Gói thầu:Xem', 'Hợp đồng:Xem']),
    R('r14', 'QLSX_ADMIN', 'Quản trị Quản lý sản xuất', 'QLSX'),
    R('r15', 'QLSX_QL', 'Quản lý sản xuất', 'QLSX', ['Dự án sản xuất:Xem', 'Dự án sản xuất:Thêm', 'Dự án sản xuất:Sửa', 'Kế hoạch sản xuất:Xem', 'Kế hoạch sản xuất:Duyệt']),
    R('r16', 'QLSX_KH', 'Kế hoạch sản xuất', 'QLSX', ['Kế hoạch sản xuất:Xem', 'Kế hoạch sản xuất:Lập']),
    R('r17', 'QLSX_BC', 'Xem báo cáo sản xuất', 'QLSX', ['Báo cáo sản xuất:Xem', 'Báo cáo sản xuất:Xuất']),
    R('r18', 'KHCN_ADMIN', 'Quản trị Quản lý khoa học công nghệ', 'KHCN'),
    R('r19', 'KHCN_CQ', 'Chuyên quản nhiệm vụ KHCN', 'KHCN', ['Nhiệm vụ:Xem', 'Nhiệm vụ:Sửa', 'Hồ sơ:Xem', 'Hồ sơ:Thêm', 'Hồ sơ:Sửa', 'Hồ sơ:Duyệt', 'Hội đồng:Xem']),
  ];
  const OLD = { Xem: XEM, Thêm: ['Thêm mới'], Sửa: ['Chỉnh sửa'], Xoá: ['Xóa'], Duyệt: ['Phê duyệt'], Lập: ['Lập đề xuất', 'Thêm mới'], Xuất: ['Xuất file'] };
  ROLES.forEach((r) => {
    const feats = FEATURES[r.mod];
    if (!r.perms.length) { r.perms = feats.flatMap(([f, acts]) => acts.map((x) => f + ':' + x)); return; }
    r.perms = [...new Set(r.perms.flatMap((p) => { const [f, x] = p.split(':'); const ok = (feats.find((y) => y[0] === f) || [0, []])[1]; const c = (OLD[x] || [x]).filter((y) => ok.includes(y)); return (x === 'Lập' ? c.slice(0, 1) : c).map((y) => f + ':' + y); }))];
  });
  let roleSeq = 100;
  const role = (id) => ROLES.find((r) => r.id === id);
  const modName = (id) => (MODULES.find((m) => m.id === id) || {}).name || id;
  const adminRole = (mid) => ROLES.find((r) => r.mod === mid);

  /* Cây đơn vị: nhánh đồng bộ SSO (VHT) và nhánh nội bộ (đơn vị của người dùng hệ thống). */
  const UNITS = [
    { id: 'VHT', name: 'Viettel High Tech', src: 'SSO', parent: null },
    { id: 'BGD', name: 'Ban Giám đốc', parent: 'VHT' },
    { id: 'M1', name: 'Nhà máy M1', parent: 'VHT' }, { id: 'M1-GD', name: 'Ban Giám đốc nhà máy M1', parent: 'M1' }, { id: 'M1-LR', name: 'Phân xưởng lắp ráp', parent: 'M1' },
    { id: 'M2', name: 'Nhà máy M2', parent: 'VHT' }, { id: 'M2-GD', name: 'Ban Giám đốc nhà máy M2', parent: 'M2' }, { id: 'M2-CK', name: 'Phân xưởng cơ khí', parent: 'M2' },
    { id: 'KHSX', name: 'Phòng Kế hoạch sản xuất', parent: 'VHT' },
    { id: 'DTMS', name: 'Phòng Đầu tư mua sắm', parent: 'VHT' },
    { id: 'KSNB', name: 'Ban Kiểm soát nội bộ', parent: 'VHT' },
    { id: 'CNTT', name: 'Ban Công nghệ thông tin', parent: 'VHT' },
    { id: 'NB', name: 'Đơn vị nội bộ', src: 'INTERNAL', parent: null },
    { id: 'NB-VH', name: 'Trung tâm vận hành hệ thống', parent: 'NB' },
    { id: 'NB-X2', name: 'Xưởng lắp ráp X2', parent: 'NB' }, { id: 'NB-X2-TK', name: 'Tổ thống kê', parent: 'NB-X2' },
    { id: 'NB-DT', name: 'Đối tác triển khai', parent: 'NB' },
  ];
  let unitSeq = 1;
  const unit = (id) => UNITS.find((u) => u.id === id);
  const kids = (id) => UNITS.filter((u) => u.parent === id);
  const desc = (id) => [id].concat(kids(id).flatMap((k) => desc(k.id)));
  const unitPath = (id) => { const p = []; let u = unit(id); while (u && u.parent) { p.unshift(u.name); u = unit(u.parent); } return p.join(' · '); };
  const rootOf = (id) => { let u = unit(id); while (u && u.parent) u = unit(u.parent); return u ? (u.id === 'VHT' ? 'VHT' : 'NB') : null; };

  const GROUPS = [
    { id: 'g1', code: 'NQ_QTHT', name: 'Quản trị hệ thống', desc: 'Toàn quyền quản trị mọi phân hệ', full: true, mods: {}, upd: 'system', time: '28/11/2026 15:10' },
    { id: 'g2', code: 'NQ_QLSX', name: 'QL sản xuất', desc: 'Cán bộ quản lý sản xuất các nhà máy', full: false,
      mods: { QLSX: ['r15', 'r16'], CAT: ['r6'], DTMS: ['r13'], BPM: ['r8'] }, upd: 'khangpt2', time: '30/11/2026 10:02' },
    { id: 'g3', code: 'NQ_CVMS', name: 'Chuyên viên mua sắm', desc: 'Thực hiện gói mua sắm, tra cứu danh mục', full: false, mods: { DTMS: ['r12'], CAT: ['r6'] }, upd: 'khangpt2', time: '20/11/2026 08:45' },
    { id: 'g4', code: 'NQ_KSNB', name: 'Kiểm soát nội bộ', desc: 'Xem dữ liệu các phân hệ phục vụ kiểm soát', full: false,
      mods: { DTMS: ['r13'], QLSX: ['r17'], LOG: ['r2'], HR: ['r10'] }, upd: 'system', time: '15/11/2026 14:20' },
  ];
  let grpSeq = GROUPS.length + 1;
  const grp = (id) => GROUPS.find((g) => g.id === id);
  const grpMods = (g) => (g.full ? MODULES.map((m) => m.id) : Object.keys(g.mods).filter((k) => (g.mods[k] || []).length));
  const grpRoles = (g, mid) => (g.full ? [adminRole(mid).id] : g.mods[mid] || []);

  const TITLES = [
    { id: 't1', code: 'GD_NM', name: 'Giám đốc nhà máy', unit: 'M1-GD', groups: ['g2'], full: false, mods: { QLSX: ['r17'] }, upd: 'khangpt2', time: '25/11/2026 09:00' },
    { id: 't2', code: 'GD_NM2', name: 'Giám đốc nhà máy', unit: 'M2-GD', groups: ['g2'], full: false, mods: { QLSX: ['r17'] }, upd: 'khangpt2', time: '25/11/2026 09:05' },
    { id: 't3', code: 'TP_KHSX', name: 'Trưởng phòng', unit: 'KHSX', groups: ['g2'], full: false, mods: {}, upd: 'system', time: '20/11/2026 10:00' },
    { id: 't4', code: 'KS_KH', name: 'Kỹ sư kế hoạch', unit: 'KHSX', groups: [], full: false, mods: { QLSX: ['r16'] }, upd: 'system', time: '20/11/2026 10:00' },
    { id: 't5', code: 'CV_MS', name: 'Chuyên viên mua sắm', unit: 'DTMS', groups: ['g3'], full: false, mods: {}, upd: 'system', time: '18/11/2026 16:30' },
    { id: 't6', code: 'TP_MS', name: 'Trưởng phòng', unit: 'DTMS', groups: ['g3'], full: false, mods: { CAT: ['r6'] }, upd: 'system', time: '18/11/2026 16:30' },
    { id: 't7', code: 'KSV', name: 'Kiểm soát viên', unit: 'KSNB', groups: ['g4'], full: false, mods: {}, upd: 'system', time: '15/11/2026 11:00' },
    { id: 't8', code: 'KS_HT', name: 'Kỹ sư hệ thống', unit: 'CNTT', groups: [], full: false, mods: { LOG: ['r2'] }, upd: 'system', time: '15/11/2026 11:00' },
    { id: 't9', code: 'QTHT', name: 'Quản trị hệ thống', unit: 'NB-VH', groups: ['g1'], full: false, mods: {}, upd: 'system', time: '10/11/2026 08:00' },
    { id: 't10', code: 'QD', name: 'Quản đốc', unit: 'NB-X2', groups: [], full: false, mods: { QLSX: ['r16'] }, upd: 'system', time: '10/11/2026 08:00' },
    { id: 't11', code: 'TKSX', name: 'Thống kê sản xuất', unit: 'NB-X2-TK', groups: [], full: false, mods: { QLSX: ['r17'] }, upd: 'system', time: '10/11/2026 08:00' },
    { id: 't12', code: 'QD_CK', name: 'Quản đốc', unit: 'M2-CK', groups: [], full: false, mods: { QLSX: ['r16'] }, upd: 'system', time: '10/11/2026 08:00' },
  ];
  const title = (id) => TITLES.find((t) => t.id === id);

  /* Phân quyền dữ liệu (03/12/2026): đối tượng quản lý theo phân hệ — [mã, tên, mô tả "thấy gì", nhãn đơn vị của đối tượng]. */
  const OBJS = {
    DTMS: [['dxms', 'Đề xuất mua sắm', 'Thấy đề xuất cùng yêu cầu báo giá, rà soát tồn kho của đề xuất', 'Đơn vị đề xuất'],
      ['goi', 'Gói thầu', 'Thấy gói thầu và hồ sơ lựa chọn nhà thầu của gói', 'Đơn vị thực hiện'],
      ['hd', 'Hợp đồng', 'Thấy hợp đồng, phụ lục và thanh toán của hợp đồng', 'Đơn vị quản lý']],
    QLSX: [['da', 'Dự án sản xuất', 'Thấy dự án và PASXKD, kế hoạch của dự án', 'Đơn vị chủ trì'],
      ['khsx', 'Kế hoạch sản xuất', 'Thấy kế hoạch và lệnh sản xuất', 'Đơn vị lập'],
      ['bcsx', 'Báo cáo sản xuất', 'Thấy báo cáo sản xuất của đơn vị', 'Đơn vị báo cáo']],
    HR: [['ns', 'Nhân sự', 'Thấy hồ sơ nhân sự', 'Đơn vị công tác'], ['bl', 'Bảng lương', 'Thấy bảng lương và chi phí nhân công', 'Đơn vị']],
    /* Theo mẫu QLKHCN (dtms-prototype-v2). "Loại hồ sơ" lọc theo loại hồ sơ thay cho đơn vị (phần tử thứ 5 = 'TYPE'). */
    KHCN: [['nv', 'Nhiệm vụ', 'Thấy nhiệm vụ và toàn bộ hồ sơ bên trong nhiệm vụ', 'Đơn vị chủ trì'],
      ['lhs', 'Loại hồ sơ', 'Chọn loại hồ sơ nào thì thấy toàn bộ dữ liệu của loại hồ sơ đó', 'Loại hồ sơ', 'TYPE'],
      ['hdg', 'Hội đồng', 'Thấy hội đồng xét hồ sơ thuộc đơn vị', 'Đơn vị'],
      ['vb', 'Văn bản pháp quy', 'Thấy văn bản do đơn vị xây dựng', 'Đơn vị xây dựng'],
      ['sp', 'Sản phẩm nghiên cứu, sở hữu trí tuệ, công bố', 'Thấy sản phẩm của nhiệm vụ thuộc đơn vị', 'Đơn vị chủ trì']],
  };
  const LOAI_HS = ['Đề xuất nhiệm vụ', 'Thuyết minh nhiệm vụ', 'Báo cáo tiến độ', 'Hồ sơ nghiệm thu', 'Hồ sơ thanh lý'].map((x) => ({ value: x, label: x }));
  const isType = (mid, oid) => obj(mid, oid)[4] === 'TYPE';
  const obj = (mid, oid) => (OBJS[mid] || []).find((o) => o[0] === oid) || [oid, oid, '', 'Đơn vị'];
  /* Bản ghi mẫu cho kiểu "Theo bản ghi cụ thể". */
  const RECS = {
    dxms: [['DX-2026-014', 'Mua máy đo phổ cho Phòng thí nghiệm'], ['DX-2026-021', 'Mua linh kiện RF lô 3'], ['DX-2026-033', 'Thuê dịch vụ hiệu chuẩn thiết bị']],
    goi: [['GT-2026-007', 'Gói thầu cung cấp linh kiện RF'], ['GT-2026-012', 'Gói thầu thiết bị đo lường']],
    hd: [['HD-2026-031', 'Hợp đồng cung cấp linh kiện RF'], ['HD-2026-044', 'Hợp đồng hiệu chuẩn thiết bị']],
    da: [['DA-SX-2026-01', 'Sản xuất loạt 0 thiết bị thu phát'], ['DA-SX-2026-04', 'Sản xuất anten mảng pha'], ['DA-SX-2026-09', 'Sản xuất khối nguồn']],
    khsx: [['KH-2026-Q4-M1', 'Kế hoạch sản xuất Q4 nhà máy M1'], ['KH-2026-Q4-M2', 'Kế hoạch sản xuất Q4 nhà máy M2']],
    bcsx: [['BC-2026-11-M1', 'Báo cáo sản xuất tháng 11 nhà máy M1'], ['BC-2026-11-M2', 'Báo cáo sản xuất tháng 11 nhà máy M2']],
    ns: [['NS-M1', 'Hồ sơ nhân sự nhà máy M1'], ['NS-M2', 'Hồ sơ nhân sự nhà máy M2']],
    bl: [['BL-2026-11', 'Bảng lương tháng 11/2026'], ['BL-2026-10', 'Bảng lương tháng 10/2026']],
    nv: [['NV-2026-003', 'Nghiên cứu anten mảng pha băng X'], ['NV-2026-011', 'Thiết kế khối thu phát số'], ['NV-2025-027', 'Vật liệu hấp thụ sóng radar']],
    lhs: [['HS-NT-2026-04', 'Hồ sơ nghiệm thu NV-2025-027'], ['HS-TM-2026-09', 'Thuyết minh NV-2026-011']],
    hdg: [['HĐ-2026-05', 'Hội đồng xét duyệt đề xuất đợt 1/2026'], ['HĐ-2026-08', 'Hội đồng nghiệm thu NV-2025-027']],
    vb: [['VB-QC-01', 'Quy chế quản lý nhiệm vụ KHCN'], ['VB-HD-03', 'Hướng dẫn lập thuyết minh']],
    sp: [['SP-2026-012', 'Bằng sáng chế anten mảng pha'], ['SP-2026-019', 'Bài báo hội nghị IEEE Radar']],
  };
  /* 3 lựa chọn Người dùng (03/12/2026: "thuộc phòng ban" đổi thành "được chọn" — chọn đích danh từng người). */
  const WHO = [
    { value: 'OWN', label: 'Dữ liệu do chính người dùng tạo', hint: 'Chỉ bản ghi do người dùng đang cấu hình tạo, trong các đơn vị đã chọn.' },
    { value: 'ALL', label: 'Dữ liệu của tất cả người dùng', hint: 'Mọi bản ghi trong các đơn vị đã chọn, kể cả của người vào đơn vị sau này.' },
    { value: 'PICK', label: 'Dữ liệu của người dùng được chọn', hint: 'Chỉ bản ghi do những người được chọn bên dưới tạo, trong các đơn vị đã chọn.' },
  ];
  const DS = (mod, objs, who, users) => ({ mod, kind: 'SCOPE', objs, who, users: users || [], rec: null });
  const U = (o) => Object.assign({ groups: [], direct: {}, scopes: [], st: 'ACTIVE', rank: '', degree: '', sci: '', field: '', dob: '', sex: '' }, o);
  const USERS = [
    U({ id: 1, code: '490112', name: 'Nguyễn Văn Hùng', user: 'hungnv12', type: 'SSO', email: 'hungnv12@vht.example', phone: '0912000678', unit: 'M1-GD', title: 't1', sex: 'Nam', field: 'Cơ khí chế tạo',
      direct: { KHCN: ['r19'] },
      scopes: [DS('KHCN', { nv: { units: ['M1'], sub: true }, lhs: { units: [], sub: false, types: ['Hồ sơ nghiệm thu', 'Hồ sơ thanh lý'] } }, 'ALL'),
        DS('QLSX', { da: { units: ['M1'], sub: true }, khsx: { units: ['M1'], sub: true } }, 'ALL'),
        DS('QLSX', { bcsx: { units: ['M2-CK'], sub: false } }, 'PICK', [14]),
        DS('HR', { bl: { units: ['M1'], sub: true } }, 'ALL'),
        { mod: 'DTMS', kind: 'REC', objs: {}, who: null, users: [], rec: { obj: 'hd', ids: ['HD-2026-031'] } }] }),
    U({ id: 2, code: '490387', name: 'Trần Thị Mai Anh', user: 'anhttm8', type: 'SSO', email: 'anhttm8@vht.example', phone: '0983000104', unit: 'KHSX', title: 't3', sex: 'Nữ', degree: 'Thạc sĩ', direct: { HR: ['r10'] }, sci: 'NCVC', field: 'Quản lý sản xuất' }),
    U({ id: 3, code: '491005', name: 'Lê Quang Huy', user: 'huylq3', type: 'SSO', email: 'huylq3@vht.example', phone: '0868000221', unit: 'KHSX', title: 't4', sex: 'Nam', field: 'Quản lý sản xuất' }),
    U({ id: 4, code: 'ADM001', name: 'Quản trị viên hệ thống', user: 'admin.vht', type: 'LOCAL', email: 'admin@vht.example', phone: '0900000001', unit: 'NB-VH', title: 't9', groups: ['g1'] }),
    U({ id: 5, code: 'SX0021', name: 'Phạm Minh Tuấn', user: 'tuanpm.sx', type: 'AD', email: 'tuanpm.sx@vht.example', phone: '0934000012', unit: 'NB-X2', title: 't10', groups: ['g2'], sex: 'Nam', field: 'Cơ khí chế tạo',
      scopes: [DS('QLSX', { khsx: { units: ['NB-X2'], sub: true } }, 'PICK', [6])] }),
    U({ id: 6, code: 'SX0034', name: 'Đỗ Thu Hà', user: 'hadt.sx', type: 'AD', email: 'hadt.sx@vht.example', phone: '0977000455', unit: 'NB-X2-TK', title: 't11', sex: 'Nữ' }),
    U({ id: 7, code: '492230', name: 'Vũ Đức Long', user: 'longvd2', type: 'SSO', email: 'longvd2@vht.example', phone: '0396000870', unit: 'DTMS', title: 't5', sex: 'Nam' }),
    U({ id: 8, code: 'LD0101', name: 'Hoàng Anh Đức', user: 'ducha', type: 'LOCAL', email: 'ducha@vht.example', phone: '0911000222', unit: 'NB-DT', title: null, groups: ['g4'], sex: 'Nam' }),
    U({ id: 9, code: '493118', name: 'Bùi Thanh Tâm', user: 'tambt5', type: 'SSO', email: 'tambt5@vht.example', phone: '0901000660', unit: 'CNTT', title: 't8', groups: ['g1'], field: 'Công nghệ thông tin', sci: 'NCV' }),
    U({ id: 10, code: 'SX0050', name: 'Ngô Văn Khải', user: 'khainv.sx', type: 'AD', email: 'khainv.sx@vht.example', phone: '0915000908', unit: 'NB-X2', title: 't10', st: 'INACTIVE', sex: 'Nam' }),
    U({ id: 11, code: '494402', name: 'Đặng Thị Lan Phương', user: 'phuongdtl7', type: 'SSO', email: 'phuongdtl7@vht.example', phone: '0838000117', unit: 'M2-GD', title: 't2', sex: 'Nữ', degree: 'Tiến sĩ', field: 'Điện tử', sci: 'NCVC' }),
    U({ id: 12, code: '495013', name: 'Phan Văn Nam', user: 'nampv4', type: 'SSO', email: 'nampv4@vht.example', phone: '0868000331', unit: 'DTMS', title: 't6', groups: ['g4'], sex: 'Nam' }),
    U({ id: 13, code: '495870', name: 'Trịnh Văn Sơn', user: 'sontv9', type: 'SSO', email: 'sontv9@vht.example', phone: '0977000880', unit: 'KSNB', title: 't7', sex: 'Nam' }),
    U({ id: 14, code: '496031', name: 'Mai Thị Thu Trang', user: 'trangmtt', type: 'SSO', email: 'trangmtt@vht.example', phone: '0989000431', unit: 'M2-CK', title: 't12', sex: 'Nữ' }),
  ];
  let userSeq = 100;
  const SCI = [{ value: 'NCV', label: 'Nghiên cứu viên' }, { value: 'NCVC', label: 'Nghiên cứu viên chính' }];
  const FIELDS = ['Cơ khí chế tạo', 'Điện tử', 'Công nghệ thông tin', 'Quản lý sản xuất'].map((x) => ({ value: x, label: x }));
  const byId = (id) => USERS.find((u) => String(u.id) === String(id));
  /* 3 loại tài khoản: SSO (đồng bộ), AD (xác thực qua Active Directory), Local (tài khoản nội bộ, mật khẩu do hệ thống quản lý). AD + Local là người dùng hệ thống. */
  const TYPE = { SSO: 'SSO', AD: 'AD', LOCAL: 'Local' };
  const TYPE_OPTS = Object.keys(TYPE).map((k) => ({ value: k, label: TYPE[k] }));
  const typeTag = (t) => `<span class="tag ${t === 'SSO' ? 'blue' : t === 'AD' ? 'amber' : ''}">${TYPE[t]}</span>`;
  const split = (list) => Object.keys(TYPE).map((k) => { const n = list.filter((u) => u.type === k).length; return n ? `${n} ${TYPE[k]}` : ''; }).filter(Boolean).join(' · ') || '0';
  const members = (gid) => USERS.filter((u) => u.groups.includes(gid));
  const rerender = () => window.App.render();
  const go = (h) => { location.hash = '#/' + h; };

  /* ---------- Trạng thái ---------- */
  const S = {
    u: { kw: '', kwIn: '', units: new Set(), open: new Set(['VHT', 'NB', 'M1', 'M2']), sel: new Set(), page: 1, size: 10, psOpen: false, adv: false, a: null, ai: null },
    r: { kw: '', kwIn: '', page: 1, size: 10, psOpen: false, adv: false, a: null, ai: null },
    g: { kw: '', kwIn: '', page: 1, size: 10, psOpen: false, adv: false, a: null, ai: null },
    t: { unit: 'KHSX', open: new Set(['VHT', 'NB', 'M1', 'M2', 'NB-X2']), kw: '', kwIn: '', page: 1, size: 10, psOpen: false, adv: false, a: null, ai: null },
    form: null,
  };
  const listPath = () => 'qlnd/nguoi-dung';

  /* ---------- CSS bổ sung (khuôn dev: cây đơn vị, ô chỉ đọc xám, khối phân quyền) ---------- */
  if (!document.getElementById('qlnd-css')) {
    const st = document.createElement('style');
    st.id = 'qlnd-css';
    st.textContent = `
.nd-split{display:grid;grid-template-columns:305px minmax(0,1fr);gap:20px;align-items:start}
.nd-tree{background:#fff;border-radius:16px;padding:16px 8px 16px 16px;display:flex;flex-direction:column;gap:8px;max-height:calc(100vh - 150px);min-width:0}
.nd-tree-h{display:flex;align-items:center;justify-content:space-between;padding-right:8px;min-height:28px}
.nd-tree-h h2{margin:0;font-size:16px;font-weight:600;line-height:24px}
.nd-tree-b{overflow:auto;padding-right:6px}
.nd-tn{display:flex;align-items:center;gap:6px;min-height:34px;border-radius:8px;padding-right:4px}
.nd-tn:hover{background:#F6F7F9}
.nd-tn.on{background:#FFF0F3}
.nd-tn.on .nd-tl{color:#EE0033;font-weight:600}
.nd-tg{width:20px;height:20px;border:0;background:none;padding:0;display:grid;place-items:center;cursor:pointer;color:#1A1C1E;flex:none}
.nd-tg svg{width:16px;height:16px;transition:transform .15s;transform:rotate(-90deg)}
.nd-tg.open svg{transform:none}
.nd-tg.leaf{visibility:hidden}
.nd-tl{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;font-size:14px;line-height:21px}
.nd-root .nd-tl{font-weight:600}
.nd-src{font-size:11px;color:#76777A;font-weight:400;margin-left:4px}
.nd-cb{width:16px;height:16px;accent-color:#EE0033;cursor:pointer;flex:none;margin:0}
.nd-kb{border:0;background:none;width:24px;height:24px;border-radius:6px;cursor:pointer;color:#5D5E61;font-size:18px;line-height:1;flex:none}
.nd-kb:hover{background:#EDEEF0}
.nd-plus{border:1px solid #EE0033;background:#FFF0F3;color:#EE0033;height:32px;padding:0 12px;border-radius:10px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;font:inherit;font-size:13px;font-weight:600;white-space:nowrap}
.nd-plus:hover{background:#EE0033;color:#fff}
.nd-plus svg{width:16px;height:16px}
.nd-menu{position:fixed;z-index:300;background:#fff;border-radius:12px;box-shadow:0 8px 24px rgba(16,24,40,.16);padding:6px;min-width:180px}
.nd-menu button{display:block;width:100%;text-align:left;border:0;background:none;padding:8px 12px;border-radius:8px;cursor:pointer;font:inherit}
.nd-menu button:hover{background:#F6F7F9}
.nd-menu button.del{color:#D92D20}
.nd-card{background:#fff;border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:16px;min-width:0}
.nd-card-h{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.nd-card-h h2{margin:0;font-size:16px;font-weight:600;line-height:24px;flex:1;min-width:160px}
.nd-card-h .vsearch{width:300px;max-width:100%}
.nd-segs{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.nd-seg{height:32px;padding:0 14px;border-radius:999px;border:1px solid #C6C6C9;background:#fff;cursor:pointer;font:inherit;font-size:13px;color:#454749}
.nd-seg.on{border-color:#EE0033;background:#FFF0F3;color:#EE0033;font-weight:500}
.nd-seg .n{color:#76777A;margin-left:4px;font-variant-numeric:tabular-nums}
.nd-seg.on .n{color:#EE0033}
.nd-adv{border:1px solid #E2E2E5;border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:16px}
.nd-adv-acts{display:flex;justify-content:flex-end;gap:12px}
.nd-bulk{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:8px 12px;border-radius:12px;background:#FFF0F3}
.nd-bulk b{color:#EE0033}
.nd-name{display:flex;align-items:center;gap:10px;min-width:200px}
.nd-av{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;flex:none;font-size:12px;font-weight:600;background:#FFE4EA;color:#EE0033}
.nd-av.lg{width:120px;height:120px;font-size:28px}
.nd-code{color:#EE0033;text-decoration:underline;cursor:pointer;background:none;border:0;padding:0;font:inherit}
.nd-acts{display:flex;align-items:center;justify-content:center;gap:4px}
.nd-ic{border:0;background:none;width:30px;height:30px;border-radius:8px;display:grid;place-items:center;cursor:pointer;color:#1A1C1E}
.nd-ic:hover{background:#F0F1F2}
.nd-ic svg{width:20px;height:20px}
.nd-ic.del{color:#EE0033}
.nd-ic:disabled{opacity:.3;cursor:not-allowed}
.nd-sep{width:1px;height:16px;background:#E2E2E5}
.nd-chips{display:flex;flex-wrap:wrap;gap:4px}
.nd-chip{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border-radius:6px;font-size:12px;font-weight:500;background:#FFF0F3;color:#C40026;white-space:nowrap}
.nd-chip.g{background:#F2F4F7;color:#344054}
.nd-muted{color:#76777A;font-size:12px}
.vtable tr.nd-sel td{background:#FFF7F9}
.nd-fh{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.nd-fh h1{margin:0;flex:1;font-size:24px;font-weight:600;line-height:32px;min-width:200px;display:flex;align-items:center;gap:8px}
.nd-back{width:36px;height:36px;border-radius:50%;border:1px solid #1A1C1E;background:#fff;display:grid;place-items:center;cursor:pointer;flex:none}
.nd-back svg{width:18px;height:18px}
.nd-form{background:#fff;border-radius:16px;padding:16px 16px 20px;display:flex;flex-direction:column;gap:16px}
.nd-form h2{margin:0;font-size:18px;font-weight:600;line-height:26px}
.nd-g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.nd-g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.nd-uhead{display:grid;grid-template-columns:120px minmax(0,1fr);gap:16px;align-items:start}
.nd-f{display:flex;flex-direction:column;gap:4px;min-width:0}
.nd-f label{font-size:13px;font-weight:500;line-height:20px;color:#1A1C1E}
.nd-f label .req{color:#EE0033;margin-left:2px}
.nd-in{height:36px;border:1px solid #C6C6C9;border-radius:12px;padding:0 10px;font:inherit;font-size:14px;color:#1A1C1E;background:#fff;min-width:0;width:100%;box-sizing:border-box}
.nd-in:focus{outline:none;border-color:#EE0033}
.nd-in[readonly],.nd-in:disabled{background:#E2E2E5;border-color:#E2E2E5;color:#454749}
.nd-perm{background:#FAFAFB;border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:12px}
.nd-perm-h{display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap}
.nd-perm-h .t{flex:1;min-width:200px}
.nd-perm-h b{display:block;font-size:15px;font-weight:600;line-height:22px}
.nd-perm-h span.s{font-size:13px;color:#76777A}
.nd-tog{display:flex;align-items:center;gap:8px;font-size:14px}
.nd-pt{border:1px solid #E2E2E5;border-radius:12px;overflow:hidden;background:#fff}
.nd-pt-r{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);border-bottom:1px solid #E2E2E5}
.nd-pt-r:last-child{border-bottom:0}
.nd-pt-r>div{padding:12px 16px;display:flex;align-items:center;gap:12px;min-width:0}
.nd-pt-r>div:first-child{border-right:1px solid #E2E2E5}
.nd-pt-r.h{background:#F0F1F2;font-weight:600}
.nd-pt-r.h>div{padding:10px 16px}
.nd-pt-r .vsel{flex:1;min-width:0}
.nd-fx{display:grid;grid-template-columns:minmax(160px,240px) minmax(0,1fr);border-bottom:1px solid #E2E2E5}
.nd-fx:last-child{border-bottom:0}
.nd-fx>div{padding:10px 16px;display:flex;flex-wrap:wrap;gap:16px;align-items:center}
.nd-fx>div:first-child{border-right:1px solid #E2E2E5;font-weight:500}
.nd-fx label{display:inline-flex;gap:6px;align-items:center;cursor:pointer}
.nd-note{display:flex;gap:8px;align-items:flex-start;border-radius:12px;padding:10px 14px;font-size:13px;background:#EEF3FF;color:#1D4ED8}
.nd-note svg{width:18px;height:18px;flex:none}
.nd-note.warn{background:#FFF4E0;color:#B54708}
.nd-src-t{font-size:11px;border-radius:6px;padding:1px 6px;white-space:nowrap;background:#FFF0F3;color:#C40026}
.nd-src-t.c{background:#E6F7EC;color:#067647}
.nd-src-t.d{background:#F2F4F7;color:#475467}
.nd-pick{max-height:300px;overflow:auto;border:1px solid #E2E2E5;border-radius:12px}
.nd-pick label{display:flex;gap:10px;align-items:center;padding:10px 12px;border-bottom:1px solid #E2E2E5;cursor:pointer}
.nd-pick label:last-child{border-bottom:0}
.nd-pick .f{flex:1;min-width:0}
.nd-chip.b{background:#EEF3FF;color:#1D4ED8}
.nd-ds-c>div+div{margin-top:6px}
.nd-kind{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.nd-kind label{display:flex;gap:10px;align-items:flex-start;border:1px solid #C6C6C9;border-radius:12px;padding:12px 14px;cursor:pointer}
.nd-kind label.on{border-color:#EE0033;background:#FFF0F3}
.nd-kind input{accent-color:#EE0033;margin:3px 0 0;width:16px;height:16px;flex:none}
.nd-kind b{display:block;font-size:14px}
.nd-kind small{display:block;font-size:13px;color:#76777A}
.nd-objs{display:flex;flex-direction:column;gap:10px}
.nd-ck{display:inline-flex;gap:8px;align-items:center;cursor:pointer;font-size:14px}
.nd-obj-u{margin:8px 0 4px 24px;padding:12px;border:1px solid #E2E2E5;border-radius:12px;display:flex;flex-direction:column;gap:8px;background:#FAFAFB}
.nd-dsu{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid #E2E2E5;border-radius:12px;background:#FAFAFB}
.nd-dsu .nd-pick{background:#fff}
.nd-pick-h{display:flex;justify-content:space-between;gap:8px;padding:10px 12px;background:#F0F1F2;border-bottom:1px solid #E2E2E5;font-size:13px;position:sticky;top:0}
.nd-pick-h b{color:#EE0033;font-weight:600}
.nd-dsm{display:flex;flex-direction:column;gap:20px}
.nd-dsm>.nd-f>label,.nd-dsm>.nd-dsu>.nd-f>label{font-size:15px;font-weight:600;line-height:22px}
.nd-dsm .nd-objs{gap:8px}
.nd-dsm .nd-ck{font-size:15px;font-weight:500}
.nd-dsm .nd-ck .nd-cb{width:18px;height:18px}
.nd-dsm .nd-obj-d{margin:2px 0 0 26px;font-size:13px}
.nd-dsm .nd-obj-u{margin-left:26px}
.nd-mx th.c{white-space:nowrap;min-width:96px;font-size:13px}
.nd-mx td.c{text-align:center}
.nd-fc{background:#fff;border:1px solid #E2E2E5;border-radius:8px;overflow:hidden}
.nd-fc-h{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px}
.nd-fc-h b{font-size:14px;font-weight:700;line-height:20px}
.nd-fc-h b small{font-size:13px;font-weight:400;color:#76777A;margin-left:8px}
.nd-fc-b{background:#F3F4F6;padding:6px 16px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));column-gap:24px}
@media (max-width:1100px){.nd-fc-b{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:760px){.nd-fc-b{grid-template-columns:repeat(2,minmax(0,1fr))}}
.nd-fc-b label{display:flex;align-items:center;gap:10px;min-height:36px;font-size:14px;line-height:20px;cursor:pointer}
.nd-fc-b label:has(:disabled){cursor:default}
.nd-new{font-size:11px;font-weight:600;border-radius:6px;padding:0 6px;background:#FFF0F3;color:#C40026;margin-left:6px;vertical-align:middle}
@media (max-width:1100px){.nd-split{grid-template-columns:minmax(0,1fr)}.nd-tree{max-height:320px}.nd-g4{grid-template-columns:repeat(2,minmax(0,1fr))}.nd-g3{grid-template-columns:minmax(0,1fr)}}
@media (max-width:700px){.nd-g4{grid-template-columns:minmax(0,1fr)}.nd-uhead{grid-template-columns:minmax(0,1fr)}.nd-pt-r,.nd-fx{grid-template-columns:minmax(0,1fr)}.nd-pt-r>div:first-child,.nd-fx>div:first-child{border-right:0}}`;
    document.head.appendChild(st);
  }

  /* ---------- Khung phân hệ (app.js đọc product / head / menu của route) ---------- */
  const PRODUCT = { code: 'QLND', name: 'Người dùng tập trung' };
  const HEAD = ['phan_he_iam', 'Người dùng tập trung'];
  const MENU = () => [
    { label: 'Quản lý người dùng', path: 'qlnd/nguoi-dung', icon: 'vai_tro_thuc_hien' },
    { label: 'Quản lý vai trò', path: 'qlnd/vai-tro', icon: 'chuc_danh_khoa_hoc' },
    { label: 'Quản lý nhóm vai trò', path: 'qlnd/nhom-quyen', icon: 'phan_he_iam' },
    { label: 'Quản lý đơn vị', path: 'qlnd/don-vi', icon: 'view_flow' },
  ];

  /* ---------- Thành phần dùng chung ---------- */
  const SVG = {
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>',
    del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  };
  const actIcons = (edit, del) => `<div class="nd-acts"><button type="button" class="nd-ic" ${edit} title="Chỉnh sửa" aria-label="Chỉnh sửa">${SVG.edit}</button>${del ? `<span class="nd-sep"></span><button type="button" class="nd-ic del" ${del} aria-label="Xoá">${SVG.del}</button>` : ''}</div>`;
  const empty = (n) => `<tr><td class="vtable-empty" colspan="${n}"><img src="assets/empty-table.svg" alt="">Chưa có dữ liệu</td></tr>`;
  const pg = (st, total) => { const pages = Math.max(1, Math.ceil(total / st.size)); if (st.page > pages) st.page = pages; return (st.page - 1) * st.size; };
  const pager = (id, st, total) => window.UI.pager({ id, total, page: st.page, size: st.size, open: st.psOpen, sizes: [10, 20, 50] });
  const search = (attr, st, ph) => `<label class="vsearch h36">${icon('search')}<input ${attr} maxlength="255" placeholder="${esc(ph)}" value="${esc(st.kwIn)}"></label>`;
  const fld = (label, inner, req) => `<div class="nd-f"><label>${label}${req ? '<span class="req">*</span>' : ''}</label>${inner}</div>`;
  const inp = (val, attrs, ro) => `<input class="nd-in" value="${esc(val || '')}" ${attrs || ''} ${ro ? 'readonly' : ''}>`;
  const formHead = (t, info, back, acts) => `<div class="nd-fh"><button type="button" class="nd-back" data-go="${back}" aria-label="Quay lại">${SVG.back}</button><h1>${esc(t)}${info ? infoBtn(info) : ''}</h1>${acts}</div>`;
  const saveBtns = (back, save) => `<button type="button" class="vbtn secondary sm" data-go="${back}">Huỷ</button><button type="button" class="vbtn primary sm" ${save}>Lưu</button>`;
  const confirmDel = (what, name, done) => {
    const m = vModal({ title: 'Xác nhận xoá', size: 'sm', body: `<p style="margin:0">Bạn chắc chắn muốn xoá ${what} <b style="color:#EE0033">${esc(name)}</b> không?</p>`,
      actions: '<button type="button" class="vbtn secondary" data-close>Huỷ</button><button type="button" class="vbtn primary" data-ok>Xoá</button>' });
    m.el.querySelector('[data-ok]').onclick = () => { m.close(); done(); toast('Xoá thành công'); rerender(); };
  };

  /* Cây đơn vị: mode 'check' (lọc người dùng) hoặc 'menu' (Quản lý đơn vị, có nút ⋮). */
  function tree(st, mode, root) {
    const node = (u, lv) => {
      const ks = kids(u.id); const open = st.open.has(u.id);
      const on = mode === 'menu' && st.unit === u.id;
      const row = `<div class="nd-tn ${on ? 'on' : ''} ${u.parent ? '' : 'nd-root'}" style="padding-left:${lv * 18}px">
        <button type="button" class="nd-tg ${ks.length ? '' : 'leaf'} ${open ? 'open' : ''}" data-nd-tg="${u.id}" aria-label="${open ? 'Thu gọn' : 'Mở rộng'}">${SVG.chev}</button>
        ${mode === 'check' ? `<input type="checkbox" class="nd-cb" data-nd-unit="${u.id}" ${st.units.has(u.id) ? 'checked' : ''} aria-label="Lọc ${esc(u.name)}">` : ''}
        <span class="nd-tl" ${mode === 'menu' ? `data-nd-tsel="${u.id}"` : `data-nd-tchk="${u.id}"`} title="${esc(u.name)}">${esc(u.name)}${u.src ? `<span class="nd-src">${u.src === 'SSO' ? '(đồng bộ SSO)' : '(nội bộ)'}</span>` : ''}</span>
        ${mode === 'menu' && rootOf(u.id) === 'NB' ? `<button type="button" class="nd-kb" data-nd-umenu="${u.id}" aria-label="Thao tác đơn vị">⋮</button>` : ''}</div>`;
      return row + (open ? ks.map((k) => node(k, lv + 1)).join('') : '');
    };
    return UNITS.filter((u) => !u.parent && (!root || u.id === root)).map((u) => node(u, 0)).join('');
  }

  /* ================= SCR-ND-01 Quản lý người dùng (gộp SSO + hệ thống, lọc theo cây đơn vị) ================= */
  /* ---------- Tìm kiếm nâng cao dùng chung (khuôn dev: 3 cột, Làm mới / Tìm kiếm). Khoá: u người dùng, t người dùng theo đơn vị, r vai trò, g nhóm vai trò ---------- */
  const T = (k, l) => ({ k, l, kind: 'txt' });
  const SL = (k, l, opts, multi) => ({ k, l, kind: multi ? 'multi' : 'sel', opts });
  const grpOpts = () => GROUPS.map((g) => ({ value: g.id, label: g.name }));
  const userAdv = (withUnit) => () => [T('code', 'Mã nhân viên'), T('user', 'Tên đăng nhập'), T('name', 'Họ và tên'), T('email', 'Email'), T('phone', 'Số điện thoại'),
    ...(withUnit ? [SL('units', 'Đơn vị', UNITS.map((u) => ({ value: u.id, label: u.parent ? unitPath(u.id) : u.name })), true)] : []),
    SL('field', 'Lĩnh vực', FIELDS), SL('sci', 'Chức danh khoa học', SCI), SL('type', 'Loại tài khoản', TYPE_OPTS),
    SL('groups', 'Nhóm vai trò', grpOpts().concat([{ value: '-', label: 'Chưa có nhóm vai trò' }]), true)];
  const ADV = {
    u: userAdv(true),
    t: userAdv(false),
    r: () => [T('code', 'Mã vai trò'), T('name', 'Tên vai trò'), SL('mod', 'Phân hệ', MODULES.map((m) => ({ value: m.id, label: m.name })), true),
      SL('groups', 'Thuộc nhóm vai trò', grpOpts().concat([{ value: '-', label: 'Chưa thuộc nhóm vai trò nào' }]), true)],
    g: () => [T('code', 'Mã nhóm vai trò'), T('name', 'Tên nhóm vai trò'), SL('mods', 'Phân hệ', MODULES.map((m) => ({ value: m.id, label: m.name })), true),
      SL('roles', 'Vai trò', ROLES.map((r) => ({ value: r.id, label: r.name + ' (' + modName(r.mod) + ')' })), true)],
  };
  const advBlank = (key) => Object.fromEntries(ADV[key]().map((f) => [f.k, f.kind === 'txt' ? '' : f.kind === 'multi' ? [] : null]));
  const advA = (key) => { const s = S[key]; if (!s.a) s.a = advBlank(key); if (!s.ai) s.ai = advBlank(key); return s.a; };
  const advN = (key) => { const a = advA(key); return Object.values(a).filter((v) => (Array.isArray(v) ? v.length : v)).length; };
  const advBtn = (key) => { const s = S[key]; const n = advN(key); return `<button type="button" class="vbtn secondary sm" data-nd-adv-tg="${key}">${s.adv ? 'Ẩn tìm kiếm nâng cao' : 'Tìm kiếm nâng cao'}${!s.adv && n ? ` (${n})` : ''}</button>`; };
  function advPanel(key) {
    advA(key); const a = S[key].ai;
    const cell = (f) => (f.kind === 'txt'
      ? fld(f.l, `<input class="nd-in" data-nd-adv-f="${key}:${f.k}" value="${esc(a[f.k])}" placeholder="Nhập ${esc(f.l.charAt(0).toLowerCase() + f.l.slice(1))}">`)
      : fld(f.l, vSelect({ id: `nd-adv-${key}-${f.k}`, options: f.opts, value: a[f.k], placeholder: 'Chọn ' + f.l.charAt(0).toLowerCase() + f.l.slice(1), multi: f.kind === 'multi', clear: f.kind !== 'multi', searchable: true,
        onChange: (v) => { a[f.k] = v; rerender(); } })));
    return `<div class="nd-adv"><div class="nd-g3">${ADV[key]().map(cell).join('')}</div>
      <div class="nd-adv-acts"><button type="button" class="vbtn secondary sm" data-nd-adv-reset="${key}">Làm mới</button><button type="button" class="vbtn primary sm" data-nd-adv-go="${key}">Tìm kiếm</button></div></div>`;
  }
  const has = (v, q) => !q || norm(v).includes(norm(q.trim()));
  const userMatch = (u, a) => has(u.code, a.code) && has(u.user, a.user) && has(u.name, a.name) && has(u.email, a.email) && has(u.phone, a.phone)
    && (!a.units || !a.units.length || a.units.some((x) => desc(x).includes(u.unit)))
    && (!a.field || u.field === a.field) && (!a.sci || u.sci === a.sci) && (!a.type || u.type === a.type)
    && (!a.groups.length || a.groups.some((g) => (g === '-' ? !u.groups.length : u.groups.includes(g))));
  /* Cột dùng chung: Danh sách người dùng và Danh sách người dùng theo đơn vị (màn đơn vị bỏ cột chọn, Thao tác và các nút). */
  const userCells = (u) => `<td><div class="nd-name"><span class="nd-av">${esc(ini(u.name))}</span><span>${esc(u.name)}</span></div></td>
      <td><button type="button" class="nd-code" data-go="qlnd/nguoi-dung/${u.id}">${esc(u.code)}</button></td>
      <td>${esc(u.user)}</td><td>${typeTag(u.type)}</td>
      <td>${esc(u.email)}</td><td>${esc(u.phone)}</td>
      <td><span class="one">${esc(unit(u.unit).name)}</span></td>
      <td>${u.title ? esc(title(u.title).name) : '<span class="dash">-</span>'}</td>
      <td>${u.sci ? esc(SCI.find((x) => x.value === u.sci).label) : '<span class="dash">-</span>'}</td><td>${u.field ? esc(u.field) : '<span class="dash">-</span>'}</td>
      <td><div class="nd-chips">${u.groups.map((g) => `<span class="nd-chip">${esc(grp(g).name)}</span>`).join('') || '<span class="dash">-</span>'}</div></td>
      <td>${u.st === 'ACTIVE' ? '<span class="tag green">Hoạt động</span>' : '<span class="tag red">Khoá tài khoản</span>'}</td>`;
  const USER_TH = `<th style="min-width:220px">Họ và tên</th><th style="min-width:120px">Mã nhân viên</th>
            <th style="min-width:130px">Tên đăng nhập</th><th style="min-width:170px">Loại tài khoản</th><th style="min-width:200px">Email</th><th style="min-width:120px">Số điện thoại</th>
            <th style="min-width:200px">Đơn vị</th><th style="min-width:160px">Chức danh</th><th style="min-width:180px">Chức danh khoa học</th><th style="min-width:170px">Lĩnh vực</th><th style="min-width:180px">Nhóm vai trò</th><th style="min-width:140px">Trạng thái</th>`;
  function userFiltered() {
    const s = S.u; const a = advA('u'); const kw = norm(s.kw.trim());
    const units = s.units.size ? new Set([...s.units].flatMap(desc)) : null;
    return USERS.filter((u) => (!units || units.has(u.unit)) && (!kw || norm([u.name, u.code, u.user, u.email].join(' ')).includes(kw)) && userMatch(u, a));
  }
  function userList() {
    // Theo: repo-web-iam /identification/users/sso/list + /identification/users/system/list — gộp một menu
    const s = S.u;
    const all = userFiltered(); const from = pg(s, all.length); const rows = all.slice(from, from + s.size);
    const selU = USERS.filter((u) => s.sel.has(u.id));
    const info = {
      scr: 'SCR-ND-01', name: 'Quản lý người dùng',
      notes: [
        'Gộp 2 menu <b>Người dùng SSO</b> và <b>Người dùng hệ thống</b> thành một (dev: cùng bảng <code>users</code>, cùng API <code>POST /users/search</code>, khác tham số <code>typeSearch</code>). Ba loại tài khoản: SSO (đồng bộ, chỉ sửa vài trường), AD và Local (người dùng hệ thống: tạo tay, sửa toàn bộ; Local có mật khẩu riêng, AD xác thực qua Active Directory).',
        'Gộp để <b>gán quyền một lần cho cả hai loại</b>: lọc → tích chọn → <b>Gán vai trò</b> (nút luôn trên thanh công cụ) mở màn chọn <b>Vai trò</b> và <b>Nhóm vai trò</b> cho các user đã chọn; <b>Gỡ vai trò</b> tương tự. Dev phải vào từng menu, mở từng người.',
        'Tìm kiếm nâng cao như dev (Mã nhân viên, Tên đăng nhập, Họ và tên, Email, Số điện thoại, Lĩnh vực, Chức danh khoa học), thêm <b>Đơn vị</b> (chọn nhiều, gồm đơn vị con), <b>Loại tài khoản</b> và <b>Nhóm vai trò</b> (có "Chưa có nhóm vai trò" để tìm người chưa được cấp).',
        'Cây đơn vị: nhánh Viettel High Tech (đồng bộ SSO) và Đơn vị nội bộ; chọn Loại tài khoản thì chỉ hiện nhánh tương ứng.',
        'Thêm mới chỉ tạo người dùng hệ thống (chọn AD hoặc Local); Xoá chỉ có ở AD / Local (như dev).',
      ],
      q: ['P-IAM-01', 'P-IAM-04'], src: 'repo-web-iam /identification/users/sso/list, /identification/users/system/list',
    };
    const at = advA('u').type; const root = at === 'SSO' ? 'VHT' : at ? 'NB' : null;
    const allOn = rows.length && rows.every((u) => s.sel.has(u.id));
    const body = rows.map((u, i) => `<tr class="${s.sel.has(u.id) ? 'nd-sel' : ''}">
      <td class="c"><input type="checkbox" class="nd-cb" data-nd-sel="${u.id}" ${s.sel.has(u.id) ? 'checked' : ''} aria-label="Chọn ${esc(u.name)}"></td>
      <td class="ord">${from + i + 1}</td>
      <td class="c">${actIcons(`data-go="qlnd/nguoi-dung/${u.id}"`, u.type !== 'SSO' ? `data-nd-udel="${u.id}" title="Xoá"` : '')}</td>
      ${userCells(u)}</tr>`).join('');
    return `<div class="pg">
      <div class="pg-head"><div class="l"><h1 class="pg-title">Quản lý người dùng${infoBtn(info)}</h1></div>
        <div class="r"><button type="button" class="vbtn primary" data-go="qlnd/nguoi-dung/them-moi">${icon('add')} Thêm mới</button></div></div>
      <div class="nd-split">
        <aside class="nd-tree"><div class="nd-tree-h"><h2>Cây đơn vị</h2></div><div class="nd-tree-b">${tree(s, 'check', root)}</div></aside>
        <section class="nd-card">
          <div class="nd-card-h"><h2>Danh sách người dùng</h2>
            ${s.adv ? '' : search('data-nd-ukw', s, 'Tìm kiếm theo Mã nhân viên, Họ và tên, Email')}
            ${advBtn('u')}
            <button type="button" class="vbtn primary sm" data-nd-assign="add" ${selU.length ? '' : 'disabled title="Chọn người dùng trong bảng để gán"'}>Gán vai trò${selU.length ? ` (${selU.length})` : ''}</button></div>
          ${s.adv ? advPanel('u') : ''}
          ${selU.length ? `<div class="nd-bulk"><span>Đã chọn <b>${selU.length}</b> người dùng <span class="nd-muted">(${split(selU)})</span></span>
            <button type="button" class="vbtn secondary sm" data-nd-assign="remove">Gỡ vai trò</button>
            <button type="button" class="vbtn secondary sm" data-nd-selclear>Bỏ chọn</button></div>` : ''}
          ${s.units.size ? `<div class="nd-segs"><span class="nd-muted">Đang lọc ${s.units.size} đơn vị · <button type="button" class="nd-code" data-nd-uclear>Bỏ lọc</button></span></div>` : ''}
          <div class="vtable-vp"><table class="vtable"><thead><tr>
            <th class="c" style="width:44px"><input type="checkbox" class="nd-cb" data-nd-selall ${allOn ? 'checked' : ''} aria-label="Chọn tất cả"></th>
            <th class="ord">STT</th><th class="c" style="width:90px">Thao tác</th>${USER_TH}</tr></thead>
            <tbody>${body || empty(15)}</tbody></table></div>
          ${pager('nd-users', s, all.length)}
        </section>
      </div></div>`;
  }

  /* ---------- SCR-ND-02 Màn Gán / Gỡ vai trò (08/12/2026): chọn Vai trò (gán trực tiếp) và Nhóm vai trò cho các user đã chọn ---------- */
  const roleOptsAll = () => ROLES.map((r) => ({ value: r.id, label: `${r.name} · ${modName(r.mod)}` }));
  /* 08/12/2026: chọn Phân hệ trước, ô Vai trò chỉ liệt kê vai trò của phân hệ đó; vai trò đã chọn ở phân hệ khác giữ nguyên. */
  const modOpts = () => MODULES.map((m) => ({ value: m.id, label: m.name }));
  const roleOptsMod = (mid) => ROLES.filter((r) => r.mod === mid).map((r) => ({ value: r.id, label: r.name }));
  const inMod = (ids, mid) => ids.filter((id) => (role(id) || {}).mod === mid);
  const mergeMod = (ids, mid, v) => ids.filter((id) => (role(id) || {}).mod !== mid).concat(v);
  const roleSel = (id, mid, ids, onMod, onRoles) => `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:16px">
      ${fld('Phân hệ', vSelect({ id: id + '-m', options: modOpts(), value: mid, placeholder: 'Chọn phân hệ', searchable: true, onChange: onMod }))}
      ${fld('Vai trò', vSelect({ id: id + '-r', multi: true, searchable: true, disabled: !mid, placeholder: mid ? 'Chọn vai trò' : 'Chọn phân hệ trước', value: mid ? inMod(ids, mid) : [], options: mid ? roleOptsMod(mid) : [], onChange: (v) => onRoles(mergeMod(ids, mid, v)) }))}</div>`;
  const directIds = (u) => Object.values(u.direct || {}).flat();
  const setDirect = (u, ids) => { u.direct = {}; ids.forEach((id) => { const r = role(id); if (r) (u.direct[r.mod] = u.direct[r.mod] || []).push(id); }); };
  function assignDialog(mode) {
    const selU = USERS.filter((u) => S.u.sel.has(u.id));
    const st = { mode, mod: null, roles: [], groups: [] };
    const rm = mode === 'remove';
    const m = vModal({ title: rm ? 'Gỡ vai trò' : 'Gán vai trò', size: 'lg', body: '<div data-nd-dlg></div>',
      actions: `<button type="button" class="vbtn secondary" data-close>Huỷ</button><button type="button" class="vbtn primary" data-nd-dlg-ok disabled>${rm ? 'Gỡ' : 'Lưu'}</button>` });
    const box = m.el.querySelector('[data-nd-dlg]'); const ok = m.el.querySelector('[data-nd-dlg-ok]');
    const draw = () => {
      const rows = st.roles.map((id) => ({ mid: role(id).mod, src: 'Vai trò gán trực tiếp', r: id }))
        .concat(st.groups.map(grp).filter((g) => g && g.st !== 'INACTIVE').flatMap((g) => grpMods(g).flatMap((mid) => grpRoles(g, mid).map((r) => ({ mid, src: 'Nhóm vai trò: ' + g.name, r })))));
      const mods = new Set(rows.map((x) => x.mid));
      const any = st.roles.length || st.groups.length;
      box.innerHTML = `<div style="display:flex;flex-direction:column;gap:16px">
        <div><div class="nd-muted" style="margin-bottom:6px">Áp dụng cho ${selU.length} người dùng · ${split(selU)}</div>
          <div class="nd-chips">${selU.slice(0, 8).map((u) => `<span class="nd-chip g">${esc(u.name)}</span>`).join('')}${selU.length > 8 ? `<span class="nd-muted">+${selU.length - 8}</span>` : ''}</div></div>
        ${roleSel('nd-dlg', st.mod, st.roles, (v) => { st.mod = v; draw(); }, (ids) => { st.roles = ids; draw(); })}
        ${st.roles.length ? `<div><div class="nd-muted" style="font-size:13px;margin-bottom:6px">Vai trò đã chọn (${st.roles.length})</div><div class="nd-chips">${st.roles.map((id) => { const r = role(id) || {}; return `<span class="nd-chip g">${esc(r.name || id)} · ${esc(modName(r.mod))}</span>`; }).join('')}</div></div>` : ''}
        ${fld('Nhóm vai trò', vSelect({ id: 'nd-dlg-g', multi: true, searchable: true, placeholder: 'Chọn nhóm vai trò', value: st.groups, options: GROUPS.map((g) => ({ value: g.id, label: g.name + (g.st === 'INACTIVE' ? ' (Vô hiệu)' : '') })), onChange: (v) => { st.groups = v; draw(); } }))}
        <span class="nd-muted" style="font-size:13px">${rm ? 'Chọn vai trò gán trực tiếp và / hoặc nhóm vai trò cần gỡ khỏi các user đã chọn.' : 'Chọn ít nhất một vai trò hoặc một nhóm vai trò. Vai trò: chọn phân hệ rồi chọn vai trò của phân hệ đó, đổi phân hệ để chọn tiếp (vai trò đã chọn được giữ). Nhóm vai trò gói nhiều vai trò của nhiều phân hệ.'}</span>
        ${rm ? '' : `<div class="nd-tog"><button type="button" class="vswitch ${st.mode === 'replace' ? 'on' : ''}" role="switch" aria-checked="${st.mode === 'replace'}" data-rep><span></span></button>Thay thế toàn bộ vai trò và nhóm vai trò đang có</div>`}
        ${rm ? '' : `<div><b style="font-size:14px">Quyền chức năng được gán</b>
          <div class="vtable-vp" style="margin-top:8px"><table class="vtable"><thead><tr><th class="ord">STT</th><th style="min-width:170px">Phân hệ</th><th style="min-width:200px">Nguồn</th><th style="min-width:180px">Vai trò</th><th style="min-width:220px">Thao tác được phép</th></tr></thead><tbody>
          ${rows.map((x, i) => `<tr><td class="ord">${i + 1}</td><td>${esc(modName(x.mid))}</td><td>${esc(x.src)}</td><td>${esc((role(x.r) || {}).name || x.r)}</td>
            <td><div class="nd-chips">${roleActs([x.r]).map((a) => `<span class="nd-chip g">${esc(a)}</span>`).join('')}</div></td></tr>`).join('') || empty(5)}
          </tbody></table></div></div>`}
        ${any ? `<div class="nd-note ${rm || st.mode === 'replace' ? 'warn' : ''}">${icon('info')}<span>${rm
    ? 'Chỉ gỡ vai trò gán trực tiếp và nhóm vai trò đã chọn; vai trò nhận qua nhóm khác, theo chức danh và phạm vi dữ liệu bổ sung giữ nguyên.'
    : st.mode === 'replace' ? `Vai trò gán trực tiếp và nhóm vai trò hiện có của ${selU.length} người dùng sẽ được thay bằng lựa chọn trên.`
      : `Sau khi lưu, ${selU.length} người dùng có thêm quyền trên ${mods.size} phân hệ. Sửa nhóm vai trò về sau áp dụng ngay cho mọi thành viên.`}</span></div>` : ''}</div>`;
      ok.disabled = !any;
    };
    box.addEventListener('click', (e) => { if (e.target.closest('[data-rep]')) { st.mode = st.mode === 'replace' ? 'add' : 'replace'; draw(); } });
    ok.onclick = () => {
      selU.forEach((u) => {
        const cur = directIds(u);
        if (rm) { setDirect(u, cur.filter((x) => !st.roles.includes(x))); u.groups = u.groups.filter((x) => !st.groups.includes(x)); }
        else if (st.mode === 'replace') { setDirect(u, st.roles.slice()); u.groups = st.groups.slice(); }
        else { setDirect(u, [...new Set(cur.concat(st.roles))]); st.groups.forEach((x) => { if (!u.groups.includes(x)) u.groups.push(x); }); }
      });
      m.close(); toast(`${rm ? 'Gỡ' : 'Gán'} vai trò thành công cho ${selU.length} người dùng`); S.u.sel.clear(); rerender();
    };
    draw();
  }

  /* ================= SCR-ND-03 Thêm mới / Chỉnh sửa người dùng ================= */
  function userForm(id) {
    // Theo: repo-web-iam iam-sso-user-edit (SSO) + iam-system-user-create (hệ thống) — một form, khoá trường theo loại tài khoản
    const isNew = id === 'them-moi';
    if (!S.form || S.form.kind !== 'user' || S.form.key !== id) {
      const src = isNew ? U({ id: null, code: '', name: '', user: '', type: 'LOCAL', email: '', phone: '', unit: null, title: null }) : byId(id);
      if (!src) return userList();
      S.form = { kind: 'user', key: id, d: JSON.parse(JSON.stringify(src)) };
    }
    const d = S.form.d; const sso = d.type === 'SSO';
    const info = {
      scr: 'SCR-ND-03', name: isNew ? 'Thêm mới người dùng' : 'Chỉnh sửa người dùng',
      notes: [
        'Một form cho cả ba loại tài khoản. SSO: trường đồng bộ (Họ và tên, Mã nhân viên, Email, Số điện thoại, Đơn vị, Chức danh, Học hàm, Học vị) chỉ đọc nền xám; chỉ sửa được Chức danh khoa học, Lĩnh vực (03/12/2026: Chức danh không cho sửa, có ghi chú dưới khối). AD / Local (người dùng hệ thống): sửa toàn bộ; chọn loại khi thêm mới; Local có Mật khẩu, AD xác thực qua Active Directory.',
        'Khối <b>Phân quyền theo vai trò</b> (08/12/2026): gán vai trò trực tiếp cho riêng user (ngoài vai trò nhận từ nhóm), bảng liệt kê Phân hệ · Vai trò · Thao tác được phép. Quyền chức năng = vai trò gán trực tiếp ∪ vai trò của các nhóm vai trò Hoạt động.',
        'Khối <b>Phân quyền theo nhóm vai trò</b> (thay "Phân quyền theo chức danh" của dev): chọn nhóm vai trò, bảng bên dưới liệt kê Phân hệ · Nhóm vai trò · Vai trò · Thao tác được phép của từng nhóm đã gán.',
        'Người dùng Local: nút <b>Đổi mật khẩu</b> ở thanh nút trên cùng (cạnh Khoá tài khoản / Huỷ / Lưu). AD không có mật khẩu (xác thực qua Active Directory).',
        'Khối <b>Phân quyền dữ liệu</b> (03/12/2026): phạm vi mặc định đi theo nhóm vai trò, khối này chỉ cấp thêm cho riêng người dùng. Nút <b>Thêm phạm vi dữ liệu</b>: Phân hệ, Kiểu (Theo phạm vi / Theo bản ghi cụ thể), Đối tượng quản lý (mỗi đối tượng một đơn vị riêng, có Gồm đơn vị con), Người dùng (Dữ liệu do chính người dùng tạo / của tất cả người dùng / của người dùng được chọn). Chọn "người dùng được chọn" thì tìm và tích từng người, không có Chọn tất cả (muốn cả đơn vị thì dùng "tất cả người dùng").  Popup theo mẫu QLKHCN (dtms-prototype-v2); có thêm phân hệ Quản lý khoa học công nghệ, đối tượng Loại hồ sơ lọc theo loại hồ sơ thay cho đơn vị. Không có trạng thái hiệu lực trên dòng (03/12/2026).',
        'Đổi so với dev: vai trò không chép vào user khi lưu (<code>roleIds</code>) mà tính theo tham chiếu — sửa chức danh / nhóm vai trò là cập nhật ngay.',
      ],
      q: ['P-IAM-01'], src: 'repo-web-iam /identification/users/sso/edit/:id, /identification/users/system/create',
    };
    const sel = (sid, opts, val, ph, key, dis) => vSelect({ id: sid, options: opts, value: val, placeholder: ph, searchable: true, disabled: dis, onChange: (v) => { d[key] = v; if (key === 'unit') d.title = null; rerender(); } });
    const titleOpts = TITLES.filter((t) => t.unit === d.unit).map((t) => ({ value: t.id, label: t.name }));
    const unitOpts = UNITS.filter((u) => u.parent && rootOf(u.id) === 'NB').map((u) => ({ value: u.id, label: unitPath(u.id) }));
    const permRows = d.groups.map(grp).filter((g) => g && g.st !== 'INACTIVE').flatMap((g) => grpMods(g).flatMap((mid) => grpRoles(g, mid).map((r) => ({ g, mid, r }))));
    const fields = sso ? `<div class="nd-uhead"><span class="nd-av lg">${esc((d.name.split(' ').pop() || '').charAt(0).toUpperCase())}</span><div class="nd-g3">
        ${fld('Họ và tên', inp(d.name, '', true))}${fld('Mã nhân viên', inp(d.code, '', true))}${fld('Email', inp(d.email, '', true))}
        ${fld('Số điện thoại', inp(d.phone, '', true))}${fld('Đơn vị', inp(unit(d.unit).name, '', true))}${fld('Chức danh', inp(d.title ? title(d.title).name : '', '', true))}
        ${fld('Học hàm', inp(d.rank, '', true))}${fld('Học vị', inp(d.degree, '', true))}${fld('Chức danh khoa học', sel('nd-u-sci', SCI, d.sci, 'Chọn chức danh', 'sci'))}
        ${fld('Lĩnh vực', sel('nd-u-field', FIELDS, d.field, 'Chọn lĩnh vực', 'field'))}
      </div></div>
      <div class="nd-note" style="margin-top:12px">${icon('info')}<span>Thông tin đồng bộ từ hệ thống SSO. Chỉ sửa được Chức danh khoa học và Lĩnh vực.</span></div>`
      : `<div class="nd-g4">
        ${fld('Loại tài khoản', isNew ? sel('nd-u-type', TYPE_OPTS.filter((o) => o.value !== 'SSO'), d.type, 'Chọn loại tài khoản', 'type') : inp(TYPE[d.type], '', true), true)}
        ${fld('Mã nhân viên', inp(d.code, 'data-nd-f="code" placeholder="Nhập mã nhân viên"'), true)}${fld('Tài khoản', inp(d.user, 'data-nd-f="user" placeholder="Nhập tài khoản"', !isNew), true)}
        ${!isNew ? '' : d.type === 'AD' ? fld('Mật khẩu', inp('Xác thực qua Active Directory', '', true)) : fld('Mật khẩu', '<input class="nd-in" type="password" placeholder="Nhập mật khẩu">', true)}
        ${fld('Họ và tên', inp(d.name, 'data-nd-f="name" placeholder="Nhập họ và tên"'), true)}
        ${fld('Email', inp(d.email, 'data-nd-f="email" placeholder="Nhập Email"'), true)}${fld('Số điện thoại', inp(d.phone, 'data-nd-f="phone" placeholder="Nhập số điện thoại"'), true)}
        ${fld('Giới tính', sel('nd-u-sex', [{ value: 'Nam', label: 'Nam' }, { value: 'Nữ', label: 'Nữ' }], d.sex, 'Chọn giới tính', 'sex'))}${fld('Ngày sinh', inp(d.dob, 'data-nd-f="dob" placeholder="DD/MM/YYYY"'))}
        ${fld('Đơn vị', sel('nd-u-unit', unitOpts, d.unit, 'Chọn đơn vị', 'unit'), true)}${fld('Chức danh', sel('nd-u-title', titleOpts, d.title, 'Chọn chức danh', 'title', !d.unit), true)}
        ${fld('Chức danh khoa học', sel('nd-u-sci', SCI, d.sci, 'Chọn chức danh', 'sci'))}
        ${fld('Lĩnh vực', sel('nd-u-field', FIELDS, d.field, 'Chọn lĩnh vực', 'field'))}
      </div>`;
    const tTitle = isNew ? 'Thêm mới người dùng hệ thống' : (sso ? 'Chỉnh sửa người dùng SSO' : 'Chỉnh sửa người dùng hệ thống (' + TYPE[d.type] + ')');
    return `<div class="pg">
      ${formHead(tTitle, info, listPath(d.type), `${!isNew && d.type === 'LOCAL' ? '<button type="button" class="vbtn secondary sm" data-nd-pw>Đổi mật khẩu</button>' : ''}${!isNew && !sso ? `<button type="button" class="vbtn secondary sm" data-nd-lock>${d.st === 'ACTIVE' ? 'Khoá tài khoản' : 'Mở khoá'}</button>` : ''}${saveBtns(listPath(d.type), 'data-nd-usave')}`)}
      <div class="nd-form"><h2>${sso ? 'Thông tin người dùng' : 'Thông tin chung'}</h2>${fields}
        <div class="nd-perm" style="background:#fff;padding:16px 0 0;border-top:1px solid #E2E2E5;border-radius:0"><b style="font-size:16px;line-height:24px">Phân quyền theo vai trò</b>
          <div style="max-width:960px">${roleSel('nd-u-roles', S.form.rmod || null, directIds(d), (v) => { S.form.rmod = v; rerender(); }, (ids) => { setDirect(d, ids); rerender(); })}</div>
          <span class="nd-muted" style="font-size:13px">Vai trò gán trực tiếp cho riêng người dùng, ngoài vai trò nhận từ nhóm vai trò. Quyền chức năng của người dùng là hợp các vai trò gán trực tiếp và vai trò của các nhóm vai trò đang hoạt động.</span>
          <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th class="c" style="width:90px">Thao tác</th><th style="min-width:200px">Phân hệ</th><th style="min-width:220px">Vai trò</th><th style="min-width:260px">Thao tác được phép</th></tr></thead><tbody>
          ${directIds(d).map((id, i) => { const r = role(id) || {}; return `<tr><td class="ord">${i + 1}</td><td class="c"><div class="nd-acts"><button type="button" class="nd-ic del" data-nd-rrm="${esc(id)}" title="Bỏ vai trò" aria-label="Bỏ vai trò">${SVG.del || '×'}</button></div></td><td>${esc(modName(r.mod))}</td><td>${esc(r.name || id)}</td>
            <td><div class="nd-chips">${roleActs([id]).map((a) => `<span class="nd-chip g">${esc(a)}</span>`).join('')}</div></td></tr>`; }).join('') || empty(5)}
          </tbody></table></div></div>
        <div class="nd-perm" style="background:#fff;padding:16px 0 0;border-top:1px solid #E2E2E5;border-radius:0"><b style="font-size:16px;line-height:24px">Phân quyền theo nhóm vai trò</b>
          <div style="max-width:760px">${fld('Nhóm vai trò', vSelect({ id: 'nd-u-groups', multi: true, searchable: true, placeholder: 'Chọn nhóm vai trò', value: d.groups, options: GROUPS.map((g) => ({ value: g.id, label: g.name })), onChange: (v) => { d.groups = v; rerender(); } }))}</div>
          <span class="nd-muted" style="font-size:13px">Quyền chức năng lấy từ các nhóm vai trò đã gán: người dùng được làm thao tác gì (xem, thêm, sửa, xoá…) trong từng phân hệ.</span>
          <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th style="min-width:200px">Phân hệ</th><th style="min-width:200px">Nhóm vai trò</th><th style="min-width:220px">Vai trò</th><th style="min-width:260px">Thao tác được phép</th></tr></thead><tbody>
          ${permRows.map((x, i) => `<tr><td class="ord">${i + 1}</td><td>${esc(modName(x.mid))}</td><td>${esc(x.g.name)}</td><td>${esc((role(x.r) || {}).name || x.r)}</td>
            <td><div class="nd-chips">${(() => { const got = new Set(((role(x.r) || {}).perms || []).map((p) => p.split(':')[1])); return ACTS.filter((a) => got.has(a)).map((a) => `<span class="nd-chip g">${esc(a)}</span>`).join(''); })()}</div></td></tr>`).join('') || empty(5)}
          </tbody></table></div></div>
        ${dataBlock(d)}
      </div></div>`;
  }

  /* ---------- Phân quyền dữ liệu của người dùng (03/12/2026) ----------
     Phạm vi mặc định đi theo nhóm vai trò; khối này chỉ khai báo phạm vi cấp thêm cho riêng người dùng (ngoại lệ).
     Một dòng = Phân hệ + Đối tượng (mỗi đối tượng có đơn vị riêng) + Người dùng (AND); các dòng cộng dồn (OR). */
  const userRoles = (d, mid) => {
    const t = title(d.title) || {};
    const gs = d.groups.concat(t.groups || []).map(grp).filter((g) => g && g.st !== 'INACTIVE');
    return [...new Set(gs.flatMap((g) => (grpMods(g).includes(mid) ? grpRoles(g, mid) : [])).concat((t.mods || {})[mid] || [], (d.direct || {})[mid] || []))];
  };
  const roleActs = (rids) => { const got = new Set(rids.flatMap((r) => ((role(r) || {}).perms || []).map((p) => p.split(':')[1]))); return ACTS.filter((a) => got.has(a)); };
  const unitOptsAll = () => UNITS.map((u) => ({ value: u.id, label: u.parent ? unitPath(u.id) : u.name }));
  function dataBlock(d) {
    const rows = (d.scopes || []).map((x, i) => {
      const sc = x.kind === 'SCOPE';
      const units = sc ? Object.keys(x.objs).map((oid) => { const o = x.objs[oid]; return isType(x.mod, oid) ? `<div><span class="nd-muted" style="font-size:13px">Loại hồ sơ:</span> ${(o.types || []).map(esc).join(', ')}</div>` : `<div><span class="nd-muted" style="font-size:13px">${esc(obj(x.mod, oid)[3])}:</span> ${o.units.map((u) => esc((unit(u) || {}).name || u)).join(', ')}${o.sub ? ' <span class="nd-chip b">Gồm đơn vị con</span>' : ''}</div>`; }).join('') : '<span class="dash">–</span>';
      const objs = sc ? Object.keys(x.objs).map((oid) => { const o = obj(x.mod, oid); return `<div><b>${esc(o[1])}</b><div class="nd-muted">${esc(o[2])}</div></div>`; }).join('')
        : `<div><b>${esc(obj(x.mod, x.rec.obj)[1])}</b><div class="nd-muted">${x.rec.ids.length} bản ghi: ${x.rec.ids.map(esc).join(', ')}</div></div>`;
      const who = sc ? `${esc((WHO.find((w) => w.value === x.who) || {}).label || '')}${x.who === 'PICK' ? `<div class="nd-chips" style="margin-top:4px">${x.users.map(byId).filter(Boolean).map((u) => `<span class="nd-chip g">${esc(u.name)}</span>`).join('')}</div>` : ''}` : '<span class="dash">–</span>';
      return `<tr><td class="ord">${i + 1}</td><td class="c">${actIcons(`data-nd-dsedit="${i}"`, `data-nd-dsdel="${i}" title="Xoá"`)}</td>
        <td>${esc(modName(x.mod))}</td><td>${sc ? 'Theo phạm vi' : 'Theo bản ghi cụ thể'}</td><td class="nd-ds-c">${units}</td><td class="nd-ds-c">${objs}</td><td>${who}</td></tr>`;
    }).join('');
    return `<div class="nd-perm" style="background:#fff;padding:16px 0 0;border-top:1px solid #E2E2E5;border-radius:0">
      <div class="nd-card-h"><b style="font-size:16px;line-height:24px;flex:1">Phân quyền dữ liệu</b><button type="button" class="vbtn secondary sm" data-nd-dsadd>${icon('add')} Thêm phạm vi dữ liệu</button></div>
      <span class="nd-muted" style="font-size:13px">Quyết định người dùng thấy bản ghi nào; thao tác trên bản ghi thấy được (sửa, xoá, xử lý…) theo vai trò, nhóm vai trò ở các khối trên. Phạm vi mặc định đi theo nhóm vai trò; chỉ thêm dòng ở đây khi người dùng cần quyền dữ liệu riêng. Các trường trong một dòng kết hợp theo điều kiện AND, các dòng kết hợp theo điều kiện OR.</span>
      <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th class="c" style="width:90px">Thao tác</th><th style="min-width:150px">Phân hệ</th><th style="min-width:130px">Kiểu phân quyền</th>
        <th style="min-width:280px">Đơn vị (gồm đơn vị con)</th><th style="min-width:240px">Đối tượng quản lý</th><th style="min-width:220px">Người dùng</th></tr></thead>
        <tbody>${rows || empty(7)}</tbody></table></div></div>`;
  }
  function scopeDialog(idx) {
    const d = S.form.d; const isNew = idx == null;
    const st = isNew ? { mod: null, kind: 'SCOPE', objs: {}, who: null, users: [], rec: null } : JSON.parse(JSON.stringify(d.scopes[idx]));
    const ui = { ukw: '', rkw: '' };
    const m = vModal({ title: isNew ? 'Thêm phạm vi dữ liệu' : 'Chỉnh sửa phạm vi dữ liệu', size: 'md', body: '<div data-nd-ds></div>',
      actions: '<button type="button" class="vbtn secondary" data-close>Huỷ</button><button type="button" class="vbtn primary" data-nd-ds-ok>Lưu</button>' });
    const box = m.el.querySelector('[data-nd-ds]');
    const hasUnits = () => Object.values(st.objs).some((o) => o.units.length);
    const cand = () => { const ids = new Set(Object.values(st.objs).flatMap((o) => o.units.flatMap((u) => (o.sub ? desc(u) : [u])))); return USERS.filter((u) => ids.has(u.unit) && u.id !== d.id); };
    const draw = (focus) => {
      const nm = esc(d.name || 'người dùng này');
      const parts = [fld('Phân hệ', vSelect({ id: 'nd-ds-mod', options: MODULES.filter((x) => OBJS[x.id]).map((x) => ({ value: x.id, label: x.name })), value: st.mod, placeholder: 'Chọn phân hệ',
        onChange: (v) => { if (v !== st.mod) { st.mod = v; st.objs = {}; st.users = []; st.rec = null; } draw(); } }), true),
      fld('Kiểu phân quyền dữ liệu', `<div class="nd-kind">${[['SCOPE', 'Theo phạm vi', 'Lọc theo Đơn vị, Đối tượng, Người dùng'], ['REC', 'Theo bản ghi cụ thể', 'Chọn từng bản ghi']].map(([k, t, s]) => `<label class="${st.kind === k ? 'on' : ''}"><input type="radio" name="nd-ds-kind" value="${k}" data-kind ${st.kind === k ? 'checked' : ''}><span><b>${t}</b><small>${s}</small></span></label>`).join('')}</div>`, true)];
      if (!st.mod) parts.push('<span class="nd-muted" style="font-size:13px">Chọn phân hệ để khai báo đối tượng quản lý.</span>');
      else if (st.kind === 'SCOPE') {
        parts.push(`<div class="nd-f"><label>Đối tượng quản lý<span class="req">*</span></label><div class="nd-objs">${OBJS[st.mod].map(([oid, name, ds, ul]) => { const o = st.objs[oid]; return `<div class="nd-obj">
            <label class="nd-ck"><input type="checkbox" class="nd-cb" data-obj="${oid}" ${o ? 'checked' : ''}>${esc(name)}</label><div class="nd-muted nd-obj-d">${esc(ds)}</div>
            ${!o ? '' : isType(st.mod, oid) ? `<div class="nd-obj-u">${fld(esc(ul), vSelect({ id: 'nd-ds-u-' + oid, multi: true, searchable: true, options: LOAI_HS, value: o.types || [], placeholder: 'Chọn loại hồ sơ', onChange: (v) => { o.types = v; draw(); } }), true)}</div>`
    : `<div class="nd-obj-u">${fld(esc(ul), vSelect({ id: 'nd-ds-u-' + oid, multi: true, searchable: true, options: unitOptsAll(), value: o.units, placeholder: 'Chọn đơn vị', onChange: (v) => { o.units = v; draw(); } }), true)}
              <label class="nd-ck"><input type="checkbox" class="nd-cb" data-sub="${oid}" ${o.sub ? 'checked' : ''}>Gồm đơn vị con</label></div>`}</div>`; }).join('')}</div>
          <span class="nd-muted" style="font-size:12px">Chọn một hoặc nhiều đối tượng; đối tượng được chọn khai báo đơn vị riêng ngay bên dưới.</span></div>`);
        const w = WHO.find((x) => x.value === st.who);
        parts.push(`<div class="nd-f"><label>Người dùng<span class="req">*</span></label>${vSelect({ id: 'nd-ds-who', options: WHO.map((x) => ({ value: x.value, label: x.label })), value: st.who, placeholder: 'Chọn dữ liệu người dùng',
          onChange: (v) => { st.who = v; if (v !== 'PICK') st.users = []; draw(); } })}${w ? `<span class="nd-muted" style="font-size:12px">${esc(w.hint)}</span>` : ''}</div>`);
        if (st.who === 'PICK') {
          const all = cand(); st.users = st.users.filter((id) => all.some((u) => u.id === id));
          const kw = norm(ui.ukw.trim()); const list = all.filter((u) => !kw || norm([u.name, u.code, u.email].join(' ')).includes(kw));
          parts.push(`<div class="nd-dsu"><div class="nd-f"><label>Người dùng<span class="req">*</span></label>
            <label class="vsearch h36" style="width:100%">${icon('search')}<input data-ukw placeholder="Tìm theo họ tên, mã nhân viên, email" value="${esc(ui.ukw)}"></label></div>
            <div class="nd-pick"><div class="nd-pick-h"><span>Người dùng trong đơn vị đã chọn (${all.length})</span><b>Đã chọn ${st.users.length}/${all.length}</b></div>
            ${!hasUnits() ? '<p class="nd-muted" style="padding:12px;margin:0">Chọn đối tượng và đơn vị trước để hiện danh sách người dùng.</p>'
    : list.map((u) => `<label><input type="checkbox" class="nd-cb" data-u="${u.id}" ${st.users.includes(u.id) ? 'checked' : ''}><span class="nd-av">${esc(ini(u.name))}</span><span class="f">${esc(u.name)}<div class="nd-muted">${esc(u.code)} · ${esc(unit(u.unit).name)}</div></span>${typeTag(u.type)}</label>`).join('')
      || '<p class="nd-muted" style="padding:12px;margin:0">Không có người dùng phù hợp.</p>'}</div>
            <span class="nd-muted" style="font-size:12px">Bắt buộc chọn ít nhất 1 người dùng. Người dùng đang cấu hình chỉ thấy dữ liệu do những người được chọn tạo. Danh sách lấy theo đơn vị đã chọn của các đối tượng, gồm cả người dùng SSO và hệ thống. Muốn thấy dữ liệu của mọi người trong đơn vị, dùng lựa chọn <b>Dữ liệu của tất cả người dùng</b>.</span></div>`);
        }
        parts.push('<span class="nd-muted" style="font-size:12px">Bản ghi khớp dòng khi thuộc một đối tượng đã chọn và thoả Đơn vị của đối tượng đó, Người dùng (điều kiện AND); các dòng kết hợp theo điều kiện OR.</span>');
      } else {
        const rec = st.rec || (st.rec = { obj: null, ids: [] });
        parts.push(fld('Đối tượng quản lý', vSelect({ id: 'nd-ds-robj', options: OBJS[st.mod].map((o) => ({ value: o[0], label: o[1] })), value: rec.obj, placeholder: 'Chọn đối tượng',
          onChange: (v) => { if (v !== rec.obj) { rec.obj = v; rec.ids = []; } draw(); } }), true));
        if (rec.obj) {
          const kw = norm(ui.rkw.trim()); const list = (RECS[rec.obj] || []).filter((r) => !kw || norm(r.join(' ')).includes(kw));
          parts.push(`<div class="nd-dsu"><label class="vsearch h36" style="width:100%">${icon('search')}<input data-rkw placeholder="Tìm theo mã, tên bản ghi" value="${esc(ui.rkw)}"></label>
            <div class="nd-pick"><div class="nd-pick-h"><span>Bản ghi</span><b>Đã chọn ${rec.ids.length}</b></div>
            ${list.map(([c, n]) => `<label><input type="checkbox" class="nd-cb" data-r="${esc(c)}" ${rec.ids.includes(c) ? 'checked' : ''}><span class="f"><b>${esc(c)}</b><div class="nd-muted">${esc(n)}</div></span></label>`).join('') || '<p class="nd-muted" style="padding:12px;margin:0">Không có bản ghi phù hợp.</p>'}</div></div>`);
        }
      }
      if (st.mod) {
        const rs = userRoles(d, st.mod);
        parts.push(rs.length ? `<div class="nd-note">${icon('info')}<span>Phạm vi chỉ quyết định ${nm} thấy bản ghi nào. Trên bản ghi thấy được, ${nm} làm được thao tác theo vai trò trong nhóm vai trò của phân hệ ${esc(modName(st.mod))}: <b>${roleActs(rs).map(esc).join(', ')}</b>.</span></div>`
          : `<div class="nd-note">${icon('info')}<span>Phạm vi chỉ quyết định ${nm} thấy bản ghi nào. Trên bản ghi thấy được, ${nm} làm được thao tác theo vai trò trong nhóm vai trò của phân hệ ${esc(modName(st.mod))}.</span></div>`);
      }
      box.innerHTML = `<div class="nd-dsm">${parts.join('')}</div>`;
      if (focus) { const i = box.querySelector(focus); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    };
    box.addEventListener('input', (e) => {
      if (e.target.matches('[data-ukw]')) { ui.ukw = e.target.value; draw('[data-ukw]'); }
      if (e.target.matches('[data-rkw]')) { ui.rkw = e.target.value; draw('[data-rkw]'); }
    });
    box.addEventListener('change', (e) => {
      const t = e.target;
      if (t.matches('[data-kind]')) { st.kind = t.value; st.objs = {}; st.who = null; st.users = []; st.rec = null; }
      else if (t.matches('[data-obj]')) { if (t.checked) st.objs[t.dataset.obj] = isType(st.mod, t.dataset.obj) ? { units: [], sub: false, types: [] } : { units: [], sub: true }; else delete st.objs[t.dataset.obj]; }
      else if (t.matches('[data-sub]')) st.objs[t.dataset.sub].sub = t.checked;
      else if (t.matches('[data-u]')) { const id = +t.dataset.u; st.users = t.checked ? st.users.concat(id) : st.users.filter((x) => x !== id); }
      else if (t.matches('[data-r]')) { const c = t.dataset.r; st.rec.ids = t.checked ? st.rec.ids.concat(c) : st.rec.ids.filter((x) => x !== c); }
      else return;
      draw();
    });
    const emptyObj = () => Object.keys(st.objs).find((k) => (isType(st.mod, k) ? !(st.objs[k].types || []).length : !st.objs[k].units.length));
    m.el.querySelector('[data-nd-ds-ok]').onclick = () => {
      const miss = !st.mod ? 'Phân hệ'
        : st.kind === 'SCOPE' ? (!Object.keys(st.objs).length ? 'Đối tượng quản lý' : emptyObj() ? obj(st.mod, emptyObj())[3] + ' của ' + obj(st.mod, emptyObj())[1]
          : !st.who ? 'Người dùng' : st.who === 'PICK' && !st.users.length ? 'ít nhất 1 người dùng được chọn' : null)
          : !st.rec || !st.rec.obj ? 'Đối tượng quản lý' : !st.rec.ids.length ? 'ít nhất 1 bản ghi' : null;
      if (miss) { toast('Vui lòng chọn ' + miss, 'warn'); return; }
      if (st.kind === 'SCOPE') st.rec = null; else { st.objs = {}; st.who = null; st.users = []; }
      if (!d.scopes) d.scopes = [];
      if (isNew) d.scopes.push(st); else d.scopes[idx] = st;
      m.close(); toast(`${isNew ? 'Đã thêm' : 'Đã cập nhật'} phạm vi dữ liệu. Bấm Lưu để áp dụng.`, 'info'); rerender();
    };
    draw();
  }

  /* ================= SCR-ND-04/05 Quản lý vai trò: danh sách + Thêm mới / Chỉnh sửa / Xem ================= */
  const roleUsed = (r) => GROUPS.some((g) => (g.mods[r.mod] || []).includes(r.id)) || TITLES.some((t) => (t.mods[r.mod] || []).includes(r.id)) || USERS.some((u) => ((u.direct || {})[r.mod] || []).includes(r.id));
  function roleList() {
    // Theo: repo-web-iam /permission-management/roles (iam-role-management)
    const s = S.r; const kw = norm(s.kw.trim());
    const a = advA('r'); const inG = (r) => GROUPS.filter((g) => (g.mods[r.mod] || []).includes(r.id)).map((g) => g.id);
    const all = ROLES.filter((r) => (!kw || norm(r.code + ' ' + r.name).includes(kw)) && has(r.code, a.code) && has(r.name, a.name)
      && (!a.mod.length || a.mod.includes(r.mod)) && (!a.groups.length || a.groups.some((g) => (g === '-' ? !inG(r).length : inG(r).includes(g)))));
    const from = pg(s, all.length);
    const info = { scr: 'SCR-ND-04', name: 'Danh sách vai trò',
      notes: ['Giữ màn hiện có trên dev (Mã vai trò, Tên vai trò, Phân hệ, Người cập nhật). Thêm cột Thao tác (Chỉnh sửa / Xoá), cột <b>Thuộc nhóm vai trò</b> và tìm kiếm nâng cao (Mã vai trò, Tên vai trò, Phân hệ, Thuộc nhóm vai trò).',
        'Vai trò đang dùng trong nhóm vai trò, chức danh hoặc gán trực tiếp cho user thì không xoá được (khoá nút xoá).'],
      src: 'repo-web-iam /permission-management/roles' };
    const body = all.slice(from, from + s.size).map((r, i) => { const gs = GROUPS.filter((g) => (g.mods[r.mod] || []).includes(r.id)); return `<tr>
      <td class="ord">${from + i + 1}</td>
      <td class="c">${actIcons(`data-go="qlnd/vai-tro/${r.id}/sua"`, roleUsed(r) ? 'disabled title="Vai trò đang được sử dụng"' : `data-nd-rdel="${r.id}" title="Xoá"`)}</td>
      <td><button type="button" class="nd-code" data-go="qlnd/vai-tro/${r.id}">${esc(r.code)}</button></td>
      <td>${esc(r.code)} - ${esc(r.name)}</td><td>${esc(modName(r.mod))}</td>
      <td><div class="nd-chips">${gs.map((g) => `<span class="nd-chip">${esc(g.name)}</span>`).join('') || '<span class="dash">-</span>'}</div></td>
      <td>${esc(r.upd)}</td></tr>`; }).join('');
    return `<div class="pg">
      <div class="pg-head"><div class="l"><h1 class="pg-title">Danh sách vai trò${infoBtn(info)}</h1></div>
        <div class="r"><button type="button" class="vbtn primary" data-go="qlnd/vai-tro/them-moi">${icon('add')} Thêm mới</button></div></div>
      <section class="nd-card">
        <div class="nd-card-h"><h2></h2>${s.adv ? '' : search('data-nd-rkw', s, 'Tìm kiếm theo Mã vai trò, tên vai trò')}${advBtn('r')}</div>
        ${s.adv ? advPanel('r') : ''}
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th class="c" style="width:90px">Thao tác</th><th style="min-width:140px">Mã vai trò</th>
          <th style="min-width:280px">Tên vai trò</th><th style="min-width:180px">Phân hệ</th><th style="min-width:200px">Thuộc nhóm vai trò</th><th style="min-width:140px">Người cập nhật</th></tr></thead>
          <tbody>${body || empty(7)}</tbody></table></div>
        ${pager('nd-roles', s, all.length)}
      </section></div>`;
  }
  function roleForm(id, mode) {
    // Theo: repo-web-iam /permission-management/roles/create (iam-role-management-form)
    const isNew = id === 'them-moi'; const view = mode === 'view';
    if (!S.form || S.form.kind !== 'role' || S.form.key !== id + mode) {
      const src = isNew ? { id: null, code: '', name: '', mod: null, perms: [], upd: 'khangpt2' } : role(id);
      if (!src) return roleList();
      S.form = { kind: 'role', key: id + mode, d: JSON.parse(JSON.stringify(src)) };
    }
    const d = S.form.d;
    const info = { scr: 'SCR-ND-05', name: 'Thêm mới / Chỉnh sửa / Chi tiết vai trò',
      notes: ['Như dev: Mã vai trò, Tên vai trò, Phân hệ; chọn Phân hệ thì hiện mỗi chức năng của phân hệ thành một thẻ, trong thẻ là các thao tác áp dụng được cho chức năng đó để tích chọn. Thao tác chuẩn: Xem danh sách, Xem chi tiết, Thêm mới, Chỉnh sửa, Xóa, Phê duyệt, Lập đề xuất, Kích hoạt, Hủy kích hoạt, Xuất file, Nhập file; thẻ chỉ hiện thao tác áp dụng cho chức năng đó (theo cấu hình chức năng của phân hệ).', 'Công tắc <b>Toàn quyền</b> ở đầu khối: chọn / bỏ mọi thao tác của cả phân hệ. Công tắc <b>Toàn quyền</b> ở mỗi thẻ: chọn / bỏ mọi thao tác của chức năng đó. Công tắc tự bật khi đã tích đủ.', 'Mã vai trò và Phân hệ không sửa được sau khi tạo. Bấm Mã ở danh sách mở chế độ xem, có nút Chỉnh sửa.'],
      src: 'repo-web-iam /permission-management/roles/create' };
    const feats = d.mod ? FEATURES[d.mod] : null;
    const allKeys = feats ? feats.flatMap(([f, acts]) => acts.map((a) => f + ':' + a)) : [];
    const back = 'qlnd/vai-tro';
    const t = isNew ? 'Thêm mới vai trò' : view ? 'Chi tiết vai trò' : 'Chỉnh sửa vai trò';
    return `<div class="pg">
      ${formHead(t, info, back, view ? `<button type="button" class="vbtn secondary sm" data-go="${back}">Đóng</button><button type="button" class="vbtn primary sm" data-go="qlnd/vai-tro/${id}/sua">Chỉnh sửa</button>` : saveBtns(back, 'data-nd-rsave'))}
      <div class="nd-form"><h2>Thông tin vai trò</h2>
        <div class="nd-g3">${fld('Mã vai trò', inp(d.code, 'data-nd-f="code" placeholder="Nhập mã vai trò"', !isNew), true)}${fld('Tên vai trò', inp(d.name, 'data-nd-f="name" placeholder="Nhập tên vai trò"', view), true)}
          ${fld('Phân hệ', vSelect({ id: 'nd-r-fmod', options: MODULES.map((m) => ({ value: m.id, label: m.name })), value: d.mod, placeholder: 'Chọn phân hệ', disabled: !isNew, onChange: (v) => { d.mod = v; d.perms = []; rerender(); } }), true)}</div>
        <div class="nd-perm"><div class="nd-perm-h"><div class="t"><b>Phân quyền người dùng</b><span class="s">Phân chia quyền hạn truy cập theo từng phân hệ</span></div>
          ${feats ? (() => { const on = allKeys.every((k) => d.perms.includes(k)); return `<div class="nd-tog"><button type="button" class="vswitch ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-nd-rfull ${view ? 'disabled' : ''}><span></span></button>Toàn quyền</div>`; })() : ''}</div>
          ${feats ? feats.map(([f, acts]) => { const ks = acts.map((x) => f + ':' + x); const n = ks.filter((k) => d.perms.includes(k)).length; const on = n === ks.length;
            return `<div class="nd-fc" data-nd-fc="${esc(f)}"><div class="nd-fc-h"><b>${esc(f)}<small>${n}/${ks.length}</small></b><div class="nd-tog"><button type="button" class="vswitch ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="Toàn quyền ${esc(f)}" data-nd-ffull="${esc(f)}" ${view ? 'disabled' : ''}><span></span></button>Toàn quyền</div></div>
              <div class="nd-fc-b">${ACTS.filter((x) => acts.includes(x)).map((x) => { const k = f + ':' + x; return `<label><input type="checkbox" class="nd-cb" data-nd-perm="${esc(k)}" ${d.perms.includes(k) ? 'checked' : ''} ${view ? 'disabled' : ''}>${esc(x)}</label>`; }).join('')}</div></div>`; }).join('')
    : '<span class="nd-muted" style="font-size:14px">Bạn cần chọn phân hệ để hiển thị danh sách phân quyền.</span>'}</div>
      </div></div>`;
  }

  /* ================= SCR-ND-06/07 Quản lý nhóm vai trò ================= */
  const stTag = (st) => (st === 'INACTIVE' ? '<span class="tag red">Vô hiệu</span>' : '<span class="tag green">Hoạt động</span>');
  const ST_OPTS = [{ value: 'ACTIVE', label: 'Hoạt động' }, { value: 'INACTIVE', label: 'Vô hiệu' }];
  function groupList() {
    const s = S.g; const kw = norm(s.kw.trim());
    const a = advA('g'); const gRoles = (g) => grpMods(g).flatMap((mid) => grpRoles(g, mid));
    const all = GROUPS.filter((g) => (!kw || norm(g.code + ' ' + g.name).includes(kw)) && has(g.code, a.code) && has(g.name, a.name)
      && (!a.mods.length || a.mods.some((m) => grpMods(g).includes(m))) && (!a.roles.length || a.roles.some((r) => gRoles(g).includes(r)))); const from = pg(s, all.length);
    const info = { scr: 'SCR-ND-06', name: 'Danh sách nhóm vai trò',
      notes: ['<b>Nhóm vai trò</b> (mới) gói vai trò của nhiều phân hệ. Gán 1 nhóm = có quyền trên mọi phân hệ trong nhóm, không phải gán lặp ở từng phân hệ.',
        'Thành viên gồm cả người dùng SSO, AD và Local: gán nhóm "QL sản xuất" một lần cho cả ba loại tài khoản.',
        'Tìm kiếm nâng cao: Mã nhóm vai trò, Tên nhóm vai trò, Phân hệ, Vai trò (chọn nhiều).',
        'Cột <b>Trạng thái</b>: Hoạt động / Vô hiệu (03/12/2026).',
        'Khuôn danh sách / form theo màn Vai trò và Chức danh của dev.'],
      q: ['P-IAM-03'], src: 'Chưa có trên dev — khuôn iam-role-management + iam-unit-management-title-editor' };
    const body = all.slice(from, from + s.size).map((g, i) => `<tr><td class="ord">${from + i + 1}</td>
      <td class="c">${actIcons(`data-go="qlnd/nhom-quyen/${g.id}"`, `data-nd-gdel="${g.id}" title="Xoá"`)}</td>
      <td><button type="button" class="nd-code" data-go="qlnd/nhom-quyen/${g.id}">${esc(g.code)}</button></td><td>${esc(g.name)}</td>
      <td>${g.full ? '<span class="tag red">Toàn quyền</span>' : `<div class="nd-chips">${grpMods(g).map((id) => `<span class="nd-chip g">${esc(modName(id))}</span>`).join('')}</div>`}</td>
      <td>${g.full ? '<span class="nd-muted">Vai trò quản trị của mọi phân hệ</span>' : `<div class="nd-chips">${grpMods(g).flatMap((mid) => grpRoles(g, mid)).map((r) => `<span class="nd-chip">${esc((role(r) || {}).name || r)}</span>`).join('')}</div>`}</td>
      <td>${esc(g.upd)}</td><td>${g.time}</td><td>${stTag(g.st)}</td></tr>`).join('');
    return `<div class="pg">
      <div class="pg-head"><div class="l"><h1 class="pg-title">Danh sách nhóm vai trò${infoBtn(info)}</h1></div>
        <div class="r"><button type="button" class="vbtn primary" data-go="qlnd/nhom-quyen/them-moi">${icon('add')} Thêm mới</button></div></div>
      <section class="nd-card">
        <div class="nd-card-h"><h2></h2>${s.adv ? '' : search('data-nd-gkw', s, 'Tìm kiếm theo Mã, tên nhóm vai trò')}${advBtn('g')}</div>
        ${s.adv ? advPanel('g') : ''}
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th class="c" style="width:90px">Thao tác</th><th style="min-width:130px">Mã nhóm vai trò</th>
          <th style="min-width:200px">Tên nhóm vai trò</th><th style="min-width:300px">Phân hệ</th><th style="min-width:300px">Vai trò</th><th style="min-width:130px">Người cập nhật</th><th style="min-width:150px">Thời gian cập nhật</th><th style="min-width:120px">Trạng thái</th></tr></thead>
          <tbody>${body || empty(9)}</tbody></table></div>
        ${pager('nd-groups', s, all.length)}
      </section></div>`;
  }
  /* Khối "Phân quyền theo …" của dev: Toàn quyền + bảng Phân hệ (công tắc) × Vai trò (chọn nhiều). */
  function permBlock(d, idp, title2) {
    return `<div class="nd-perm"><div class="nd-perm-h"><div class="t"><b>${title2}</b><span class="s">Phân chia quyền hạn truy cập theo từng phân hệ</span></div>
        <div class="nd-tog"><button type="button" class="vswitch ${d.full ? 'on' : ''}" role="switch" aria-checked="${d.full}" data-nd-full><span></span></button>Toàn quyền</div></div>
      <div class="nd-pt"><div class="nd-pt-r h"><div>Phân hệ</div><div>Vai trò</div></div>
      ${MODULES.map((m) => { const on = d.full || d.mods[m.id] !== undefined; const val = d.full ? [adminRole(m.id).id] : d.mods[m.id] || [];
    return `<div class="nd-pt-r"><div><button type="button" class="vswitch ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-nd-mod="${m.id}" ${d.full ? 'disabled' : ''}><span></span></button>${esc(m.name)}</div>
        <div>${vSelect({ id: `${idp}-${m.id}`, multi: true, options: ROLES.filter((r) => r.mod === m.id).map((r) => ({ value: r.id, label: r.name })), value: val, placeholder: on ? 'Chọn vai trò' : '', disabled: d.full || !on,
    onChange: (v) => { d.mods[m.id] = v; rerender(); } })}</div></div>`; }).join('')}</div></div>`;
  }
  function groupForm(id) {
    const isNew = id === 'them-moi';
    if (!S.form || S.form.kind !== 'group' || S.form.key !== id) {
      const src = isNew ? { id: null, code: '', name: '', desc: '', full: false, mods: {}, st: 'ACTIVE' } : grp(id);
      if (!src) return groupList();
      S.form = { kind: 'group', key: id, d: Object.assign(JSON.parse(JSON.stringify(src)), { members: isNew ? [] : members(id).map((u) => u.id) }) };
    }
    const d = S.form.d; const ms = d.members.map(byId).filter(Boolean); const cur = isNew ? [] : members(id);
    const info = { scr: 'SCR-ND-07', name: 'Thêm mới / Chỉnh sửa nhóm vai trò',
      notes: ['Khối phân quyền giống "Phân quyền theo chức danh" của dev: bật phân hệ, chọn vai trò; <b>Toàn quyền</b> cấp vai trò quản trị mặc định của mọi phân hệ, kể cả phân hệ thêm sau.',
        'Nhóm vai trò là tham chiếu: lưu là áp dụng ngay cho mọi thành viên.',
        'Trường <b>Trạng thái</b> (Hoạt động / Vô hiệu) ở cả Thêm mới và Chỉnh sửa, mặc định Hoạt động; áp dụng khi bấm Lưu (03/12/2026, thay nút Vô hiệu / Kích hoạt). Nhóm vô hiệu vẫn giữ thành viên và cấu hình nhưng thành viên không nhận quyền.',
        'Khối Thành viên có ở cả Thêm mới và Chỉnh sửa: thêm người dùng SSO và hệ thống trong cùng một lần; lọc theo đơn vị / chức danh / loại tài khoản rồi "Chọn tất cả". Thành viên thêm / gỡ được áp dụng khi bấm Lưu.'],
      q: ['P-IAM-02', 'P-IAM-03'], src: 'Chưa có trên dev — khuôn iam-unit-management-title-editor' };
    return `<div class="pg">
      ${formHead(isNew ? 'Thêm mới nhóm vai trò' : 'Chỉnh sửa nhóm vai trò', info, 'qlnd/nhom-quyen', saveBtns('qlnd/nhom-quyen', 'data-nd-gsave'))}
      ${d.st === 'INACTIVE' ? `<div class="nd-note warn">${icon('info')}<span>Nhóm vai trò ở trạng thái Vô hiệu: thành viên không nhận quyền của nhóm. Chọn Trạng thái Hoạt động rồi Lưu để dùng lại.</span></div>` : ''}
      <div class="nd-form"><h2>Thông tin nhóm vai trò</h2>
        <div class="nd-g3">${fld('Mã nhóm vai trò', inp(d.code, 'data-nd-f="code" placeholder="Nhập mã nhóm vai trò"', !isNew), true)}${fld('Tên nhóm vai trò', inp(d.name, 'data-nd-f="name" placeholder="Nhập tên nhóm vai trò"'), true)}
          ${fld('Mô tả', inp(d.desc, 'data-nd-f="desc" placeholder="Nhập mô tả"'))}
          ${fld('Trạng thái', vSelect({ id: 'nd-g-st', options: ST_OPTS, value: d.st || 'ACTIVE', onChange: (v) => { d.st = v || 'ACTIVE'; rerender(); } }), true)}</div>
        ${cur.length ? `<div class="nd-note">${icon('info')}<span>Thay đổi áp dụng ngay cho ${cur.length} thành viên (${split(cur)}) sau khi lưu.</span></div>` : ''}
        ${permBlock(d, 'nd-g', 'Phân quyền theo nhóm')}
      </div>
      <div class="nd-form"><div class="nd-card-h"><h2 style="font-size:18px">Thành viên (${ms.length})</h2><button type="button" class="vbtn primary sm" data-nd-addmem>${icon('add')} Thêm thành viên</button></div>
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th class="c" style="width:80px">Thao tác</th><th style="min-width:220px">Họ và tên</th><th style="min-width:120px">Mã nhân viên</th><th style="min-width:170px">Loại tài khoản</th><th style="min-width:200px">Đơn vị</th><th style="min-width:160px">Chức danh</th></tr></thead>
        <tbody>${ms.map((u, i) => `<tr><td class="ord">${i + 1}</td><td class="c"><div class="nd-acts"><button type="button" class="nd-ic del" data-nd-mrm="${u.id}" title="Gỡ khỏi nhóm" aria-label="Gỡ khỏi nhóm">${SVG.del}</button></div></td>
          <td><div class="nd-name"><span class="nd-av">${esc(ini(u.name))}</span>${esc(u.name)}</div></td><td><button type="button" class="nd-code" data-go="qlnd/nguoi-dung/${u.id}">${esc(u.code)}</button></td>
          <td>${typeTag(u.type)}</td><td>${esc(unit(u.unit).name)}</td><td>${u.title ? esc(title(u.title).name) : '-'}</td></tr>`).join('') || empty(7)}</tbody></table></div></div>
    </div>`;
  }
  function memberDialog() {
    const d = S.form.d;
    const st = { type: 'ALL', kw: '', pick: new Set(), unit: null, title: null };
    const m = vModal({ title: 'Thêm thành viên', size: 'lg', body: '<div data-nd-mdlg></div>',
      actions: '<button type="button" class="vbtn secondary" data-close>Huỷ</button><button type="button" class="vbtn primary" data-nd-mdlg-ok disabled>Thêm</button>' });
    const box = m.el.querySelector('[data-nd-mdlg]'); const ok = m.el.querySelector('[data-nd-mdlg-ok]');
    let cand = [];
    const draw = (focus) => {
      const kw = norm(st.kw.trim());
      const units = st.unit ? new Set(desc(st.unit)) : null;
      cand = USERS.filter((u) => !d.members.includes(u.id) && (st.type === 'ALL' || u.type === st.type) && (!units || units.has(u.unit)) && (!st.title || (title(u.title) || {}).name === st.title) && (!kw || norm(u.name + ' ' + u.code).includes(kw)));
      const selU = USERS.filter((u) => st.pick.has(u.id));
      box.innerHTML = `<div style="display:flex;flex-direction:column;gap:12px">
        <div class="nd-muted">Nhóm vai trò: <b>${esc(d.name || 'Nhóm vai trò mới')}</b></div>
        <div class="nd-g3">${fld('Đơn vị', vSelect({ id: 'nd-m-unit', options: UNITS.map((u) => ({ value: u.id, label: u.parent ? unitPath(u.id) : u.name })), value: st.unit, placeholder: 'Tất cả đơn vị', clear: true, searchable: true, onChange: (v) => { st.unit = v; draw(); } }))}
          ${fld('Chức danh', vSelect({ id: 'nd-m-title', options: [...new Set(TITLES.map((t) => t.name))].map((n) => ({ value: n, label: n })), value: st.title, placeholder: 'Tất cả chức danh', clear: true, onChange: (v) => { st.title = v; draw(); } }))}
          ${fld('Loại tài khoản', vSelect({ id: 'nd-m-type', options: [{ value: 'ALL', label: 'Tất cả' }].concat(TYPE_OPTS), value: st.type, onChange: (v) => { st.type = v || 'ALL'; draw(); } }))}</div>
        <label class="vsearch h36" style="width:100%">${icon('search')}<input data-kw placeholder="Tìm kiếm theo Mã nhân viên, Họ và tên" value="${esc(st.kw)}"></label>
        <div class="nd-pick">${cand.length ? `<label style="background:#F0F1F2"><input type="checkbox" class="nd-cb" data-all ${cand.every((u) => st.pick.has(u.id)) ? 'checked' : ''}><span class="f"><b>Chọn tất cả (${cand.length})</b></span></label>` : ''}
          ${cand.map((u) => `<label><input type="checkbox" class="nd-cb" data-u="${u.id}" ${st.pick.has(u.id) ? 'checked' : ''}><span class="nd-av">${esc(ini(u.name))}</span><span class="f">${esc(u.name)}<div class="nd-muted">${esc(u.code)} · ${esc(unit(u.unit).name)}${u.title ? ' · ' + esc(title(u.title).name) : ''}</div></span>${typeTag(u.type)}</label>`).join('')
            || '<p class="nd-muted" style="padding:12px;margin:0">Không có người dùng phù hợp.</p>'}</div>
        ${selU.length ? `<div class="nd-muted">Đã chọn ${selU.length} · ${split(selU)}</div>` : ''}</div>`;
      ok.disabled = !selU.length; ok.textContent = selU.length ? `Thêm ${selU.length} thành viên` : 'Thêm';
      if (focus) { const i = box.querySelector('[data-kw]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    };
    box.addEventListener('input', (e) => { if (e.target.matches('[data-kw]')) { st.kw = e.target.value; draw(true); } });
    box.addEventListener('change', (e) => {
      const c = e.target.closest('[data-u]'); if (c) { if (c.checked) st.pick.add(+c.dataset.u); else st.pick.delete(+c.dataset.u); draw(); return; }
      if (e.target.matches('[data-all]')) { cand.forEach((u) => (e.target.checked ? st.pick.add(u.id) : st.pick.delete(u.id))); draw(); }
    });
    ok.onclick = () => { const selU = USERS.filter((u) => st.pick.has(u.id)); selU.forEach((u) => d.members.push(u.id)); m.close(); toast(`Đã thêm ${selU.length} thành viên (${split(selU)}). Bấm Lưu để áp dụng.`, 'info'); rerender(); };
    draw();
  }

  /* ================= SCR-ND-08 Quản lý đơn vị: cây tổ chức + danh sách người dùng theo đơn vị (02/12/2026: thay Danh sách chức danh) ================= */
  function unitPage() {
    // Theo: repo-web-iam /unit-management/list — khối phải đổi từ Danh sách chức danh sang Danh sách người dùng theo đơn vị
    const s = S.t; const kw = norm(s.kw.trim()); const u = unit(s.unit);
    const a = advA('t');
    const all = USERS.filter((x) => desc(s.unit).includes(x.unit) && (!kw || norm([x.name, x.code, x.user, x.email].join(' ')).includes(kw)) && userMatch(x, a)); const from = pg(s, all.length);
    const info = { scr: 'SCR-ND-08', name: 'Quản lý đơn vị',
      notes: ['Trái là <b>Cây tổ chức đơn vị</b> như dev (nút + thêm đơn vị gốc; nút ⋮ của đơn vị nội bộ: Thêm đơn vị con / Chỉnh sửa / Xoá). Nhánh Viettel High Tech đồng bộ từ SSO: không thêm / sửa / xoá.',
        'Đổi so với dev (02/12/2026): phải là <b>Danh sách người dùng theo đơn vị</b> đang chọn (gồm đơn vị con), thay cho Danh sách chức danh; bỏ Thêm mới / Chỉnh sửa / Xoá chức danh ở màn này.',
        'Bảng giống Danh sách người dùng, bỏ cột chọn, cột Thao tác và các nút (Thêm mới, Gán / Gỡ nhóm vai trò). Bấm mã nhân viên để mở form người dùng. Tìm kiếm nâng cao như Danh sách người dùng, bỏ Đơn vị (đã chọn trên cây).'],
      q: ['P-IAM-04'], src: 'repo-web-iam /unit-management/list' };
    const body = all.slice(from, from + s.size).map((x, i) => `<tr><td class="ord">${from + i + 1}</td>${userCells(x)}</tr>`).join('');
    return `<div class="pg">
      <div class="nd-split">
        <aside class="nd-tree"><div class="nd-tree-h"><h2>Cây tổ chức đơn vị</h2><button type="button" class="nd-plus" data-nd-uadd title="Thêm đơn vị gốc">${SVG.plus}Thêm đơn vị</button></div><div class="nd-tree-b">${tree(s, 'menu')}</div></aside>
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
          <div class="pg-head"><div class="l"><h1 class="pg-title">Danh sách người dùng theo đơn vị${infoBtn(info)}</h1></div></div>
          <section class="nd-card">
            <div class="nd-card-h"><h2>${esc(u ? u.name : '')}</h2>${s.adv ? '' : search('data-nd-tkw', s, 'Tìm kiếm theo Mã nhân viên, Họ và tên, Email')}${advBtn('t')}</div>
            ${s.adv ? advPanel('t') : ''}
            <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th>${USER_TH}</tr></thead>
              <tbody>${body || empty(13)}</tbody></table></div>
            ${pager('nd-unit-users', s, all.length)}
          </section></div></div></div>`;
  }
  function unitDialog(parentId, editId) {
    const ed = editId ? unit(editId) : null;
    let par = ed ? ed.parent : (parentId || null);
    /* Chỉ chọn đơn vị thuộc nhánh nội bộ (nhánh Viettel High Tech đồng bộ SSO, không thêm tay); khi sửa bỏ chính nó và đơn vị con. */
    const banned = ed ? new Set(desc(ed.id)) : new Set();
    const opts = UNITS.filter((u) => rootOf(u.id) === 'NB' && !banned.has(u.id)).map((u) => ({ value: u.id, label: u.parent ? unitPath(u.id) : u.name }));
    const m = vModal({ title: ed ? 'Chỉnh sửa đơn vị' : 'Thêm mới đơn vị', size: 'sm',
      body: `<div style="display:flex;flex-direction:column;gap:16px"><div data-par></div>
        ${fld('Tên đơn vị', `<input class="nd-in" data-n value="${esc(ed ? ed.name : '')}" placeholder="Nhập tên đơn vị" maxlength="255">`, true)}</div>`,
      actions: '<button type="button" class="vbtn secondary" data-close>Huỷ</button><button type="button" class="vbtn primary" data-ok>Lưu</button>' });
    const box = m.el.querySelector('[data-par]');
    const drawPar = () => {
      box.innerHTML = fld('Đơn vị cha', vSelect({ id: 'nd-unit-par', options: opts, value: par, placeholder: 'Chọn đơn vị cha', searchable: true, clear: true,
        onChange: (v) => { par = v || null; drawPar(); } }))
        + '<p class="nd-muted" style="margin:4px 0 0">Bỏ trống để tạo đơn vị gốc.</p>';
    };
    drawPar();
    m.el.querySelector('[data-ok]').onclick = () => {
      const n = m.el.querySelector('[data-n]').value.trim();
      if (!n) { toast('Vui lòng nhập Tên đơn vị', 'warn'); return; }
      if (ed) { ed.name = n; ed.parent = par; if (!par) ed.src = 'INTERNAL'; else delete ed.src; S.t.unit = ed.id; }
      else { const nid = 'NEW' + unitSeq++; UNITS.push(par ? { id: nid, name: n, parent: par } : { id: nid, name: n, parent: null, src: 'INTERNAL' }); S.t.unit = nid; }
      if (par) { let p = par; while (p) { S.t.open.add(p); p = (unit(p) || {}).parent; } }
      m.close(); toast(ed ? 'Cập nhật đơn vị thành công' : 'Thêm mới đơn vị thành công'); rerender();
    };
  }
  function unitMenu(btn, uid) {
    document.querySelectorAll('.nd-menu').forEach((x) => x.remove());
    const sso = rootOf(uid) === 'VHT';
    const el = document.createElement('div'); el.className = 'nd-menu';
    if (sso) return;
    el.innerHTML = '<button type="button" data-a="add">Thêm đơn vị con</button><button type="button" data-a="edit">Chỉnh sửa</button><button type="button" data-a="del" class="del">Xoá</button>';
    document.body.appendChild(el);
    const r = btn.getBoundingClientRect(); el.style.top = (r.bottom + 4) + 'px'; el.style.left = Math.min(r.left, window.innerWidth - 200) + 'px';
    el.onclick = (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return; el.remove();
      const a = b.dataset.a;
      if (a === 'add') unitDialog(uid);
      if (a === 'edit') unitDialog(null, uid);
      if (a === 'del') {
        if (kids(uid).length || TITLES.some((t) => t.unit === uid) || USERS.some((u) => u.unit === uid)) { toast('Không thể xoá đơn vị đang có đơn vị con, chức danh hoặc người dùng', 'warn'); return; }
        confirmDel('đơn vị', unit(uid).name, () => { UNITS.splice(UNITS.findIndex((x) => x.id === uid), 1); if (S.t.unit === uid) S.t.unit = 'KHSX'; });
      }
    };
    setTimeout(() => document.addEventListener('click', function off() { el.remove(); document.removeEventListener('click', off); }), 0);
  }

  /* ---------- Route ---------- */
  const base = { app: 'qlnd', product: PRODUCT, head: HEAD, menu: MENU };
  const RT = window.AppRoutes = window.AppRoutes || [];
  RT.push(Object.assign({ id: 'qlnd-entry', match: (r) => r === 'ph/he-iam' || r === 'qlnd',
    render: () => { setTimeout(() => location.replace('#/qlnd/nguoi-dung'), 0); return '<div class="pg"></div>'; } }, base));
  RT.push(Object.assign({ id: 'qlnd', match: (r) => r.startsWith('qlnd/'),
    active: (r) => r.split('/').slice(0, 2).join('/'),
    render: (r) => {
      const p = r.split('/');
      if (p[1] === 'vai-tro') return p[2] ? roleForm(p[2], p[2] === 'them-moi' || p[3] === 'sua' ? 'edit' : 'view') : roleList();
      if (p[1] === 'nhom-quyen') return p[2] ? groupForm(p[2]) : groupList();
      if (p[1] === 'don-vi') return unitPage();
      if (p[1] === 'nguoi-dung' && p[2]) return userForm(p[2]);
      return userList();
    } }, base));
  /* Rời form → bỏ bản nháp (mở lại form là đọc dữ liệu đã lưu). */
  window.addEventListener('hashchange', (e) => { if (S.form && e.oldURL !== e.newURL) S.form = null; });

  /* ---------- Sự kiện ---------- */
  const on = () => location.hash.startsWith('#/qlnd');
  const pagerClick = (t, id, st) => {
    if (!t.closest(`[data-pager="${id}"]`)) return false;
    let b;
    if ((b = t.closest('[data-pg]'))) st.page = +b.dataset.pg;
    else if (t.closest('[data-ps-open]')) st.psOpen = !st.psOpen;
    else if ((b = t.closest('[data-ps]'))) { st.size = +b.dataset.ps; st.page = 1; st.psOpen = false; } else return false;
    rerender(); return true;
  };
  const need = (d, keys) => { const miss = keys.find(([k]) => !String(d[k] || '').trim()); if (miss) { toast('Vui lòng nhập ' + miss[1], 'warn'); return false; } return true; };
  const clean = (d) => Object.keys(d.mods).forEach((k) => { if (!d.mods[k].length) delete d.mods[k]; });
  document.addEventListener('click', (e) => {
    if (!on()) return;
    const t = e.target; let b;
    if (pagerClick(t, 'nd-users', S.u) || pagerClick(t, 'nd-roles', S.r) || pagerClick(t, 'nd-groups', S.g) || pagerClick(t, 'nd-unit-users', S.t)) return;
    if ((b = t.closest('[data-nd-tg]'))) { const st = location.hash.includes('/don-vi') ? S.t : S.u; const id = b.dataset.ndTg; if (st.open.has(id)) st.open.delete(id); else st.open.add(id); rerender(); return; }
    if ((b = t.closest('[data-nd-tchk]'))) { const id = b.dataset.ndTchk; if (S.u.units.has(id)) S.u.units.delete(id); else S.u.units.add(id); S.u.page = 1; rerender(); return; }
    if ((b = t.closest('[data-nd-tsel]'))) { S.t.unit = b.dataset.ndTsel; S.t.page = 1; rerender(); return; }
    if ((b = t.closest('[data-nd-umenu]'))) { e.stopPropagation(); unitMenu(b, b.dataset.ndUmenu); return; }
    if (t.closest('[data-nd-uadd]')) { unitDialog(null); return; }
    if (t.closest('[data-nd-uclear]')) { S.u.units.clear(); rerender(); return; }
    if ((b = t.closest('[data-nd-assign]'))) { assignDialog(b.dataset.ndAssign); return; }
    if (t.closest('[data-nd-selclear]')) { S.u.sel.clear(); rerender(); return; }
    if ((b = t.closest('[data-nd-adv-tg]'))) { const k = b.dataset.ndAdvTg; const st = S[k]; advA(k); st.adv = !st.adv; st.ai = JSON.parse(JSON.stringify(st.a)); rerender(); return; }
    if ((b = t.closest('[data-nd-adv-reset]'))) { const k = b.dataset.ndAdvReset; S[k].a = advBlank(k); S[k].ai = advBlank(k); S[k].page = 1; rerender(); return; }
    if ((b = t.closest('[data-nd-adv-go]'))) { const k = b.dataset.ndAdvGo; S[k].a = JSON.parse(JSON.stringify(S[k].ai)); S[k].page = 1; if (k === 'u') S.u.sel.clear(); rerender(); return; }
    if (t.closest('[data-nd-pw]')) { toast('Mở hộp thoại Đổi mật khẩu', 'info'); return; }
    if ((b = t.closest('[data-nd-udel]'))) { const u = byId(b.dataset.ndUdel); confirmDel('người dùng', u.name, () => USERS.splice(USERS.indexOf(u), 1)); return; }
    if ((b = t.closest('[data-nd-rdel]'))) { const r = role(b.dataset.ndRdel); confirmDel('vai trò', r.name, () => ROLES.splice(ROLES.indexOf(r), 1)); return; }
    if ((b = t.closest('[data-nd-gdel]'))) {
      const g = grp(b.dataset.ndGdel);
      confirmDel('nhóm vai trò', g.name, () => { GROUPS.splice(GROUPS.indexOf(g), 1); USERS.forEach((u) => { u.groups = u.groups.filter((x) => x !== g.id); }); TITLES.forEach((x) => { x.groups = x.groups.filter((y) => y !== g.id); }); });
      return;
    }
    if ((b = t.closest('[data-nd-ffull]')) && S.form && !b.disabled) {
      const d = S.form.d; const f = b.dataset.ndFfull; const acts = (FEATURES[d.mod].find((x) => x[0] === f) || [0, []])[1]; const keys = acts.map((a) => f + ':' + a); const on = !b.classList.contains('on');
      d.perms = on ? [...new Set(d.perms.concat(keys))] : d.perms.filter((x) => !keys.includes(x)); rerender(); return;
    }
    if ((b = t.closest('[data-nd-rfull]')) && S.form && !b.disabled) {
      const d = S.form.d; const keys = FEATURES[d.mod].flatMap(([f, acts]) => acts.map((a) => f + ':' + a)); const on = !b.classList.contains('on');
      d.perms = on ? [...new Set(d.perms.concat(keys))] : d.perms.filter((x) => !keys.includes(x)); rerender(); return;
    }
    if (t.closest('[data-nd-gst]') && S.form) {
      const d = S.form.d; const g = grp(d.id); const off = d.st !== 'INACTIVE';
      window.Catalog.confirm(off
        ? { sev: 'warning', title: 'Vô hiệu nhóm vai trò', desc: `Bạn có chắc chắn muốn vô hiệu nhóm vai trò ${g.name} không? Việc vô hiệu nhóm vai trò sẽ dừng quyền của các user trong nhóm.`, hl: g.name, cancel: 'Không', ok: 'Có' }
        : { sev: 'info', title: 'Kích hoạt nhóm vai trò', desc: `Bạn có chắc chắn muốn kích hoạt nhóm vai trò ${g.name} không? Các user trong nhóm sẽ nhận lại quyền của nhóm.`, hl: g.name, cancel: 'Không', ok: 'Có' })
        .then((ok) => { if (!ok) return; d.st = g.st = off ? 'INACTIVE' : 'ACTIVE'; g.upd = 'khangpt2'; g.time = NOW; toast(off ? 'Vô hiệu nhóm vai trò thành công' : 'Kích hoạt nhóm vai trò thành công'); rerender(); });
      return;
    }
    if (t.closest('[data-nd-lock]') && S.form) { const d = S.form.d; d.st = d.st === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'; rerender(); return; }
    if (t.closest('[data-nd-full]') && S.form) { const d = S.form.d; d.full = !d.full; rerender(); return; }
    if ((b = t.closest('[data-nd-mod]')) && S.form && !b.disabled) { const d = S.form.d; const mid = b.dataset.ndMod; if (d.mods[mid] !== undefined) delete d.mods[mid]; else d.mods[mid] = []; rerender(); return; }
    if (t.closest('[data-nd-addmem]') && S.form) { memberDialog(); return; }
    if (t.closest('[data-nd-dsadd]') && S.form) { scopeDialog(null); return; }
    if ((b = t.closest('[data-nd-dsedit]')) && S.form) { scopeDialog(+b.dataset.ndDsedit); return; }
    if ((b = t.closest('[data-nd-dsdel]')) && S.form) { const i = +b.dataset.ndDsdel; const x = S.form.d.scopes[i]; confirmDel('phạm vi dữ liệu', `${modName(x.mod)} · dòng ${i + 1}`, () => S.form.d.scopes.splice(i, 1)); return; }
    if ((b = t.closest('[data-nd-rrm]')) && S.form) { const d = S.form.d; setDirect(d, directIds(d).filter((x) => x !== b.dataset.ndRrm)); rerender(); return; }
    if ((b = t.closest('[data-nd-mrm]')) && S.form) { const uid = +b.dataset.ndMrm; S.form.d.members = S.form.d.members.filter((x) => x !== uid); rerender(); return; }
    /* Lưu các form */
    if (t.closest('[data-nd-usave]') && S.form) {
      const d = S.form.d;
      if (d.type !== 'SSO' && !need(d, [['code', 'Mã nhân viên'], ['user', 'Tài khoản'], ['name', 'Họ và tên'], ['email', 'Email'], ['phone', 'Số điện thoại'], ['unit', 'Đơn vị'], ['title', 'Chức danh']])) return;
      if (d.id == null) { d.id = userSeq++; USERS.unshift(d); toast('Thêm mới người dùng thành công'); } else { Object.assign(byId(d.id), d); toast('Cập nhật người dùng thành công'); }
      go(listPath(d.type)); return;
    }
    if (t.closest('[data-nd-rsave]') && S.form) {
      const d = S.form.d; if (!need(d, [['code', 'Mã vai trò'], ['name', 'Tên vai trò'], ['mod', 'Phân hệ']])) return;
      d.upd = 'khangpt2';
      if (d.id == null) { d.id = 'r' + roleSeq++; ROLES.unshift(d); toast('Tạo vai trò thành công'); } else { Object.assign(role(d.id), d); toast('Cập nhật vai trò thành công'); }
      go('qlnd/vai-tro'); return;
    }
    if (t.closest('[data-nd-gsave]') && S.form) {
      const d = S.form.d; if (!need(d, [['code', 'Mã nhóm vai trò'], ['name', 'Tên nhóm vai trò']])) return;
      clean(d); d.upd = 'khangpt2'; d.time = NOW;
      const mem = d.members; delete d.members;
      const isNewG = d.id == null;
      if (isNewG) { d.id = 'g' + grpSeq++; GROUPS.push(d); } else Object.assign(grp(d.id), d);
      USERS.forEach((u) => { const inG = mem.includes(u.id); const has = u.groups.includes(d.id); if (inG && !has) u.groups.push(d.id); if (!inG && has) u.groups = u.groups.filter((x) => x !== d.id); });
      toast(`${isNewG ? 'Thêm mới' : 'Cập nhật'} nhóm vai trò thành công · ${mem.length} thành viên`);
      go('qlnd/nhom-quyen'); return;
    }
  });
  document.addEventListener('change', (e) => {
    if (!on()) return;
    const t = e.target;
    if (t.matches('[data-nd-unit]')) { const id = t.dataset.ndUnit; if (t.checked) S.u.units.add(id); else S.u.units.delete(id); S.u.page = 1; rerender(); return; }
    if (t.matches('[data-nd-sel]')) { const id = +t.dataset.ndSel; if (t.checked) S.u.sel.add(id); else S.u.sel.delete(id); rerender(); return; }
    if (t.matches('[data-nd-selall]')) { const all = userFiltered(); const from = (S.u.page - 1) * S.u.size; all.slice(from, from + S.u.size).forEach((u) => (t.checked ? S.u.sel.add(u.id) : S.u.sel.delete(u.id))); rerender(); return; }
    if (t.matches('[data-nd-perm]') && S.form) {
      const d = S.form.d; const k = t.dataset.ndPerm; if (t.checked) d.perms.push(k); else d.perms = d.perms.filter((x) => x !== k);
      const card = t.closest('[data-nd-fc]'); if (card) { const cbs = [...card.querySelectorAll('[data-nd-perm]')]; const n = cbs.filter((x) => x.checked).length; const sw = card.querySelector('[data-nd-ffull]'); sw.classList.toggle('on', n === cbs.length); sw.setAttribute('aria-checked', n === cbs.length); card.querySelector('.nd-fc-h small').textContent = n + '/' + cbs.length; }
      const fb = document.querySelector('[data-nd-rfull]'); if (fb) { const on = [...document.querySelectorAll('[data-nd-perm]')].every((x) => x.checked); fb.classList.toggle('on', on); fb.setAttribute('aria-checked', on); }
      return;
    }

  });
  document.addEventListener('input', (e) => {
    if (!on()) return;
    const t = e.target;
    if (t.matches('[data-nd-f]') && S.form) S.form.d[t.dataset.ndF] = t.value;
    if (t.matches('[data-nd-ukw]')) S.u.kwIn = t.value;
    if (t.matches('[data-nd-adv-f]')) { const [k, fk] = t.dataset.ndAdvF.split(':'); advA(k); S[k].ai[fk] = t.value; }
    if (t.matches('[data-nd-rkw]')) S.r.kwIn = t.value;
    if (t.matches('[data-nd-gkw]')) S.g.kwIn = t.value;
    if (t.matches('[data-nd-tkw]')) S.t.kwIn = t.value;
  });
  document.addEventListener('keydown', (e) => {
    if (!on() || e.key !== 'Enter') return;
    const t = e.target;
    const st = t.matches('[data-nd-ukw]') ? S.u : t.matches('[data-nd-rkw]') ? S.r : t.matches('[data-nd-gkw]') ? S.g : t.matches('[data-nd-tkw]') ? S.t : null;
    if (t.matches('[data-nd-adv-f]')) { const k = t.dataset.ndAdvF.split(':')[0]; S[k].a = JSON.parse(JSON.stringify(S[k].ai)); S[k].page = 1; rerender(); return; }
    if (st) { st.kw = st.kwIn; st.page = 1; rerender(); }
  });

  window.Qlnd = { USERS, GROUPS, ROLES, TITLES, UNITS };
})();
