/* Phân hệ Người dùng tập trung (IAM) — route #/iam/…, vào từ thẻ "Người dùng tập trung" ở Danh sách Phân hệ (#/ph/he-iam).
   Đề xuất 01/12/2026: gộp menu Người dùng SSO + Người dùng hệ thống; thêm Nhóm quyền đa phân hệ để gán quyền một lần.
   Hiện trạng khảo sát trên IAM dev (vht-iam-dev, 01/12/2026):
   - SSO và Người dùng hệ thống cùng bảng users, phân biệt userType (SSO / INTERNAL / LDAP); hai menu cùng gọi POST /iam-be/api/v1/users/search,
     khác tham số typeSearch=SSO hoặc typeSearch=INTERNAL&typeSearch=LDAP.
   - Form SSO chỉ sửa Học hàm/Học vị (academicTitle) và Lĩnh vực (field); Người dùng hệ thống sửa toàn bộ, có đổi mật khẩu.
   - Vai trò thuộc 1 module (6 module); vai trò của user chép từ cấu hình Chức danh theo đơn vị (title-management) khi lưu user.
   - Hai cây đơn vị: units/all-tree?type=VHT (SSO) và type=INTERNAL (Quản lý đơn vị).
   Dữ liệu mẫu, tên người hư cấu. Thay đổi giữ trong bộ nhớ trang (tải lại là về ban đầu). */
(function () {
  const D = window.D;
  const { esc, icon, infoBtn, toast, vModal } = window.UI;
  const ini = (n) => n.split(' ').slice(-2).map((w) => w[0]).join('').toUpperCase();

  /* ---------- Điểm chưa chốt của phân hệ ---------- */
  Object.assign(D.openPoints, {
    'P-IAM-01': { q: 'Giữ cơ chế quyền theo Chức danh song song với Nhóm quyền, hay chuyển hẳn sang Nhóm quyền?', src: 'IAM dev title-management; trao đổi 01/12/2026',
      def: 'GIẢ LẬP — giữ song song: quyền hiệu lực = Nhóm quyền ∪ Chức danh ∪ Vai trò gán lẻ', scr: 'SCR-IAM-03' },
    'P-IAM-02': { q: 'Thêm thành viên theo chức danh: chỉ thêm người đang giữ chức danh (một lần) hay tự động thêm người nhận chức danh sau này?', src: 'trao đổi 01/12/2026',
      def: 'GIẢ LẬP — thêm một lần, người dùng rà lại trước khi lưu', scr: 'SCR-IAM-05' },
    'P-IAM-03': { q: 'Mỗi phân hệ khai báo một "vai trò quản trị mặc định" để nhóm "Toàn bộ phân hệ" tự nhận khi có phân hệ mới?', src: 'trao đổi 01/12/2026',
      def: 'GIẢ LẬP — vai trò đầu danh sách của phân hệ là vai trò quản trị mặc định', scr: 'SCR-IAM-05' },
    'P-IAM-04': { q: 'Hai cây đơn vị (VHT từ SSO, INTERNAL tạo tay) có cần ánh xạ chức danh để cấu hình quyền một lần không?', src: 'IAM dev units/all-tree type=VHT, type=INTERNAL',
      def: 'GIẢ LẬP — thêm theo đơn vị / chức danh tìm trên cả hai cây', scr: 'SCR-IAM-07' },
  });

  /* ---------- Dữ liệu mẫu ---------- */
  const MODULES = [
    { id: 'IAM', name: 'Phân quyền & Xác thực', roles: ['Quản trị IAM', 'Quản lý người dùng', 'Xem nhật ký truy cập'] },
    { id: 'CAT', name: 'Danh mục dùng chung', roles: ['Quản trị danh mục', 'Cập nhật danh mục', 'Xem danh mục'] },
    { id: 'LOG', name: 'Quản lý log hệ thống', roles: ['Quản trị log', 'Xem log'] },
    { id: 'BPM', name: 'Quản trị quy trình', roles: ['Quản trị quy trình', 'Thiết kế quy trình', 'Xem giám sát tiến trình'] },
    { id: 'HR', name: 'Quản lý nhân công', roles: ['Toàn quyền nhân công', 'Cán bộ nhân sự', 'Xem bảng lương'] },
    { id: 'DTMS', name: 'Đầu tư mua sắm', roles: ['Toàn quyền ĐTMS', 'Chuyên viên mua sắm', 'Kiểm soát nội bộ (chỉ xem)'] },
    { id: 'QLSX', name: 'Quản lý sản xuất', roles: ['Quản trị QLSX', 'Quản lý sản xuất', 'Kế hoạch sản xuất', 'Xem báo cáo sản xuất'] },
  ];
  const modName = (id) => (MODULES.find((m) => m.id === id) || {}).name || id;
  const TYPE = { SSO: { l: 'SSO', c: 'blue' }, INTERNAL: { l: 'Nội bộ', c: 'red' }, LDAP: { l: 'LDAP', c: 'amber' } };
  const COUNTS = { SSO: 2401, INTERNAL: 279, LDAP: 7 };

  const GROUPS = [
    { id: 'NQ-001', name: 'Quản trị hệ thống', desc: 'Toàn quyền quản trị mọi phân hệ', all: true, map: {}, upd: '28/11/2026' },
    { id: 'NQ-002', name: 'QL sản xuất', desc: 'Cán bộ quản lý sản xuất các nhà máy', all: false,
      map: { QLSX: ['Quản lý sản xuất', 'Kế hoạch sản xuất'], CAT: ['Xem danh mục'], DTMS: ['Kiểm soát nội bộ (chỉ xem)'], BPM: ['Xem giám sát tiến trình'] }, upd: '30/11/2026' },
    { id: 'NQ-003', name: 'Chuyên viên mua sắm', desc: 'Thực hiện gói mua sắm, tra cứu danh mục', all: false,
      map: { DTMS: ['Chuyên viên mua sắm'], CAT: ['Xem danh mục'] }, upd: '20/11/2026' },
    { id: 'NQ-004', name: 'Kiểm soát nội bộ', desc: 'Xem dữ liệu các phân hệ phục vụ kiểm soát', all: false,
      map: { DTMS: ['Kiểm soát nội bộ (chỉ xem)'], QLSX: ['Xem báo cáo sản xuất'], LOG: ['Xem log'], HR: ['Xem bảng lương'] }, upd: '15/11/2026' },
  ];
  const adminMap = () => Object.fromEntries(MODULES.map((m) => [m.id, [m.roles[0]]]));
  GROUPS[0].map = adminMap();

  const USERS = [
    { id: 1, code: '490112', name: 'Nguyễn Văn Hùng', user: 'hungnv12', type: 'SSO', email: 'hungnv12@vht.example', phone: '0912 000 678', dept: 'Nhà máy M1 · Ban Giám đốc', pos: 'Giám đốc nhà máy', st: 'ACTIVE', groups: ['NQ-002'], direct: {}, rank: '', field: 'Cơ khí chế tạo', dob: '12/04/1978', sex: 'Nam' },
    { id: 2, code: '490387', name: 'Trần Thị Mai Anh', user: 'anhttm8', type: 'SSO', email: 'anhttm8@vht.example', phone: '0983 000 104', dept: 'Phòng Kế hoạch sản xuất', pos: 'Trưởng phòng', st: 'ACTIVE', groups: ['NQ-002'], direct: { HR: ['Xem bảng lương'] }, rank: 'Thạc sĩ', field: 'Quản lý sản xuất', dob: '03/09/1985', sex: 'Nữ' },
    { id: 3, code: '491005', name: 'Lê Quang Huy', user: 'huylq3', type: 'SSO', email: 'huylq3@vht.example', phone: '0868 000 221', dept: 'Phòng Kế hoạch sản xuất', pos: 'Kỹ sư kế hoạch', st: 'ACTIVE', groups: [], direct: {}, rank: '', field: '', dob: '21/11/1994', sex: 'Nam' },
    { id: 4, code: 'ADM001', name: 'Quản trị viên hệ thống', user: 'admin.vht', type: 'INTERNAL', email: 'admin@vht.example', phone: '', dept: 'Ban Công nghệ thông tin', pos: 'Quản trị hệ thống', st: 'ACTIVE', groups: ['NQ-001'], direct: {}, rank: '', field: '', dob: '', sex: '' },
    { id: 5, code: 'SX0021', name: 'Phạm Minh Tuấn', user: 'tuanpm.sx', type: 'INTERNAL', email: 'tuanpm.sx@vht.example', phone: '0934 000 012', dept: 'Xưởng lắp ráp X2', pos: 'Quản đốc', st: 'ACTIVE', groups: ['NQ-002'], direct: {}, rank: '', field: '', dob: '02/02/1982', sex: 'Nam' },
    { id: 6, code: 'SX0034', name: 'Đỗ Thu Hà', user: 'hadt.sx', type: 'INTERNAL', email: 'hadt.sx@vht.example', phone: '0977 000 455', dept: 'Xưởng lắp ráp X2', pos: 'Thống kê sản xuất', st: 'ACTIVE', groups: [], direct: { QLSX: ['Xem báo cáo sản xuất'] }, rank: '', field: '', dob: '18/07/1990', sex: 'Nữ' },
    { id: 7, code: '492230', name: 'Vũ Đức Long', user: 'longvd2', type: 'SSO', email: 'longvd2@vht.example', phone: '0396 000 870', dept: 'Phòng Đầu tư mua sắm', pos: 'Chuyên viên mua sắm', st: 'ACTIVE', groups: ['NQ-003'], direct: {}, rank: '', field: '', dob: '09/05/1991', sex: 'Nam' },
    { id: 8, code: 'LD0101', name: 'Hoàng Anh Đức', user: 'ducha.ldap', type: 'LDAP', email: 'ducha@vht.example', phone: '', dept: 'Ban Kiểm soát nội bộ', pos: 'Kiểm soát viên', st: 'ACTIVE', groups: ['NQ-004'], direct: {}, rank: '', field: '', dob: '', sex: 'Nam' },
    { id: 9, code: '493118', name: 'Bùi Thanh Tâm', user: 'tambt5', type: 'SSO', email: 'tambt5@vht.example', phone: '0901 000 660', dept: 'Ban Công nghệ thông tin', pos: 'Kỹ sư hệ thống', st: 'ACTIVE', groups: ['NQ-001'], direct: {}, rank: '', field: 'Công nghệ thông tin', dob: '27/01/1989', sex: 'Nam' },
    { id: 10, code: 'SX0050', name: 'Ngô Văn Khải', user: 'khainv.sx', type: 'INTERNAL', email: 'khainv.sx@vht.example', phone: '0915 000 908', dept: 'Nhà máy M2 · Phân xưởng cơ khí', pos: 'Quản đốc', st: 'INACTIVE', groups: [], direct: {}, rank: '', field: '', dob: '', sex: 'Nam' },
    { id: 11, code: '494402', name: 'Đặng Thị Lan Phương', user: 'phuongdtl7', type: 'SSO', email: 'phuongdtl7@vht.example', phone: '0838 000 117', dept: 'Nhà máy M2 · Ban Giám đốc', pos: 'Giám đốc nhà máy', st: 'ACTIVE', groups: [], direct: {}, rank: 'Tiến sĩ', field: 'Điện tử', dob: '14/08/1980', sex: 'Nữ' },
    { id: 12, code: '495013', name: 'Phan Văn Nam', user: 'nampv4', type: 'SSO', email: 'nampv4@vht.example', phone: '0868 000 331', dept: 'Phòng Đầu tư mua sắm', pos: 'Trưởng phòng', st: 'ACTIVE', groups: ['NQ-003', 'NQ-004'], direct: {}, rank: '', field: '', dob: '30/12/1983', sex: 'Nam' },
  ];
  /* Vai trò cấu hình theo Chức danh (Quản lý đơn vị → Chức danh), áp cho user mang chức danh đó. */
  const TITLE_ROLES = { 'Giám đốc nhà máy': { QLSX: ['Xem báo cáo sản xuất'] }, 'Trưởng phòng': { CAT: ['Xem danh mục'] } };

  /* ---------- Trạng thái màn ---------- */
  const S = { type: 'ALL', kw: '', kwInput: '', grpF: '', sel: new Set(), page: 1, size: 10, psOpen: false, uTab: 'info', gTab: 'cfg', draft: null };
  const byId = (id) => USERS.find((u) => String(u.id) === String(id));
  const grp = (id) => GROUPS.find((g) => g.id === id);
  const members = (gid) => USERS.filter((u) => u.groups.includes(gid));
  const grpMods = (g) => (g.all ? MODULES.map((m) => m.id) : Object.keys(g.map).filter((k) => (g.map[k] || []).length));
  const typeTag = (t) => `<span class="tag ${TYPE[t].c}">${TYPE[t].l}</span>`;
  const stTag = (s) => (s === 'ACTIVE' ? '<span class="tag green"><span class="dot"></span>Hoạt động</span>' : '<span class="tag"><span class="dot"></span>Đã khoá</span>');
  const split = (list) => {
    const c = { SSO: 0, INTERNAL: 0, LDAP: 0 };
    list.forEach((u) => { c[u.type] += 1; });
    return Object.keys(c).filter((k) => c[k]).map((k) => `${c[k]} ${TYPE[k].l}`).join(' · ') || '0';
  };
  const rerender = () => window.App.render();
  const go = (h) => { location.hash = '#/' + h; };

  /* ---------- Giao diện riêng của phân hệ (bổ sung app.css, tiền tố iam-) ---------- */
  if (!document.getElementById('iam-css')) {
    const st = document.createElement('style');
    st.id = 'iam-css';
    st.textContent = `
.iam-filter{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.iam-filter .sp{flex:1}
.iam-filter .vsearch{width:300px;max-width:100%}
.iam-bulk{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:10px 14px;border-radius:12px;background:#FFF0F3;border:1px solid #F6B3C0}
.iam-bulk b{color:#C40026}
.iam-who{display:flex;align-items:center;gap:10px;min-width:220px}
.iam-av{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;flex:none;font-size:12px;font-weight:600;background:#F0F1F2;color:#344054}
.iam-who .nm{font-weight:600;color:#EE0033;cursor:pointer;background:none;border:0;padding:0;text-align:left;font:inherit;font-weight:600}
.iam-who .nm:hover{text-decoration:underline}
.iam-who .sub{font-size:12px;color:#667085}
.iam-chips{display:flex;flex-wrap:wrap;gap:4px}
.iam-chip{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 8px;border-radius:6px;font-size:12px;font-weight:500;background:#FFF0F3;color:#C40026;white-space:nowrap}
.iam-chip.g{background:#F2F4F7;color:#344054}
.iam-chip button{border:0;background:none;color:inherit;padding:0;cursor:pointer;display:inline-flex}
.iam-chip button svg{width:12px;height:12px}
.iam-muted{color:#667085;font-size:12px}
.vtable tr.iam-sel td{background:#FFF7F9}
.iam-cb{width:16px;height:16px;accent-color:#EE0033;cursor:pointer}
.iam-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 24px}
.iam-grid .full{grid-column:1/-1}
.iam-lock{font-size:11px;font-weight:600;border-radius:6px;padding:0 6px;background:#EEF3FF;color:#1D4ED8;margin-left:6px}
.iam-new{font-size:11px;font-weight:600;border-radius:6px;padding:0 6px;background:#FFF0F3;color:#C40026;margin-left:6px}
.vctl[readonly]{background:#F5F5F7;color:#667085}
.iam-note{display:flex;gap:8px;align-items:flex-start;border-radius:12px;padding:10px 14px;font-size:13px;background:#EEF3FF;color:#1D4ED8}
.iam-note.warn{background:#FFF4E0;color:#B54708}
.iam-sec{font-size:16px;font-weight:600;margin:0}
.iam-src{font-size:11px;border-radius:6px;padding:1px 6px;white-space:nowrap;background:#FFF0F3;color:#C40026}
.iam-src.c{background:#E6F7EC;color:#067647}
.iam-src.d{background:#F2F4F7;color:#475467}
.iam-mx{border:1px solid #E2E2E5;border-radius:12px;overflow:hidden}
.iam-mx-r{display:grid;grid-template-columns:28px minmax(180px,240px) 1fr;gap:12px;align-items:center;padding:12px 14px;border-bottom:1px solid #E2E2E5}
.iam-mx-r:last-child{border-bottom:0}
.iam-mx-r.all{background:#FAFAFB}
.iam-mx-r.off .iam-rl{opacity:.4;pointer-events:none}
.iam-mx-r b{display:block}
.iam-rl{display:flex;flex-wrap:wrap;gap:6px}
.iam-rb{border:1px solid #D0D5DD;background:#fff;border-radius:14px;padding:3px 12px;font-size:13px;cursor:pointer}
.iam-rb.on{border-color:#EE0033;background:#FFF0F3;color:#C40026;font-weight:600}
.iam-rb:disabled{cursor:not-allowed}
.iam-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.iam-kpi{background:#fff;border-radius:16px;padding:16px}
.iam-kpi .v{font-size:24px;font-weight:700;font-variant-numeric:tabular-nums}
.iam-kpi .l{font-size:13px;color:#667085}
.iam-pick{max-height:320px;overflow:auto;border:1px solid #E2E2E5;border-radius:12px}
.iam-pick label{display:flex;gap:10px;align-items:center;padding:10px 12px;border-bottom:1px solid #E2E2E5;cursor:pointer}
.iam-pick label:last-child{border-bottom:0}
.iam-pick .f{flex:1;min-width:0}
.iam-opt{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-bottom:1px solid #E2E2E5;cursor:pointer}
.iam-opt:last-child{border-bottom:0}
.iam-opt .f{flex:1;min-width:0}
@media (max-width:900px){.iam-grid{grid-template-columns:minmax(0,1fr)}.iam-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.iam-mx-r{grid-template-columns:28px minmax(0,1fr)}.iam-mx-r .iam-rl{grid-column:1/-1}}`;
    document.head.appendChild(st);
  }

  /* ---------- Khung phân hệ: topbar + sidebar riêng (app.js đọc product / head / menu của route) ---------- */
  const PRODUCT = { code: 'IAM', name: 'Người dùng tập trung' };
  const HEAD = ['phan_he_iam', 'Người dùng tập trung'];
  const MENU = () => [
    { label: 'Người dùng', path: 'iam/nguoi-dung', icon: 'vai_tro_thuc_hien' },
    { label: 'Nhóm quyền', path: 'iam/nhom-quyen', icon: 'phan_he_iam' },
    { label: 'Quản lý vai trò', path: 'iam/vai-tro', icon: 'chuc_danh_khoa_hoc' },
    { label: 'Quản lý đơn vị', path: 'iam/don-vi', icon: 'view_flow' },
  ];

  /* ================= SCR-IAM-01 Danh sách người dùng (gộp SSO + hệ thống) ================= */
  function filtered() {
    const kw = (window.UI.norm || ((x) => x.toLowerCase()))(S.kw.trim());
    return USERS.filter((u) => (S.type === 'ALL' || u.type === S.type)
      && (!S.grpF || (S.grpF === '-' ? !u.groups.length : u.groups.includes(S.grpF)))
      && (!kw || (window.UI.norm ? window.UI.norm : (x) => x.toLowerCase())([u.name, u.code, u.user, u.email, u.dept, u.pos].join(' ')).includes(kw)));
  }
  function userList() {
    // Theo: IAM web (repo-web-iam) identification/users/sso/list (iam-sso-user-list) + users/system/list (iam-system-user-list) — gộp một màn
    const all = filtered();
    const pages = Math.max(1, Math.ceil(all.length / S.size));
    if (S.page > pages) S.page = pages;
    const from = (S.page - 1) * S.size;
    const rows = all.slice(from, from + S.size);
    const selU = USERS.filter((u) => S.sel.has(u.id));
    const total = COUNTS.SSO + COUNTS.INTERNAL + COUNTS.LDAP;
    const info = {
      scr: 'SCR-IAM-01', name: 'Danh sách người dùng',
      notes: [
        'Gộp 2 menu cũ <b>Người dùng SSO</b> và <b>Người dùng hệ thống</b>. Hiện trạng dev: hai loại đã chung bảng <code>users</code> (cột <code>userType</code> SSO / INTERNAL / LDAP), hai menu cùng gọi <code>POST /users/search</code> với <code>typeSearch</code> khác nhau → màn gộp chỉ cần gửi nhiều <code>typeSearch</code>, không đổi dữ liệu.',
        'Bộ lọc Loại (Tất cả / SSO / Nội bộ / LDAP) thay cho việc tách menu. Số lượng theo loại lấy từ dev 01/12/2026; danh sách bên dưới là dữ liệu mẫu.',
        'Chọn nhiều người dùng (trộn SSO, Nội bộ, LDAP) → <b>Gán nhóm quyền</b>: một thao tác cho cả hai nhóm người dùng.',
        'Thêm người dùng tách 2 lối, giữ nghiệp vụ cũ: Tạo tài khoản nội bộ (form đầy đủ như Người dùng hệ thống) và Thêm từ SSO / LDAP (tìm trong danh bạ, không nhập tay).',
      ],
      q: ['P-IAM-01'], src: 'repo-web-iam /identification/users/sso/list, /identification/users/system/list',
    };
    const seg = (k, l, n) => `<button type="button" class="seg ${S.type === k ? 'on' : ''}" data-iam-type="${k}">${l} <span class="iam-muted">${n.toLocaleString('vi-VN')}</span></button>`;
    const body = rows.map((u, i) => `<tr class="${S.sel.has(u.id) ? 'iam-sel' : ''}">
      <td class="c"><input type="checkbox" class="iam-cb" data-iam-sel="${u.id}" ${S.sel.has(u.id) ? 'checked' : ''} aria-label="Chọn ${esc(u.name)}"></td>
      <td class="ord">${from + i + 1}</td>
      <td><div class="iam-who"><span class="iam-av">${esc(ini(u.name))}</span><div><button type="button" class="nm" data-go="iam/nguoi-dung/${u.id}">${esc(u.name)}</button><div class="sub">${esc(u.code)} · ${esc(u.user)}</div></div></div></td>
      <td>${typeTag(u.type)}</td>
      <td><div>${esc(u.dept)}</div><div class="iam-muted">${esc(u.pos)}</div></td>
      <td><div class="iam-chips">${u.groups.map((g) => `<span class="iam-chip">${esc(grp(g).name)}</span>`).join('') || '<span class="iam-muted">Chưa gán</span>'}${Object.keys(u.direct).length ? '<span class="iam-chip g">+ vai trò lẻ</span>' : ''}</div></td>
      <td>${stTag(u.st)}</td>
      <td class="c"><button type="button" class="vbtn secondary sm" data-go="iam/nguoi-dung/${u.id}/phan-quyen">Phân quyền</button></td></tr>`).join('');
    const allOn = rows.length && rows.every((u) => S.sel.has(u.id));
    return `<div class="pg">
      <div class="pg-head"><div class="l"><h1 class="pg-title">Danh sách người dùng${infoBtn(info)}</h1></div>
        <div class="r"><button type="button" class="vbtn secondary" data-iam-addsso>${icon('add')} Thêm từ SSO / LDAP</button>
          <button type="button" class="vbtn primary" data-iam-addint>${icon('add')} Tạo tài khoản nội bộ</button></div></div>
      <div class="vcard">
        <div class="iam-filter">
          <div class="segs" role="tablist" aria-label="Loại người dùng">${seg('ALL', 'Tất cả', total)}${seg('SSO', 'SSO', COUNTS.SSO)}${seg('INTERNAL', 'Nội bộ', COUNTS.INTERNAL)}${seg('LDAP', 'LDAP', COUNTS.LDAP)}</div>
          <label class="vsearch h36">${icon('search')}<input data-iam-kw maxlength="255" placeholder="Tìm theo tên, mã nhân viên, tài khoản, email" value="${esc(S.kwInput)}"></label>
          <select class="input" data-iam-grpf aria-label="Lọc theo nhóm quyền" style="height:36px">
            <option value="">Nhóm quyền: Tất cả</option>${GROUPS.map((g) => `<option value="${g.id}" ${S.grpF === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}
            <option value="-" ${S.grpF === '-' ? 'selected' : ''}>Chưa có nhóm quyền</option></select>
        </div>
        ${selU.length ? `<div class="iam-bulk"><span>Đã chọn <b>${selU.length}</b> người dùng <span class="iam-muted">(${split(selU)})</span></span>
          <button type="button" class="vbtn primary sm" data-iam-assign="add">Gán nhóm quyền</button>
          <button type="button" class="vbtn secondary sm" data-iam-assign="remove">Gỡ nhóm quyền</button>
          <button type="button" class="vbtn secondary sm" data-iam-clear>Bỏ chọn</button></div>` : ''}
        <div class="vtable-vp"><table class="vtable"><thead><tr>
          <th class="c" style="width:44px"><input type="checkbox" class="iam-cb" data-iam-selall ${allOn ? 'checked' : ''} aria-label="Chọn tất cả"></th>
          <th class="ord">STT</th><th style="min-width:240px">Người dùng</th><th style="width:96px">Loại</th><th style="min-width:220px">Đơn vị · Chức danh</th>
          <th style="min-width:200px">Nhóm quyền</th><th style="width:130px">Trạng thái</th><th class="c" style="width:130px">Thao tác</th></tr></thead>
          <tbody>${body || '<tr><td class="vtable-empty" colspan="8"><img src="assets/empty-table.svg" alt="">Không có dữ liệu</td></tr>'}</tbody></table></div>
        ${window.UI.pager({ id: 'iam-users', total: all.length, page: S.page, size: S.size, open: S.psOpen, sizes: [10, 20, 50] })}
      </div></div>`;
  }

  /* ---------- SCR-IAM-02 Hộp thoại Gán / Gỡ nhóm quyền hàng loạt ---------- */
  function assignDialog(mode) {
    const selU = USERS.filter((u) => S.sel.has(u.id));
    const st = { mode, pick: new Set() };
    const rm = mode === 'remove';
    const m = vModal({ title: rm ? 'Gỡ nhóm quyền' : 'Gán nhóm quyền', size: 'md', body: '<div data-iam-dlg></div>',
      actions: `<button type="button" class="vbtn secondary" data-close>Huỷ</button><button type="button" class="vbtn primary" data-iam-dlg-ok disabled>${rm ? 'Gỡ nhóm quyền' : 'Gán nhóm quyền'}</button>` });
    const box = m.el.querySelector('[data-iam-dlg]');
    const ok = m.el.querySelector('[data-iam-dlg-ok]');
    const draw = () => {
      const mods = new Set([...st.pick].flatMap((id) => grpMods(grp(id))));
      box.innerHTML = `<div style="display:flex;flex-direction:column;gap:16px">
        <div><div class="iam-muted" style="margin-bottom:6px">Áp dụng cho <b>${selU.length}</b> người dùng · ${split(selU)}</div>
          <div class="iam-chips">${selU.slice(0, 8).map((u) => `<span class="iam-chip g">${esc(u.name)}</span>`).join('')}${selU.length > 8 ? `<span class="iam-muted">+${selU.length - 8}</span>` : ''}</div></div>
        ${rm ? '' : `<div class="vfield"><div class="lr"><label>Cách áp dụng</label></div><div class="segs">
          <button type="button" class="seg ${st.mode === 'add' ? 'on' : ''}" data-m="add">Thêm vào nhóm hiện có</button>
          <button type="button" class="seg ${st.mode === 'replace' ? 'on' : ''}" data-m="replace">Thay thế toàn bộ nhóm</button></div></div>`}
        <div class="vfield"><div class="lr"><label>Nhóm quyền</label><span class="req">*</span></div>
          <div class="iam-pick">${GROUPS.map((g) => `<label class="iam-opt"><input type="checkbox" class="iam-cb" data-g="${g.id}" ${st.pick.has(g.id) ? 'checked' : ''}>
            <span class="f"><b>${esc(g.name)}</b><div class="iam-muted">${g.all ? 'Toàn bộ phân hệ' : grpMods(g).map(modName).join(' · ')}</div></span>
            <span class="iam-muted">${members(g.id).length} thành viên</span></label>`).join('')}</div></div>
        ${st.pick.size ? `<div class="iam-note ${rm || st.mode === 'replace' ? 'warn' : ''}">${icon('info')}<span>${rm
    ? `Gỡ ${st.pick.size} nhóm quyền khỏi ${selU.length} người dùng. Vai trò gán lẻ và vai trò theo chức danh giữ nguyên.`
    : `Sau khi lưu, ${selU.length} người dùng có quyền trên <b>${mods.size} phân hệ</b>${st.mode === 'replace' ? '; các nhóm quyền đang có của họ bị thay thế' : ''}. Sửa nhóm quyền về sau sẽ áp dụng ngay cho mọi thành viên.`}</span></div>` : ''}</div>`;
      ok.disabled = !st.pick.size;
    };
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) { st.mode = b.dataset.m; draw(); } });
    box.addEventListener('change', (e) => { const c = e.target.closest('[data-g]'); if (c) { if (c.checked) st.pick.add(c.dataset.g); else st.pick.delete(c.dataset.g); draw(); } });
    ok.addEventListener('click', () => {
      const ids = [...st.pick];
      selU.forEach((u) => {
        if (rm) u.groups = u.groups.filter((x) => !ids.includes(x));
        else if (st.mode === 'replace') u.groups = ids.slice();
        else ids.forEach((x) => { if (!u.groups.includes(x)) u.groups.push(x); });
      });
      m.close();
      toast(`${rm ? 'Gỡ' : 'Gán'} nhóm quyền thành công cho ${selU.length} người dùng`);
      S.sel.clear();
      rerender();
    });
    draw();
  }

  /* ================= SCR-IAM-03 Chi tiết người dùng (form chung, tab Thông tin / Phân quyền) ================= */
  function effective(u) {
    const rows = {};
    const add = (mid, role, src) => { rows[mid] = rows[mid] || {}; (rows[mid][role] = rows[mid][role] || []).push(src); };
    u.groups.forEach((gid) => { const g = grp(gid); grpMods(g).forEach((mid) => (g.map[mid] || []).forEach((r) => add(mid, r, { k: '', t: 'Nhóm: ' + g.name }))); });
    const tr = TITLE_ROLES[u.pos];
    if (tr) Object.keys(tr).forEach((mid) => tr[mid].forEach((r) => add(mid, r, { k: 'c', t: 'Chức danh: ' + u.pos })));
    Object.keys(u.direct).forEach((mid) => u.direct[mid].forEach((r) => add(mid, r, { k: 'd', t: 'Gán lẻ' })));
    return rows;
  }
  function userDetail(id, tab) {
    // Theo: repo-web-iam iam-sso-user-edit / iam-sso-user-detail (SSO) + iam-system-user-create / iam-system-user-detail (Nội bộ) — một form chung
    const u = byId(id);
    if (!u) return userList();
    const ext = u.type !== 'INTERNAL';
    const srcName = u.type === 'LDAP' ? 'LDAP' : 'SSO';
    const info = {
      scr: 'SCR-IAM-03', name: 'Chi tiết người dùng',
      notes: [
        'Một form cho mọi loại người dùng; trường khoá theo <code>userType</code>, giữ đúng nghiệp vụ hiện tại trên dev: SSO / LDAP chỉ sửa <b>Học hàm / Học vị</b> và <b>Lĩnh vực</b> (payload <code>academicTitle</code>, <code>field</code>); Nội bộ sửa toàn bộ, có Đổi mật khẩu, Khoá / Mở khoá.',
        'Tab Phân quyền là nơi duy nhất xem và chỉnh quyền của 1 người dùng, dùng chung cho mọi loại. <b>Quyền hiệu lực</b> = Nhóm quyền ∪ Chức danh ∪ Vai trò gán lẻ, có nhãn nguồn.',
        'Đổi so với hiện trạng: vai trò không còn chép vào user khi lưu (roleIds), mà tính theo tham chiếu tới nhóm quyền / chức danh — sửa nhóm là cập nhật ngay.',
      ],
      q: ['P-IAM-01'], src: 'repo-web-iam /identification/users/sso/view/:id, /identification/users/system/…',
    };
    const fld = (label, v, edit, cls) => `<div class="vfield ${cls || ''}"><div class="lr"><label>${label}</label>${edit ? '' : `<span class="iam-lock">Nguồn ${srcName}</span>`}</div>
      <input class="vctl" value="${esc(v)}" ${edit ? '' : 'readonly'} aria-label="${label}"></div>`;
    const eff = effective(u);
    const infoTab = `<div class="vcard">
        ${ext ? `<div class="iam-note">${icon('info')}<span>Thông tin định danh đồng bộ từ ${srcName}. Muốn sửa họ tên, đơn vị, chức danh thì cập nhật ở hệ thống nguồn.</span></div>` : ''}
        <h2>Thông tin chung</h2>
        <div class="iam-grid">
          ${fld('Mã nhân viên', u.code, !ext)}${fld('Tên đăng nhập', u.user, !ext)}
          ${fld('Họ và tên', u.name, !ext)}${fld('Email', u.email, !ext)}
          ${fld('Số điện thoại', u.phone, !ext)}${fld('Giới tính', u.sex, !ext)}
          ${fld('Ngày sinh', u.dob, !ext)}${fld('Đơn vị', u.dept, !ext)}
          ${fld('Chức danh', u.pos, !ext)}${fld('Học hàm / Học vị', u.rank, true)}
          ${fld('Lĩnh vực', u.field, true)}
          ${ext ? '' : `<div class="vfield"><div class="lr"><label>Mật khẩu</label></div><div><button type="button" class="vbtn secondary" data-iam-pw>Đổi mật khẩu</button></div></div>`}
        </div></div>`;
    const permTab = `<div class="vcard">
        <h2>Nhóm quyền</h2>
        <div class="iam-chips">${u.groups.map((g) => `<span class="iam-chip">${esc(grp(g).name)}<button type="button" data-iam-ug-rm="${g}" aria-label="Gỡ ${esc(grp(g).name)}">${icon('x')}</button></span>`).join('') || '<span class="iam-muted">Chưa có nhóm quyền.</span>'}</div>
        <div><select class="input" data-iam-ug-add="${u.id}" aria-label="Thêm nhóm quyền"><option value="">+ Thêm nhóm quyền…</option>
          ${GROUPS.filter((g) => !u.groups.includes(g.id)).map((g) => `<option value="${g.id}">${esc(g.name)}</option>`).join('')}</select></div>
      </div>
      <div class="vcard">
        <h2>Vai trò gán lẻ</h2>
        <p class="msg">Dùng cho trường hợp ngoại lệ. Vai trò cần cho nhiều người nên đưa vào nhóm quyền.</p>
        <div class="iam-chips">${Object.keys(u.direct).flatMap((mid) => u.direct[mid].map((r) => `<span class="iam-chip g">${esc(modName(mid))}: ${esc(r)}</span>`)).join('') || '<span class="iam-muted">Không có.</span>'}</div>
      </div>
      <div class="vcard">
        <h2>Quyền hiệu lực</h2>
        <div class="vtable-vp"><table class="vtable"><thead><tr><th style="min-width:200px">Phân hệ</th><th style="min-width:200px">Vai trò</th><th style="min-width:220px">Nguồn</th></tr></thead><tbody>
        ${MODULES.filter((m) => eff[m.id]).map((m) => Object.keys(eff[m.id]).map((r, i, arr) => `<tr>${i === 0 ? `<td rowspan="${arr.length}"><b>${esc(m.name)}</b></td>` : ''}<td>${esc(r)}</td>
          <td><div class="iam-chips">${eff[m.id][r].map((s) => `<span class="iam-src ${s.k}">${esc(s.t)}</span>`).join('')}</div></td></tr>`).join('')).join('')
          || '<tr><td class="vtable-empty" colspan="3"><img src="assets/empty-table.svg" alt="">Người dùng chưa được cấp quyền</td></tr>'}
        </tbody></table></div>
        <p class="msg">Không có quyền trên: ${MODULES.filter((m) => !eff[m.id]).map((m) => esc(m.name)).join(', ') || '—'}</p>
      </div>`;
    return `<div class="pg">
      <div class="pg-head"><div class="l"><button type="button" class="vbtn icon ghost" data-go="iam/nguoi-dung" aria-label="Quay lại">←</button>
        <h1 class="pg-title">${esc(u.name)}${infoBtn(info)}</h1>${typeTag(u.type)}${stTag(u.st)}</div>
        <div class="r">${ext ? '' : `<button type="button" class="vbtn secondary" data-iam-lockbtn="${u.id}">${u.st === 'ACTIVE' ? 'Khoá tài khoản' : 'Mở khoá'}</button>`}
          <button type="button" class="vbtn primary" data-iam-save-user="${u.id}">Lưu</button></div></div>
      <div class="tabs in-card"><button type="button" class="tab ${tab === 'info' ? 'on' : ''}" data-go="iam/nguoi-dung/${u.id}">Thông tin</button>
        <button type="button" class="tab ${tab === 'perm' ? 'on' : ''}" data-go="iam/nguoi-dung/${u.id}/phan-quyen">Phân quyền <span class="n">${u.groups.length}</span></button></div>
      ${tab === 'perm' ? permTab : infoTab}
    </div>`;
  }

  /* ================= SCR-IAM-04 Danh sách nhóm quyền ================= */
  function groupList() {
    const info = {
      scr: 'SCR-IAM-04', name: 'Danh sách nhóm quyền',
      notes: [
        '<b>Nhóm quyền</b> (mới) gói nhiều vai trò của <b>nhiều phân hệ</b>. Gán 1 nhóm = có quyền trên mọi phân hệ trong nhóm, không phải gán lặp lại ở từng phân hệ.',
        'Thành viên của nhóm gồm cả người dùng SSO, Nội bộ, LDAP: gán nhóm "QL sản xuất" một lần cho cả hai loại người dùng.',
        'Vai trò theo từng phân hệ (Quản lý vai trò) giữ nguyên; nhóm quyền chỉ tham chiếu tới vai trò.',
        'Hiện trạng dev có 6 module; "Quản lý sản xuất" thêm vào danh sách phân hệ để thể hiện hệ sinh thái mở rộng.',
      ],
      q: ['P-IAM-03'], src: 'Chưa có trên IAM dev — khuôn danh sách theo iam-role-management',
    };
    const inGroup = new Set(GROUPS.flatMap((g) => members(g.id).map((u) => u.id))).size;
    return `<div class="pg">
      <div class="pg-head"><div class="l"><h1 class="pg-title">Danh sách nhóm quyền${infoBtn(info)}</h1></div>
        <div class="r"><button type="button" class="vbtn primary" data-iam-newgrp>${icon('add')} Thêm mới</button></div></div>
      <div class="iam-kpis">
        <div class="iam-kpi"><div class="v">${GROUPS.length}</div><div class="l">Nhóm quyền</div></div>
        <div class="iam-kpi"><div class="v">${MODULES.length}</div><div class="l">Phân hệ trong hệ sinh thái</div></div>
        <div class="iam-kpi"><div class="v">${inGroup}</div><div class="l">Người dùng thuộc ít nhất 1 nhóm</div></div>
        <div class="iam-kpi"><div class="v">${USERS.filter((u) => !u.groups.length).length}</div><div class="l">Người dùng chưa có nhóm</div></div>
      </div>
      <div class="vcard"><div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th style="width:100px">Mã</th><th style="min-width:240px">Tên nhóm quyền</th>
        <th style="min-width:280px">Phạm vi phân hệ</th><th style="min-width:180px">Thành viên</th><th style="width:120px">Cập nhật</th></tr></thead>
        <tbody>${GROUPS.map((g, i) => { const ms = members(g.id); return `<tr><td class="ord">${i + 1}</td><td>${g.id}</td>
          <td><div class="iam-who" style="min-width:0"><div><button type="button" class="nm" style="font-weight:600;color:#EE0033;background:none;border:0;padding:0;cursor:pointer" data-go="iam/nhom-quyen/${g.id}">${esc(g.name)}</button><div class="sub">${esc(g.desc)}</div></div></div></td>
          <td>${g.all ? '<span class="tag dark">Toàn bộ phân hệ</span>' : `<div class="iam-chips">${grpMods(g).map((id) => `<span class="iam-chip g">${esc(modName(id))}</span>`).join('')}</div>`}</td>
          <td><b>${ms.length}</b> <span class="iam-muted">${ms.length ? split(ms) : ''}</span></td><td>${g.upd}</td></tr>`; }).join('')}</tbody></table></div></div>
    </div>`;
  }

  /* ================= SCR-IAM-05 Chi tiết nhóm quyền (Cấu hình quyền / Thành viên) ================= */
  function groupDetail(id, tab) {
    const g = grp(id);
    if (!g) return groupList();
    if (!S.draft || S.draft.id !== g.id) S.draft = JSON.parse(JSON.stringify(g));
    const d = S.draft;
    const ms = members(g.id);
    const info = {
      scr: 'SCR-IAM-05', name: 'Chi tiết nhóm quyền',
      notes: [
        'Tab Cấu hình quyền: bảng phân hệ × vai trò — bật phân hệ, chọn 1 hoặc nhiều vai trò. Thay cho việc vào từng phân hệ gán riêng.',
        '<b>Áp dụng toàn bộ phân hệ</b> (dùng cho Quản trị hệ thống): mọi phân hệ, kể cả phân hệ thêm sau, tự cấp vai trò quản trị mặc định.',
        'Nhóm quyền là tham chiếu: lưu cấu hình là áp dụng ngay cho mọi thành viên, không phải gán lại.',
        'Tab Thành viên: thêm người dùng SSO, Nội bộ, LDAP trong cùng một lần; thêm nhanh theo đơn vị / chức danh.',
      ],
      q: ['P-IAM-02', 'P-IAM-03'], src: 'Chưa có trên IAM dev — khuôn form theo iam-role-management-form',
    };
    const cfg = `<div class="vcard">
        <div class="iam-grid">
          <div class="vfield"><div class="lr"><label for="iam-gname">Tên nhóm quyền</label><span class="req">*</span></div><input id="iam-gname" class="vctl" data-iam-gname value="${esc(d.name)}" maxlength="255"></div>
          <div class="vfield"><div class="lr"><label for="iam-gdesc">Mô tả</label></div><input id="iam-gdesc" class="vctl" data-iam-gdesc value="${esc(d.desc)}" maxlength="500"></div>
        </div>
        ${ms.length ? `<div class="iam-note">${icon('info')}<span>Thay đổi áp dụng ngay cho <b>${ms.length} thành viên</b> (${split(ms)}) sau khi lưu.</span></div>` : ''}
        <h2>Phân quyền theo phân hệ</h2>
        <div class="iam-mx">
          <div class="iam-mx-r all"><button type="button" class="vswitch ${d.all ? 'on' : ''}" role="switch" aria-checked="${d.all}" data-iam-allmods aria-label="Áp dụng toàn bộ phân hệ"><span></span></button>
            <div style="grid-column:2/-1"><b>Áp dụng toàn bộ phân hệ</b><span class="iam-muted">Cấp vai trò quản trị mặc định trên mọi phân hệ, kể cả phân hệ thêm sau</span></div></div>
          ${MODULES.map((m) => { const sel = d.map[m.id] || []; const on = d.all || sel.length > 0; return `<div class="iam-mx-r ${on ? '' : 'off'}">
            <input type="checkbox" class="iam-cb" data-iam-mod="${m.id}" ${on ? 'checked' : ''} ${d.all ? 'disabled' : ''} aria-label="Bật ${esc(m.name)}">
            <div><b>${esc(m.name)}</b><span class="iam-muted">${m.roles.length} vai trò</span></div>
            <div class="iam-rl">${m.roles.map((r, ri) => `<button type="button" class="iam-rb ${sel.includes(r) ? 'on' : ''}" data-iam-role="${m.id}" data-ri="${ri}" ${d.all ? 'disabled' : ''}>${esc(r)}</button>`).join('')}</div></div>`; }).join('')}
        </div></div>`;
    const mem = `<div class="vcard">
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th style="min-width:240px">Người dùng</th><th style="width:96px">Loại</th><th style="min-width:220px">Đơn vị · Chức danh</th><th style="width:130px">Trạng thái</th><th class="c" style="width:100px">Thao tác</th></tr></thead>
        <tbody>${ms.map((u, i) => `<tr><td class="ord">${i + 1}</td>
          <td><div class="iam-who"><span class="iam-av">${esc(ini(u.name))}</span><div><button type="button" class="nm" data-go="iam/nguoi-dung/${u.id}/phan-quyen">${esc(u.name)}</button><div class="sub">${esc(u.code)}</div></div></div></td>
          <td>${typeTag(u.type)}</td><td>${esc(u.dept)}<div class="iam-muted">${esc(u.pos)}</div></td><td>${stTag(u.st)}</td>
          <td class="c"><button type="button" class="vbtn secondary sm" data-iam-mrm="${u.id}">Gỡ</button></td></tr>`).join('')
          || '<tr><td class="vtable-empty" colspan="6"><img src="assets/empty-table.svg" alt="">Nhóm chưa có thành viên</td></tr>'}</tbody></table></div></div>`;
    return `<div class="pg">
      <div class="pg-head"><div class="l"><button type="button" class="vbtn icon ghost" data-iam-back aria-label="Quay lại">←</button>
        <h1 class="pg-title">${esc(d.name)}${infoBtn(info)}</h1><span class="iam-muted">${g.id} · ${ms.length} thành viên</span></div>
        <div class="r">${tab === 'mem' ? `<button type="button" class="vbtn primary" data-iam-addmem>${icon('add')} Thêm thành viên</button>`
    : '<button type="button" class="vbtn secondary" data-iam-gcancel>Huỷ thay đổi</button><button type="button" class="vbtn primary" data-iam-gsave>Lưu</button>'}</div></div>
      <div class="tabs in-card"><button type="button" class="tab ${tab === 'cfg' ? 'on' : ''}" data-go="iam/nhom-quyen/${g.id}">Cấu hình quyền</button>
        <button type="button" class="tab ${tab === 'mem' ? 'on' : ''}" data-go="iam/nhom-quyen/${g.id}/thanh-vien">Thành viên <span class="n">${ms.length}</span></button></div>
      ${tab === 'mem' ? mem : cfg}
    </div>`;
  }

  /* ---------- SCR-IAM-06 Hộp thoại Thêm thành viên ---------- */
  function memberDialog(gid) {
    const g = grp(gid);
    const st = { tab: 'user', type: 'ALL', kw: '', pick: new Set() };
    const m = vModal({ title: 'Thêm thành viên · ' + g.name, size: 'lg', body: '<div data-iam-mdlg></div>',
      actions: '<button type="button" class="vbtn secondary" data-close>Huỷ</button><button type="button" class="vbtn primary" data-iam-mdlg-ok disabled>Thêm</button>' });
    const box = m.el.querySelector('[data-iam-mdlg]');
    const ok = m.el.querySelector('[data-iam-mdlg-ok]');
    const titles = [...new Set(USERS.map((u) => u.pos))];
    const draw = (keepFocus) => {
      const n = window.UI.norm || ((x) => x.toLowerCase());
      const kw = n(st.kw.trim());
      const cand = USERS.filter((u) => !u.groups.includes(gid) && (st.type === 'ALL' || u.type === st.type) && (!kw || n([u.name, u.code, u.dept, u.pos].join(' ')).includes(kw)));
      const selU = USERS.filter((u) => st.pick.has(u.id));
      box.innerHTML = `<div style="display:flex;flex-direction:column;gap:16px">
        <div class="tabs in-card"><button type="button" class="tab ${st.tab === 'user' ? 'on' : ''}" data-t="user">Chọn người dùng</button><button type="button" class="tab ${st.tab === 'title' ? 'on' : ''}" data-t="title">Theo đơn vị / chức danh</button></div>
        ${st.tab === 'user' ? `<div class="iam-filter"><label class="vsearch h36">${icon('search')}<input data-kw placeholder="Tìm theo tên, mã, đơn vị" value="${esc(st.kw)}"></label>
          <div class="segs">${[['ALL', 'Tất cả'], ['SSO', 'SSO'], ['INTERNAL', 'Nội bộ'], ['LDAP', 'LDAP']].map(([k, l]) => `<button type="button" class="seg ${st.type === k ? 'on' : ''}" data-ty="${k}">${l}</button>`).join('')}</div></div>
          <div class="iam-pick">${cand.map((u) => `<label><input type="checkbox" class="iam-cb" data-u="${u.id}" ${st.pick.has(u.id) ? 'checked' : ''}><span class="f"><b>${esc(u.name)}</b><div class="iam-muted">${esc(u.code)} · ${esc(u.dept)} · ${esc(u.pos)}</div></span>${typeTag(u.type)}</label>`).join('')
            || '<p class="msg" style="padding:12px">Không còn người dùng phù hợp.</p>'}</div>`
    : `<div class="iam-grid"><div class="vfield"><div class="lr"><label>Đơn vị</label></div><select class="input"><option>Tất cả đơn vị</option><option>Nhà máy M1</option><option>Nhà máy M2</option><option>Phòng Kế hoạch sản xuất</option><option>Xưởng lắp ráp X2</option></select></div>
          <div class="vfield"><div class="lr"><label>Chức danh</label></div><select class="input" data-title><option value="">Chọn chức danh…</option>${titles.map((t) => `<option>${esc(t)}</option>`).join('')}</select></div></div>
          <div class="iam-note">${icon('info')}<span>Tìm người dùng thuộc đơn vị / chức danh đã chọn trên cả hai cây đơn vị (đồng bộ SSO và nội bộ), đánh dấu sẵn để bạn rà lại trước khi thêm.</span></div>`}
        ${selU.length ? `<div><div class="iam-muted" style="margin-bottom:6px">Đã chọn ${selU.length} · ${split(selU)}</div><div class="iam-chips">${selU.map((u) => `<span class="iam-chip g">${esc(u.name)}</span>`).join('')}</div></div>` : ''}
      </div>`;
      ok.disabled = !selU.length;
      ok.textContent = selU.length ? `Thêm ${selU.length} thành viên` : 'Thêm';
      if (keepFocus) { const i = box.querySelector('[data-kw]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    };
    box.addEventListener('click', (e) => {
      const t = e.target.closest('[data-t]'); if (t) { st.tab = t.dataset.t; draw(); return; }
      const y = e.target.closest('[data-ty]'); if (y) { st.type = y.dataset.ty; draw(); }
    });
    box.addEventListener('input', (e) => { if (e.target.matches('[data-kw]')) { st.kw = e.target.value; draw(true); } });
    box.addEventListener('change', (e) => {
      const c = e.target.closest('[data-u]');
      if (c) { if (c.checked) st.pick.add(+c.dataset.u); else st.pick.delete(+c.dataset.u); draw(); return; }
      if (e.target.matches('[data-title]') && e.target.value) { USERS.filter((u) => u.pos === e.target.value && !u.groups.includes(gid)).forEach((u) => st.pick.add(u.id)); draw(); }
    });
    ok.addEventListener('click', () => {
      const selU = USERS.filter((u) => st.pick.has(u.id));
      selU.forEach((u) => u.groups.push(gid));
      m.close();
      toast(`Thêm thành công ${selU.length} thành viên (${split(selU)})`);
      rerender();
    });
    draw();
  }

  /* ================= Quản lý vai trò / Quản lý đơn vị ================= */
  function rolePage() {
    const info = { scr: 'SCR-IAM-08', name: 'Quản lý vai trò',
      notes: ['Giữ nguyên màn hiện có trên IAM dev: vai trò thuộc 1 phân hệ, gắn danh sách quyền chức năng.', 'Bổ sung nhỏ: cột "Thuộc nhóm quyền" để biết vai trò đang được nhóm nào dùng.'],
      src: 'repo-web-iam /permission-management (iam-role-management)' };
    const rows = MODULES.flatMap((m) => m.roles.map((r) => ({ m, r, gs: GROUPS.filter((g) => (g.map[m.id] || []).includes(r)) })));
    return `<div class="pg"><div class="pg-head"><div class="l"><h1 class="pg-title">Quản lý vai trò${infoBtn(info)}</h1></div></div>
      <div class="vcard"><div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th style="min-width:200px">Phân hệ</th><th style="min-width:220px">Tên vai trò</th><th style="min-width:220px">Thuộc nhóm quyền <span class="iam-new">Mới</span></th></tr></thead>
      <tbody>${rows.map((x, i) => `<tr><td class="ord">${i + 1}</td><td>${esc(x.m.name)}</td><td>${esc(x.r)}</td><td><div class="iam-chips">${x.gs.map((g) => `<span class="iam-chip">${esc(g.name)}</span>`).join('') || '<span class="iam-muted">—</span>'}</div></td></tr>`).join('')}</tbody></table></div></div></div>`;
  }
  function unitPage() {
    // Theo: repo-web-iam /unit-management/title/:id (Chức danh theo đơn vị — iam-unit-management-title-editor)
    const info = { scr: 'SCR-IAM-07', name: 'Chức danh theo đơn vị',
      notes: ['Thêm ô <b>Nhóm quyền mặc định</b> cho chức danh, ngoài cách chọn vai trò theo từng phân hệ như hiện tại.',
        'Đổi từ "chép roleIds vào user khi lưu" sang tham chiếu: sửa chức danh là người dùng mang chức danh đó được cập nhật ngay.',
        'Hiện trạng dev: 2 cây đơn vị — VHT (đồng bộ SSO, 4.829 nút) và INTERNAL (tạo tay, 72 nút).'],
      q: ['P-IAM-04', 'P-IAM-01'], src: 'repo-web-iam /unit-management/title/:id' };
    const g = grp('NQ-002');
    return `<div class="pg"><div class="pg-head"><div class="l"><h1 class="pg-title">Chỉnh sửa chức danh${infoBtn(info)}</h1></div>
      <div class="r"><button type="button" class="vbtn secondary" data-go="iam/nguoi-dung">Huỷ</button><button type="button" class="vbtn primary" data-iam-titlesave>Lưu</button></div></div>
      <div class="vcard"><h2>Thông tin chức danh</h2><div class="iam-grid">
        <div class="vfield"><div class="lr"><label>Đơn vị</label></div><input class="vctl" value="Nhà máy M1 · Ban Giám đốc" readonly></div>
        <div class="vfield"><div class="lr"><label>Mã chức danh</label></div><input class="vctl" value="GD_NM" readonly></div>
        <div class="vfield full"><div class="lr"><label>Tên chức danh</label><span class="req">*</span></div><input class="vctl" value="Giám đốc nhà máy"></div>
      </div></div>
      <div class="vcard"><h2>Nhóm quyền mặc định <span class="iam-new">Mới</span></h2>
        <div class="iam-chips"><span class="iam-chip">${esc(g.name)}</span></div>
        <p class="msg">Người dùng mang chức danh này nhận quyền của nhóm: ${grpMods(g).map(modName).join(', ')}.</p></div>
      <div class="vcard"><h2>Vai trò bổ sung theo phân hệ</h2>
        <div class="iam-chips">${Object.keys(TITLE_ROLES['Giám đốc nhà máy']).map((mid) => TITLE_ROLES['Giám đốc nhà máy'][mid].map((r) => `<span class="iam-chip g">${esc(modName(mid))}: ${esc(r)}</span>`).join('')).join('')}</div></div>
    </div>`;
  }

  /* ---------- Route ---------- */
  const base = { app: 'iam', product: PRODUCT, head: HEAD, menu: MENU };
  const R = window.AppRoutes = window.AppRoutes || [];
  R.push(Object.assign({ id: 'iam-entry', match: (r) => r === 'ph/he-iam',
    render: () => { setTimeout(() => location.replace('#/iam/nguoi-dung'), 0); return '<div class="pg"></div>'; } }, base));
  R.push(Object.assign({ id: 'iam', match: (r) => r === 'iam' || r.startsWith('iam/'),
    active: (r) => r.split('/').slice(0, 2).join('/'),
    render: (r) => {
      const p = r.split('/');
      if (p[1] === 'nhom-quyen') return p[2] ? groupDetail(p[2], p[3] === 'thanh-vien' ? 'mem' : 'cfg') : groupList();
      if (p[1] === 'vai-tro') return rolePage();
      if (p[1] === 'don-vi') return unitPage();
      if (p[1] === 'nguoi-dung' && p[2]) return userDetail(p[2], p[3] === 'phan-quyen' ? 'perm' : 'info');
      return userList();
    } }, base));

  /* ---------- Sự kiện ---------- */
  const onIam = () => location.hash.startsWith('#/iam');
  document.addEventListener('click', (e) => {
    if (!onIam()) return;
    const t = e.target;
    let b;
    if ((b = t.closest('[data-iam-type]'))) { S.type = b.dataset.iamType; S.page = 1; rerender(); return; }
    if ((b = t.closest('[data-iam-assign]'))) { assignDialog(b.dataset.iamAssign); return; }
    if (t.closest('[data-iam-clear]')) { S.sel.clear(); rerender(); return; }
    if (t.closest('[data-iam-addint]')) { toast('Mở form Tạo tài khoản nội bộ'); return; }
    if (t.closest('[data-iam-addsso]')) { toast('Mở danh bạ SSO / LDAP để chọn người cần thêm'); return; }
    if (t.closest('[data-iam-pw]')) { toast('Mở hộp thoại Đổi mật khẩu'); return; }
    if ((b = t.closest('[data-iam-lockbtn]'))) { const u = byId(b.dataset.iamLockbtn); u.st = u.st === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'; toast(`${u.st === 'ACTIVE' ? 'Mở khoá' : 'Khoá'} tài khoản thành công`); rerender(); return; }
    if ((b = t.closest('[data-iam-save-user]'))) { toast('Cập nhật người dùng thành công'); return; }
    if ((b = t.closest('[data-iam-ug-rm]'))) { const u = byId(location.hash.split('/')[3]); u.groups = u.groups.filter((x) => x !== b.dataset.iamUgRm); rerender(); return; }
    if (t.closest('[data-iam-newgrp]')) {
      const id = 'NQ-' + String(GROUPS.length + 1).padStart(3, '0');
      GROUPS.push({ id, name: 'Nhóm quyền mới', desc: '', all: false, map: {}, upd: '01/12/2026' });
      S.draft = null; go('iam/nhom-quyen/' + id); return;
    }
    if (t.closest('[data-iam-back]')) { S.draft = null; go('iam/nhom-quyen'); return; }
    if (t.closest('[data-iam-allmods]')) { const d = S.draft; d.all = !d.all; if (d.all) d.map = adminMap(); rerender(); return; }
    if ((b = t.closest('[data-iam-role]'))) {
      const d = S.draft, mid = b.dataset.iamRole, r = MODULES.find((m) => m.id === mid).roles[+b.dataset.ri];
      const a = d.map[mid] || (d.map[mid] = []); const i = a.indexOf(r);
      if (i >= 0) a.splice(i, 1); else a.push(r);
      if (!a.length) delete d.map[mid];
      rerender(); return;
    }
    if (t.closest('[data-iam-gcancel]')) { S.draft = null; rerender(); return; }
    if (t.closest('[data-iam-gsave]')) {
      const d = S.draft;
      if (!d.name.trim()) { toast('Vui lòng nhập Tên nhóm quyền', 'warn'); return; }
      const i = GROUPS.findIndex((g) => g.id === d.id);
      d.upd = '01/12/2026';
      GROUPS[i] = JSON.parse(JSON.stringify(d));
      toast(`Cập nhật nhóm quyền thành công · áp dụng cho ${members(d.id).length} thành viên`);
      rerender(); return;
    }
    if (t.closest('[data-iam-addmem]')) { memberDialog(location.hash.split('/')[3]); return; }
    if ((b = t.closest('[data-iam-mrm]'))) { const gid = location.hash.split('/')[3]; const u = byId(b.dataset.iamMrm); u.groups = u.groups.filter((x) => x !== gid); toast('Gỡ thành viên thành công'); rerender(); return; }
    if (t.closest('[data-iam-titlesave]')) { toast('Cập nhật chức danh thành công'); return; }
    /* Phân trang (vht-paginator) của danh sách người dùng. */
    if (t.closest('[data-pager="iam-users"]')) {
      if ((b = t.closest('[data-pg]'))) { S.page = +b.dataset.pg; rerender(); return; }
      if (t.closest('[data-ps-open]')) { S.psOpen = !S.psOpen; rerender(); return; }
      if ((b = t.closest('[data-ps]'))) { S.size = +b.dataset.ps; S.page = 1; S.psOpen = false; rerender(); }
    }
  });
  document.addEventListener('change', (e) => {
    if (!onIam()) return;
    const t = e.target;
    if (t.matches('[data-iam-sel]')) { const id = +t.dataset.iamSel; if (t.checked) S.sel.add(id); else S.sel.delete(id); rerender(); return; }
    if (t.matches('[data-iam-selall]')) { const all = filtered(); const from = (S.page - 1) * S.size; all.slice(from, from + S.size).forEach((u) => (t.checked ? S.sel.add(u.id) : S.sel.delete(u.id))); rerender(); return; }
    if (t.matches('[data-iam-grpf]')) { S.grpF = t.value; S.page = 1; rerender(); return; }
    if (t.matches('[data-iam-ug-add]') && t.value) { const u = byId(t.dataset.iamUgAdd); u.groups.push(t.value); toast(`Đã thêm vào nhóm ${esc(grp(t.value).name)}`); rerender(); return; }
    if (t.matches('[data-iam-mod]')) {
      const d = S.draft, mid = t.dataset.iamMod;
      if (t.checked) d.map[mid] = [MODULES.find((m) => m.id === mid).roles.slice(-1)[0]]; else delete d.map[mid];
      rerender();
    }
  });
  document.addEventListener('input', (e) => {
    if (!onIam()) return;
    if (e.target.matches('[data-iam-gname]')) S.draft.name = e.target.value;
    if (e.target.matches('[data-iam-gdesc]')) S.draft.desc = e.target.value;
    if (e.target.matches('[data-iam-kw]')) S.kwInput = e.target.value;
  });
  document.addEventListener('keydown', (e) => {
    if (!onIam() || e.key !== 'Enter' || !e.target.matches('[data-iam-kw]')) return;
    S.kw = S.kwInput; S.page = 1; rerender();
  });

  window.Iam = { USERS, GROUPS, MODULES };
})();
