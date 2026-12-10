/* Phân hệ Quản lý sản xuất — Chuyển giao từ nghiên cứu sang sản xuất (T71 S3, D-121).
   SX-06 Hồ sơ chuyển giao: danh sách gói, chi tiết gói (danh sách hồ sơ theo danh mục của khối 27 / 20, thẩm định, tiến trình); luồng SX-BG chạy trên sx-flow.js.
   SX-07 Sản phẩm sẵn sàng sản xuất (Kho Release): chỉ xem, sản phẩm có phiên bản đã qua cổng chuyển giao.
   Chi tiết dự án: tab Hồ sơ chuyển giao (gói của sản phẩm · phiên bản dự án), tab Điều kiện 4M; dự án chỉ Bắt đầu sản xuất khi đủ cổng (4M đạt hết, gồm tiêu chí Kho Release).
   Route: #/sx/chuyen-giao, #/sx/chuyen-giao/<mã gói>, #/sx/san-pham. Thay đổi lưu localStorage (sx-proto-cg). */
(function () {
  const D = window.D, Flow = window.Flow;
  const { esc, icon, badge, toast, vModal, vSelect } = window.UI;
  const K = () => window.Thau.kit;
  /* Góp ý 26/11 mục 3: không hiện cột mã riêng — tên kèm mã (SxChung.nameCode), dự án hiện tên kèm mã. */
  const NC = (n, c, o) => window.SxChung.nameCode(n, c, o), PJ = (c) => window.SxChung.projCell(c);
  const head = (o) => window.Screens.head(o);
  const rerender = () => window.App.render();
  const F = () => window.SxFlow;
  const dmy = (s) => { if (!s) return ''; const [d, t] = String(s).split(' '); const [y, m, dd] = d.split('-'); return `${dd}/${m}/${y}${t ? ' ' + t : ''}`; };
  const nowStamp = () => `${D.sxToday} ${new Date().toTimeString().slice(0, 5)}`;
  const pid = () => Flow.state.persona;
  const isAdmin = () => D.allAccess(pid()) || pid() === 'qt';
  const pName = (id) => { const p = D.personas.find((x) => x.id === id); return p ? p.name : ''; };
  const KHOI = { K1: 'Khối 1', K2: 'Khối 2' };
  const NHOM = { I: 'I. Hồ sơ pháp lý', II: 'II. Sản phẩm và tài liệu kỹ thuật ngoại', III: 'III. Hồ sơ nghiên cứu, thiết kế', IV: 'IV. Hồ sơ công nghệ và điều kiện sản xuất' };

  /* ---------- Lưu thay đổi ---------- */
  const KEY = 'sx-proto-cg';
  /* m4x: điều kiện sản xuất người dùng thêm { [dự án]: [{ ik, iname, gk }] }; m4n: tên tiêu chí mặc định đã sửa { [dự án]: { [ik]: tên } } (T74 #97). */
  /* m4h: tiêu chí mặc định đã xoá khỏi dự án { [dự án]: [ik] } (góp ý 27/11 — Xoá được cả tiêu chí mặc định, trừ tiêu chí hệ thống tự đánh giá). */
  const blank = () => ({ pkgs: [], files: {}, need: {}, rel: {}, m4: {}, m4x: {}, m4n: {}, m4h: {}, started: {} });
  let U = blank();
  try { U = Object.assign(U, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* bỏ qua */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(U)); } catch (e) { /* bỏ qua */ } };

  /* ---------- Gói chuyển giao ---------- */
  const all = () => U.pkgs.concat(D.sxPackages);
  const byCode = (code) => { const g = all().find((x) => x.code === code); return g ? Object.assign({}, g, { name: `Gói chuyển giao ${g.product} ${g.version}` }) : null; };
  const prod = (code) => D.sxProducts.find((x) => x.code === code) || null;
  const caseOf = (g) => { const l = F().cases(g.code, 'SX-BG'); return l[l.length - 1] || null; };
  /* Danh sách hồ sơ của gói = danh mục hồ sơ chuyển giao (SX-13) theo khối, bản ghi đang hiệu lực. */
  function docs(g) {
    const rows = window.Catalog.rows('sx-ho-so-chuyen-giao').filter((r) => r.khoi === g.khoi && r.active !== false);
    const seedFile = (r) => (D.sxPackages.some((x) => x.code === g.code) && !(g.missing || []).includes(r.code) && r.buoc !== 4 ? `${r.code} ${r.name}.pdf` : null);
    const up = U.files[g.code] || {}, need = U.need[g.code] || [];
    /* (b) Q3: bắt buộc theo cột Bắt buộc của danh mục (Khối 1 = cột "x" của QT-TTSX-4A11 §5.2); biên bản bước 4 không tính khi gửi. */
    /* T74 #97: phiên bản + nguồn tài liệu — tệp có sẵn của gói mẫu coi là đồng bộ từ Quản lý hồ sơ KHCN (GIẢ LẬP P-271), tệp tải lên ở QLSX ghi nguồn tải lên. */
    return rows.map((r) => ({ code: r.code, name: r.name, nhom: r.nhom, req: r.bb !== 'N' && r.buoc !== 4, buoc: r.buoc, file: up[r.code] || seedFile(r), need: need.includes(r.code),
      ver: up[r.code] ? 'v1.1' : seedFile(r) ? 'v1.0' : '', src: up[r.code] ? 'Tải lên tại QLSX' : seedFile(r) ? 'Đồng bộ từ Quản lý hồ sơ KHCN' : '' }));
  }
  const reqDocs = (g) => docs(g).filter((d) => d.req);
  const lacking = (g) => reqDocs(g).filter((d) => !d.file || d.need);
  const docCount = (g) => { const r = reqDocs(g); return [r.length - lacking(g).length, r.length]; };
  /* Trạng thái gói theo hồ sơ luồng đang chạy. */
  function stOf(g) {
    const c = caseOf(g);
    if (!c) return ['Đang lập', 'default'];
    if (c.status === 'done') return ['Đã duyệt', 'success'];
    const s = c.tokens.map((t) => String(t.step));
    if (s.includes('3a') || s.includes('3b')) return ['Đang thẩm định', 'info'];
    if (s.includes('4')) return ['Đang lập biên bản', 'info'];
    return (U.need[g.code] || []).length ? ['Yêu cầu bổ sung', 'warning'] : ['Đang lập', 'default'];
  }
  /* R&D tải / thay hồ sơ khi gói đang ở bước 1 và việc giao cho mình. */
  const canUpload = (g) => { const c = caseOf(g); return !!c && c.tokens.some((t) => String(t.step) === '1' && (t.who === pid() || isAdmin())); };
  /* Phạm vi xem: vai Khối 1 / Khối 2 thấy gói của khối; Nhà máy không xem hồ sơ thiết kế (GIẢ LẬP P-241); Kinh doanh, QA, Quản trị thấy hết. */
  const SCOPE = { sxld: 'K1', sxpm: 'K1', sxsub: 'K1', sxrd: 'K1', sxk2: 'K2' };
  const visible = () => (pid() === 'sxnm' ? [] : all().filter((g) => !SCOPE[pid()] || SCOPE[pid()] === g.khoi || F().cases(g.code).some((c) => c.tokens.some((t) => t.who === pid()))));

  /* ---------- Kho sản phẩm sẵn sàng sản xuất ---------- */
  const relOf = (code) => { const p = prod(code); return U.rel[code] || (p && p.ready ? { date: p.rel || null, pkg: null, ver: p.version } : null); };
  const ready = (code) => !!relOf(code);

  /* ---------- Bộ chặn và bộ xử lý hành động của SX-BG (đăng ký vào bộ chạy chung) ---------- */
  Object.assign(F().GUARD, {
    'bg.full': (c) => {
      const l = lacking(byCode(c.obj));
      return l.length ? `Còn ${l.length} hồ sơ bắt buộc chưa tải lên hoặc cần bổ sung: ${l.slice(0, 3).map((d) => d.code).join(', ')}${l.length > 3 ? '…' : ''}. Bạn cần tải đủ hồ sơ trước khi gửi thẩm định.` : null;
    },
  });
  Object.assign(F().GUARD, {
    'nm.factory': (c) => { const p = window.SxDuAn.byCode(c.obj); return p && !p.factory ? 'Dự án chưa có Đơn vị sản xuất. Bạn cần cập nhật Đơn vị sản xuất trước khi bàn giao tài liệu.' : null; },
  });
  Object.assign(F().ACT, {
    'nm.start': (c) => window.SxDuAn.log(c.obj, 'Khởi tạo bàn giao tài liệu cho đơn vị sản xuất', c.code),
    'nm.send': (c) => window.SxDuAn.log(c.obj, 'Gửi checklist bàn giao tài liệu cho đơn vị sản xuất', `Lần ${c.vars.ckLan || 1}: ${(c.vars.ckTaiLieu || []).filter((x) => x.giao !== 'N').length} tài liệu`),
    'nm.done': (c) => {
      window.SxDuAn.addDoc(c.obj, [c.vars.ckFile || 'Checklist bàn giao tài liệu.xlsx', 'BGNM', `Lần ${c.vars.ckLan || 1}`, pid(), D.sxToday]);
      window.SxDuAn.log(c.obj, 'Hoàn thành bàn giao tài liệu cho đơn vị sản xuất', 'Lưu tài liệu lên VMMS'); // góp ý 27/11: điều kiện 4M MD2 do người dùng tự cập nhật
    },
    'bg.start': () => {},
    'bg.submit': (c) => { U.need[c.obj] = []; persist(); },
    /* Kết quả thẩm định theo từng nhánh (3a / 3b); yêu cầu bổ sung đánh dấu hồ sơ cần sửa ở danh sách hồ sơ của gói. */
    'bg.assess': (c, ch, x) => {
      const no = ch && ch[2] === 'no', v = x.values || {};
      c.vars.td = Object.assign({}, c.vars.td, { [x.step]: { kq: ch ? ch[0] : '', yk: v.tdYk || '', bs: no ? v.tdBoSung || [] : [], who: pid(), at: nowStamp() } });
      if (no) { U.need[c.obj] = [...new Set((U.need[c.obj] || []).concat(v.tdBoSung || []))]; persist(); }
    },
    /* Biên bản thống nhất (BM của QLSX + R&D) là hồ sơ cuối của danh mục (Khối 1: hồ sơ 27). */
    'bg.minutes': (c) => {
      const g = byCode(c.obj), d = docs(g).find((x) => x.buoc === 4);
      if (d) { U.files[g.code] = Object.assign({}, U.files[g.code], { [d.code]: c.vars.bbFile || 'Biên bản thống nhất.pdf' }); persist(); }
    },
    'bg.release': (c) => { const g = byCode(c.obj); U.rel[g.product] = { date: D.sxToday, pkg: g.code, ver: g.version }; persist(); },
  });

  /* ---------- SX-06 Danh sách gói chuyển giao ---------- */
  const href = (g) => 'sx/chuyen-giao/' + encodeURIComponent(g.code);
  const projectsOf = (g) => window.SxDuAn.all().filter((p) => p.product === g.product && p.version === g.version);
  const canCreate = () => isAdmin() || D.roleOf(pid()) === 'R-SX-RD';
  function list() {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/task-management/task-management.component.html (gói chuyển giao = đối tượng cha của hồ sơ SX-BG)
    const k = K();
    const info = {
      scr: 'SX-06', name: 'Danh sách gói chuyển giao', uc: 'SX-KS-K2 §4.1 (cổng chuyển giao R&D → sản xuất); SX-KS-K1 §4 Bảng 10; CDS-BT-03COP COP2 A04',
      notes: [
        'Chuyển giao R&D → sản xuất là <b>đầu vào của quy trình</b> QT-TTSX-4A11 (§5.2 mục 27): dự án sản xuất chỉ lập được cho sản phẩm đã qua cổng này (P-263).',
        'Gói chuyển giao theo <b>sản phẩm · phiên bản</b>: R&D tải hồ sơ theo <b>Danh mục hồ sơ chuyển giao</b> của khối (Khối 1: 27 hạng mục, 14 bắt buộc theo QT §5.2; Khối 2: 20 — danh mục SX-13), gửi thẩm định; Quản lý sản xuất và Đảm bảo chất lượng thẩm định song song (GIẢ LẬP P-247); đạt thì lập biên bản thống nhất, sản phẩm vào Kho sản phẩm sẵn sàng sản xuất.',
        'Cột Hồ sơ = số hồ sơ bắt buộc đã tải / tổng (biên bản thống nhất lập ở bước 4, không tính khi gửi). Không có cột Thao tác: mở chi tiết bằng mã.',
        'Nhà máy không xem gói chuyển giao (hồ sơ thiết kế, GIẢ LẬP P-241).',
      ],
      q: ['P-238', 'P-239', 'P-247'], src: 'task-management/task-management.component · /task-management',
    };
    const ST = ['Đang lập', 'Yêu cầu bổ sung', 'Đang thẩm định', 'Đang lập biên bản', 'Đã duyệt'];
    return k.listPage({
      id: 'sxcg', exp: 'Danh sach goi chuyen giao', title: 'Danh sách gói chuyển giao', ph: 'Tìm kiếm theo mã gói, sản phẩm', info,
      right: '', /* Góp ý 26/11 mục 6: bỏ Thêm mới — gói chuyển giao lập / đồng bộ từ phía nghiên cứu (R&D), không thêm ở menu Sản xuất. */
      rows: () => visible().map((g) => { const x = byCode(g.code), [a, b] = docCount(x); return Object.assign(x, { st: stOf(x), du: a, tong: b, used: projectsOf(x).map((p) => p.code).join(', ') }); }),
      kwText: (g) => `${g.code} ${g.product} ${g.version}`,
      empty: () => ({ code: '', product: '', khoi: null, st: [] }),
      match: (g, f) => k.has(f.code, g.code) && k.has(f.product, g.product) && (!f.khoi || g.khoi === f.khoi) && k.inSet(f.st, g.st[0]),
      adv: (txt, sel) => `${txt('code', 'Mã gói')}${txt('product', 'Sản phẩm')}
        ${sel('khoi', 'Khối', { searchable: false, options: Object.entries(KHOI).map(([value, label]) => ({ value, label })) })}
        ${sel('st', 'Trạng thái', { multi: true, searchable: false, options: ST.map((x) => ({ value: x, label: x })) })}`,
      cols: [['Trạng thái', 170, 'c'], ['Gói chuyển giao', 320], ['Phiên bản', 150], ['Khối', 90], ['Hồ sơ', 100, 'c'], ['Cán bộ R&D', 180], ['Ngày tạo', 120], ['Dự án sử dụng', 200]],
      href,
      cell: (g) => `<td class="c">${badge(...g.st)}</td><td>${NC((prod(g.product) || {}).name || g.product, g.code, { go: href(g), tip: 'Xem chi tiết hồ sơ chuyển giao' })}</td>
        <td>${esc(g.version)}</td><td>${esc(KHOI[g.khoi])}</td><td class="c num">${g.du} / ${g.tong}</td><td>${k.clamp(pName(g.rd))}</td><td class="num">${esc(dmy(g.created))}</td><td>${g.used ? k.clamp(g.used) : k.dash}</td>`,
    });
  }
  /* Thêm mới gói: chọn sản phẩm · phiên bản chưa có trong Kho, chưa có gói đang lập → tạo gói + khởi tạo hồ sơ SX-BG, mở việc bước 1. */
  function createDlg() {
    const opts = D.sxProducts.filter((p) => !ready(p.code) && !all().some((g) => g.product === p.code && g.version === p.version))
      .map((p) => ({ value: p.code, label: `${p.code} — ${p.name} (${p.version}) · ${KHOI[p.khoi]}` }));
    let val = null;
    const m = vModal({ title: 'Thêm mới gói chuyển giao', size: 'md',
      body: `<div class="vfield" data-cg-new-f><div class="lr"><label>Sản phẩm · phiên bản <span class="req">*</span></label></div><div data-cg-new-sel></div><div class="msg" data-cg-new-err></div></div>
        <p class="cap">Danh sách hồ sơ của gói lấy theo Danh mục hồ sơ chuyển giao của khối sản phẩm.</p>`,
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-cg-new-ok>Lưu</button>' });
    const host = m.el.querySelector('[data-cg-new-sel]');
    const draw = () => { host.innerHTML = vSelect({ id: 'sxcg-new-prod', value: val, searchable: true, placeholder: opts.length ? 'Chọn sản phẩm · phiên bản' : 'Không còn sản phẩm chưa chuyển giao', options: opts, onChange: (v) => { val = v; draw(); } }); };
    draw();
    m.el.querySelector('[data-cg-new-ok]').onclick = () => {
      if (!val) { m.el.querySelector('[data-cg-new-f]').classList.add('invalid'); m.el.querySelector('[data-cg-new-err]').textContent = 'Bạn cần chọn Sản phẩm · phiên bản.'; return; }
      const p = prod(val), n = all().filter((g) => g.product === p.code).length + 1;
      const g = { code: `GCG-${p.code}-${String(n).padStart(2, '0')}`, product: p.code, version: p.version, khoi: p.khoi, rd: pid() === 'admin' || pid() === 'qt' ? 'sxrd' : pid(), pm: p.khoi === 'K1' ? 'sxpm' : 'sxk2', created: D.sxToday };
      U.pkgs.unshift(g); persist();
      const c = F().start('SX-BG', g.code);
      m.close(); toast('<b>Thành công</b><br>Thêm mới thành công!');
      location.hash = `#/sx/viec/${encodeURIComponent(c.code)}/${c.tokens[0].id}`;
    };
  }

  /* ---------- SX-06 Chi tiết gói (cũng là thân màn xử lý việc của SX-BG) ---------- */
  const tabKey = (code) => 'cg:' + code;
  /* Bảng có phân trang (bộ phân trang chung của kit — trạng thái trang ở kit.LST, sự kiện bấm do thau.js xử lý). */
  function paged(k, id, cols, rows, cell) {
    const L = k.LST[id] || (k.LST[id] = { page: 1, size: 10, psOpen: false });
    const pages = Math.max(1, Math.ceil(rows.length / L.size)); if (L.page > pages) L.page = pages;
    const off = (L.page - 1) * L.size;
    return k.table(cols, rows.slice(off, off + L.size), cell).replace(/<td class="ord">(\d+)<\/td>/g, (m, n) => `<td class="ord">${Number(n) + off}</td>`)
      + window.UI.pager({ id, total: rows.length, page: L.page, size: L.size, open: L.psOpen });
  }
  function docTable(g, editable, link) {
    const k = K(), rows = docs(g);
    const st = (d) => (d.need ? badge('Cần bổ sung', 'warning') : d.file ? badge('Đã tải lên', 'success') : d.buoc === 4 ? badge('Lập ở bước 4', 'default') : d.req ? badge('Chưa tải lên', 'error') : badge('Không bắt buộc', 'default'));
    /* T74 #97: thêm Phiên bản, Nguồn; ở tab dự án (link) mã hồ sơ mở chi tiết gói chuyển giao (SX-06). */
    return paged(k, `sx-cg-doc:${g.code}:${link ? 'p' : 'd'}`, (editable ? [['Thao tác', 100, 'c']] : []).concat([['Hồ sơ', 380], ['Nhóm', 180], ['Bắt buộc', 90, 'c'], ['Tệp', 220], ['Phiên bản', 90], ['Nguồn', 210], ['Trạng thái', 130, 'c']]), rows,
      (d) => `${editable ? window.SxChung.acts(d.buoc !== 4 ? window.SxChung.upIcon(d.file ? 'Tải lại tệp' : 'Tải file lên', `data-cg-up="${esc(g.code)}|${esc(d.code)}"`) : '') : ''}<td>${NC(d.name, d.code, link ? { go: link, tip: 'Xem chi tiết tài liệu ở Hồ sơ chuyển giao' } : {})}</td><td>${k.clamp(NHOM[d.nhom] || d.nhom)}</td><td class="c">${d.req || d.buoc === 4 ? 'Có' : 'Không'}</td><td>${d.file ? k.clamp(d.file) : k.dash}</td>
        <td>${d.ver ? esc(d.ver) : k.dash}</td><td>${d.src ? k.clamp(d.src) : k.dash}</td><td class="c">${st(d)}</td>`);
  }
  function detail(code, opt) {
    // Theo: task-create (mode detail) + app-tabs (@khcn-core/ui); danh sách hồ sơ theo card Danh sách tài liệu (profile-detail)
    const o = opt || {}, k = K(), g = byCode(code);
    if (!g || !visible().some((x) => x.code === code)) {
      return `<div class="pg">${head({ title: o.title || 'Xem chi tiết gói chuyển giao', back: o.back || 'sx/chuyen-giao', lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy gói chuyển giao hoặc bạn không có quyền xem.')}</div>`;
    }
    const c = caseOf(g), [du, tong] = docCount(g), edit = canUpload(g), p = prod(g.product) || {};
    const info = {
      scr: 'SX-06', name: 'Chi tiết gói chuyển giao', uc: 'SX-KS-K2 §4.1; SX-KS-K1 §4 Bảng 10',
      notes: [
        'Khuôn task-create (mode detail) + app-tabs; màn xử lý việc của luồng chuyển giao dùng chính thân màn này + thanh trạng thái (my-task-detail).',
        '<b>Hồ sơ chuyển giao</b>: dòng theo Danh mục hồ sơ chuyển giao của khối (cấu hình SX-13, cột Bắt buộc); R&D tải tệp ở bước 1, hồ sơ không bắt buộc tải được nhưng không chặn gửi. Nút <b>Gửi thẩm định</b> bị chặn khi còn hồ sơ bắt buộc chưa tải hoặc đang "Cần bổ sung" (bộ chặn bg.full — điều kiện ở bộ xử lý hành động, không ở giao diện).',
        '<b>Thẩm định</b>: Quản lý sản xuất và Đảm bảo chất lượng song song; một bên Yêu cầu bổ sung (chọn hồ sơ cần sửa) thì huỷ bên còn lại, gói về R&D (GIẢ LẬP P-247). Đạt cả hai → Quản lý sản xuất lập biên bản thống nhất → hệ thống ghi Kho sản phẩm sẵn sàng sản xuất.',
        '12 tên hồ sơ Khối 2 GIẢ LẬP (P-239).',
      ],
      q: ['P-238', 'P-239', 'P-247', 'P-258'], src: 'task-management/components/task-create (mode detail) · @khcn-core/ui app-tabs · profile-detail (Danh sách tài liệu)',
    };
    const alert = edit && lacking(g).length ? `<div class="hd-alerts"><div class="hd-alert warning">${icon('info')}<span>Còn ${lacking(g).length} hồ sơ bắt buộc chưa tải lên hoặc cần bổ sung.</span></div></div>` : '';
    const tInfo = () => k.card('Thông tin chung', `<div class="ginfo c3">
        ${k.kv('Mã gói', esc(g.code))}${k.kv('Sản phẩm', esc(`${g.product} — ${p.name || ''}`))}${k.kv('Phiên bản', esc(g.version))}
        ${k.kv('Trạng thái', badge(...stOf(g)))}${k.kv('Khối', esc(KHOI[g.khoi]))}${k.kv('Hồ sơ bắt buộc', `${du} / ${tong}`)}
        ${k.kv('Cán bộ R&D', esc(pName(g.rd)))}${k.kv('Quản lý sản xuất thẩm định', esc(pName(g.pm)))}${k.kv('Ngày tạo', esc(dmy(g.created)))}
        ${k.kv('Dự án sử dụng', projectsOf(g).map((x) => `<a class="link" data-go="sx/du-an/${encodeURIComponent(x.code)}">${esc(x.code)}</a>`).join(', ') || null, 'span3')}</div>`);
    const tHs = () => `<section class="vcard pad24" data-cg-docs><div class="vcard-h"><h3>Danh sách hồ sơ chuyển giao</h3><span class="cap">${du} / ${tong} hồ sơ bắt buộc</span></div>${docTable(g, edit)}</section>`;
    const tTd = () => {
      const td = (c && c.vars.td) || {}, v = (c && c.vars) || {};
      const row = (key, label) => { const x = td[key]; return [label, x]; };
      const rows = [row('3a', 'Quản lý sản xuất'), row('3b', 'Đảm bảo chất lượng')];
      return `<div data-cg-td>${k.card('Kết quả thẩm định', window.SxChung.table([['Đơn vị thẩm định', 200], ['Người thẩm định', 200], ['Kết quả', 160, 'c'], ['Ý kiến', 360], ['Hồ sơ cần bổ sung', 240], ['Thời gian', 150]], rows,
        ([l, x]) => `<td>${esc(l)}</td><td>${x ? k.clamp(pName(x.who)) : k.dash}</td><td class="c">${x ? badge(x.kq, x.bs.length ? 'warning' : 'success') : badge('Chưa thẩm định', 'default')}</td>
          <td>${x && x.yk ? k.clamp(x.yk) : k.dash}</td><td>${x && x.bs.length ? k.clamp(x.bs.join(', ')) : k.dash}</td><td class="num">${x ? esc(dmy(x.at)) : k.dash}</td>`))}
        ${k.card('Biên bản thống nhất thành phần đủ điều kiện sản xuất', v.bbSo ? `<div class="ginfo c3">${k.kv('Số biên bản', esc(v.bbSo))}${k.kv('Ngày lập', esc(v.bbNgay || ''))}${k.kv('Tệp', esc(v.bbFile || ''))}
          ${k.kv('Thành phần đủ điều kiện sản xuất', esc(v.bbThanhPhan || ''), 'span3')}</div>` : '<p class="faint">Chưa lập biên bản.</p>')}</div>`;
    };
    const tTt = () => { if (!c) return k.card('Tiến trình', '<p class="faint">Chưa khởi tạo hồ sơ.</p>'); const pr = F().progress(c); return k.card('Hồ sơ chuyển giao', pr.top + pr.steps) + k.card('Lịch sử xử lý', pr.hist); };
    return `<div class="pg" data-cg-detail="${esc(g.code)}">
      ${head({ title: o.title || 'Xem chi tiết gói chuyển giao', back: o.back || 'sx/chuyen-giao', lg: true, info })}
      ${o.bar || ''}${alert}
      ${k.tabs(tabKey(g.code), [['info', 'Thông tin chung'], ['hs', 'Hồ sơ chuyển giao'], ['td', 'Thẩm định'], ['tt', 'Tiến trình']], { info: tInfo, hs: tHs, td: tTd, tt: tTt })}</div>`;
  }
  /* Biến ngữ cảnh eForm của SX-BG. */
  function ctx(code) {
    const g = byCode(code), [du, tong] = docCount(g);
    return { goi: { code: g.code, product: g.product, version: g.version, khoiText: KHOI[g.khoi] }, hsDu: du, hsTong: tong, hsOpts: reqDocs(g).map((d) => [d.code, `${d.code} — ${d.name}`]) };
  }

  /* ---------- SX-07 Sản phẩm sẵn sàng sản xuất ---------- */
  function release() {
    // Theo: ecat catalog-list (chỉ xem) — Kho CSDL Release (SX-KS-K2 §4.1, §5)
    const k = K();
    const info = {
      scr: 'SX-07', name: 'Sản phẩm sẵn sàng sản xuất', uc: 'SX-KS-K2 §4.1 (Kho CSDL Release tập trung); SX-KS-K1 §4',
      notes: ['Chỉ xem: sản phẩm · phiên bản vào danh sách khi gói chuyển giao được duyệt (luồng chuyển giao bước 5, hệ thống ghi). Sản phẩm phát hành trước khi có hệ thống không có gói chuyển giao (dữ liệu chuyển đổi).',
        'Kinh doanh, Lãnh đạo tra cứu sản phẩm sẵn sàng bán / sản xuất và tải bộ tài liệu chuẩn từ gói (SX-KS-K2 §5).'],
      q: ['P-243'], src: 'ecat catalog-list (chỉ xem)',
    };
    return k.listPage({
      id: 'sxsp', exp: 'San pham san sang san xuat', title: 'Sản phẩm sẵn sàng sản xuất', ph: 'Tìm kiếm theo mã, tên sản phẩm', info,
      rows: () => D.sxProducts.filter((p) => ready(p.code)).map((p) => Object.assign({}, p, { r: relOf(p.code) })),
      kwText: (p) => `${p.code} ${p.name}`,
      empty: () => ({ code: '', name: '', khoi: null }),
      match: (p, f) => k.has(f.code, p.code) && k.has(f.name, p.name) && (!f.khoi || p.khoi === f.khoi),
      adv: (txt, sel) => `${txt('code', 'Mã sản phẩm')}${txt('name', 'Tên sản phẩm')}${sel('khoi', 'Khối', { searchable: false, options: Object.entries(KHOI).map(([value, label]) => ({ value, label })) })}`,
      cols: [['Sản phẩm', 400], ['Phiên bản', 160], ['Khối', 90], ['Ngày phát hành', 140], ['Gói chuyển giao', 180], ['Trạng thái', 190, 'c']],
      href: (p) => (p.r.pkg ? href({ code: p.r.pkg }) : 'sx/san-pham'),
      cell: (p) => `<td>${NC(p.name, p.code)}</td><td>${esc(p.r.ver || p.version)}</td><td>${esc(KHOI[p.khoi])}</td><td class="num">${p.r.date ? esc(dmy(p.r.date)) : k.dash}</td>
        <td>${p.r.pkg ? `<a class="link" data-go="${href({ code: p.r.pkg })}" title="Xem chi tiết hồ sơ chuyển giao">${esc(p.r.pkg)}</a>` : k.dash}</td><td class="c">${badge('Sẵn sàng sản xuất', 'success')}</td>`,
    });
  }

  /* ---------- Chi tiết dự án: tab Hồ sơ chuyển giao, tab Điều kiện 4M, nút Bắt đầu sản xuất ---------- */
  const pkgOf = (p) => all().find((g) => g.product === p.product && g.version === p.version) || null;
  /* (b) Q4: tài liệu bàn giao cho đơn vị sản xuất = hồ sơ chuyển giao có tệp của gói (hoặc danh mục của khối khi sản phẩm phát hành trước khi có hệ thống), trừ hồ sơ pháp lý. */
  function handoverDocs(p) {
    const g = pkgOf(p);
    const rows = g ? docs(byCode(g.code)).filter((d) => d.file) : window.Catalog.rows('sx-ho-so-chuyen-giao').filter((r) => r.khoi === p.khoi && r.active !== false);
    return rows.filter((d) => d.nhom !== 'I').map((d) => ({ ma: d.code, ten: d.name, rev: p.version, giao: 'Y' }));
  }
  const nmCase = (p) => { const l = F().cases(p.code, 'SX-BGNM'); return l[l.length - 1] || null; };
  const canStartNm = (p) => !!p.baseline && ready(p.product) && ['PREPARING', 'IN_PRODUCTION'].includes(p.status) && !F().running(p.code, 'SX-BGNM') && (p.pm === pid() || isAdmin());
  function projectNm(p) {
    const k = K(), c = nmCase(p);
    const btn = canStartNm(p) ? `<button type="button" class="vbtn secondary" data-sx-nm-start="${esc(p.code)}">${c ? 'Bàn giao bổ sung' : 'Khởi tạo bàn giao'}</button>` : '';
    const headH = `<div class="vcard-h"><h3>Bàn giao tài liệu cho đơn vị sản xuất</h3><div class="row"><span class="cap">BM.QLHDSX.03</span>${btn}</div></div>`;
    if (!c) return `<section class="vcard pad24" data-sx-nm>${headH}<p class="faint">${p.baseline ? 'Chưa bàn giao tài liệu sản xuất cho đơn vị sản xuất.' : 'Bàn giao tài liệu sau khi chốt kế hoạch gốc.'}</p></section>`;
    const pr = F().progress(c, k.kv('Lần bàn giao', esc(String(c.vars.ckLan || 1))));
    const list = (c.vars.ckTaiLieu || []).length ? `<h4 class="ginfo-sub">Checklist tài liệu bàn giao</h4>${window.SxChung.table([['Tài liệu', 480], ['Revision', 140], ['Bàn giao', 100, 'c']], c.vars.ckTaiLieu,
      (d) => `<td>${NC(d.ten, d.ma)}</td><td>${esc(d.rev || '')}</td><td class="c">${d.giao === 'N' ? 'Không' : 'Có'}</td>`)}` : '';
    return `<section class="vcard pad24" data-sx-nm>${headH}${pr.top}${pr.steps}${list}</section>`;
  }
  /* ---------- hoaidt10 09/12: tab Hồ sơ chuyển giao của dự án = 2 tab con [Hồ sơ chuyển giao] (tài liệu đã release theo phiên bản từ COP1) và [Sản phẩm sẵn sàng]
     (như màn Sản phẩm sẵn sàng sản xuất, phạm vi dự án COP1). Nguồn: dự án COP1 chọn ở ô "Chuyển giao từ nghiên cứu" khi thêm mới (p.cop1); dự án mẫu suy theo sản phẩm. GIẢ LẬP P-271. ---------- */
  const cop1All = () => D.sxCop1 || [];
  const cop1ByCode = (c) => cop1All().find((x) => x.code === c) || null;
  const cop1Done = (khoi) => cop1All().filter((x) => x.status === 'DONE' && (!khoi || x.khoi === khoi));
  const cop1Of = (p) => (p.cop1 ? cop1ByCode(p.cop1) : cop1Done().find((x) => x.products.some((y) => y[0] === p.product && y[1] === p.version)) || cop1Done().find((x) => x.products.some((y) => y[0] === p.product))) || null;
  const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  /* Hồ sơ COP1 đã release: danh mục hồ sơ chuyển giao của khối (trừ biên bản thống nhất bước 4); phiên bản tài liệu + lịch sử release hư cấu theo thứ tự hồ sơ. */
  const DOC_WHY = ['Cập nhật theo kết quả thử nghiệm nghiệm thu', 'Sửa sai khác giữa bản vẽ và mẫu thực tế', 'Bổ sung thông số theo yêu cầu của đơn vị sử dụng',
    'Thay thế linh kiện ngừng sản xuất (EOL)', 'Điều chỉnh theo góp ý của hội đồng nghiệm thu'];
  function cop1Docs(c) {
    const rows = window.Catalog.rows('sx-ho-so-chuyen-giao').filter((r) => r.khoi === c.khoi && r.active !== false && r.buoc !== 4);
    const base = c.nt || D.sxToday;
    return rows.map((r, i) => {
      const n = i % 6 === 2 ? 3 : i % 4 === 1 ? 2 : 1;
      const hist = Array.from({ length: n }, (_, j) => [j === 2 ? 'v2.0' : j === 1 ? 'v1.1' : 'v1.0', addDays(base, -((n - 1 - j) * 45 + (i * 3) % 28 + 2))]);
      const [ver, rel] = hist[hist.length - 1];
      /* hoaidt10 10/12: lý do và ngày thay đổi của phiên bản hiện hành (hồ sơ chỉ có v1.0 thì chưa thay đổi). */
      const why = n > 1 ? DOC_WHY[i % DOC_WHY.length] : '';
      return { code: r.code, name: r.name, nhom: r.nhom, req: r.bb !== 'N', ver, rel, first: hist[0][1], hist, why, chg: n > 1 ? rel : null, file: `${r.code} ${r.name} ${ver}.pdf` };
    });
  }
  /* hoaidt10 10/12: Sản phẩm sẵn sàng có lịch sử phiên bản (các phiên bản cùng mã đã release từ COP1, cũ → mới), lý do và ngày thay đổi của phiên bản. products: [mã, phiên bản, ngày release, lý do thay đổi]. */
  const cop1Prods = (c) => c.products.map(([code, ver, rel, why]) => {
    const hist = c.products.filter((y) => y[0] === code && y[2] && (!rel || y[2] <= rel)).sort((a, b) => (a[2] < b[2] ? -1 : 1)).map((y) => [y[1], y[2]]);
    const changed = hist.length > 1;
    return Object.assign({}, prod(code) || { code, name: code, khoi: c.khoi }, { ver, rel, hist, why: changed ? why || '' : '', chg: changed ? rel : null });
  });
  const dlCell = (k, f) => (f ? `<div class="cg-file"><span class="link clamp" data-dl="${esc(f)}" title="Tải xuống ${esc(f)}">${esc(f)}</span><button type="button" class="vbtn icon ghost sm" aria-label="Tải xuống" title="Tải xuống" data-dl="${esc(f)}">${icon('download')}</button></div>` : k.dash);
  const histTxt = (k, h) => (h.length ? k.clamp(h.map(([v, t]) => `${v} (${dmy(t)})`).join(' → ')) : k.dash);
  const SUB = {};
  /* hoaidt10 10/12: tab con Danh mục BOM — BOM kỹ thuật (eBOM) của sản phẩm dự án, đồng bộ từ công đoạn Nghiên cứu (D.sxEbom); chỉ xem, không thêm / sửa / xoá.
     Thông tin BOM + lịch sử phiên bản; cây Sản phẩm → Module → Linh kiện, cột Thay đổi so với phiên bản BOM trước (Mới / Thay đổi). */
  const num = (n) => Number(n || 0).toLocaleString('vi-VN');
  const BOM_CHG = { NEW: ['Mới', 'info'], CHG: ['Thay đổi', 'warning'] };
  function bomTab(p, c) {
    const k = K(), b = (D.sxEbom || {})[p.product];
    if (!b) return k.card('Danh mục BOM', '<p class="faint">Chưa có danh mục BOM của sản phẩm đồng bộ từ công đoạn Nghiên cứu.</p>');
    const [rev, rel, pver, why] = b.hist[b.hist.length - 1], prev = b.hist.length > 1 ? b.hist[b.hist.length - 2][0] : null;
    const nPart = b.mods.reduce((a, m) => a + m[5].length, 0), nChg = b.mods.reduce((a, m) => a + m[5].filter((x) => x[8]).length, 0);
    const pr = prod(p.product) || { name: p.product };
    const info = `<div class="ginfo c3">${k.kv('Mã BOM', esc(b.code))}${k.kv('Sản phẩm', NC(pr.name, p.product))}${k.kv('Phiên bản BOM', `${esc(rev)} · sản phẩm ${esc(pver)}`)}
      ${k.kv('Ngày release', esc(dmy(rel)))}${k.kv('Nguồn đồng bộ', `Công đoạn Nghiên cứu · ${esc(c.code)}`)}${k.kv('Quy mô', `${b.mods.length} module · ${nPart} linh kiện${prev ? ` · ${nChg} thay đổi so với ${esc(prev)}` : ''}`)}
      ${k.kv('Lịch sử phiên bản', esc(b.hist.map(([v, t]) => `${v} (${dmy(t)})`).join(' → ')), 'span2')}${k.kv('Lý do thay đổi phiên bản', esc(why))}</div>`;
    const chg = (x) => (x ? badge(...BOM_CHG[x]) : k.dash);
    const head = `<thead><tr><th class="ord">STT</th><th style="min-width:340px">Mã · Tên vật tư / linh kiện</th><th style="min-width:170px">Mã nhà sản xuất (MPN)</th><th style="min-width:170px">Nhà sản xuất</th>
      <th style="width:70px">ĐVT</th><th class="r" style="min-width:110px">SL / 1 sản phẩm</th><th style="min-width:120px">Vị trí lắp</th><th style="min-width:120px">Loại cung ứng</th><th class="c" style="min-width:110px">Thay đổi</th></tr></thead>`;
    const body = `<tr class="cgb-l0"><td class="ord">1</td><td colspan="8"><b>${esc(p.product)} — ${esc(pr.name)}</b> <span class="faint">· ${esc(pver)}</span></td></tr>`
      + b.mods.map(([mc, mn, mq, mt, mx, parts], i) => `<tr class="cgb-l1"><td class="ord">1.${i + 1}</td><td><span class="vbadge info cgb-tag">Module</span> <b>${esc(mn)}</b><div class="faint">${esc(mc)}</div></td><td>${k.dash}</td><td>${k.dash}</td>
        <td>bộ</td><td class="r num">${num(mq)}</td><td>${k.dash}</td><td>${esc(mt)}</td><td class="c">${chg(mx)}</td></tr>`
        + parts.map(([vc, vn, mpn, mfr, dvt, q, ref, t, x], j) => `<tr><td class="ord">1.${i + 1}.${j + 1}</td><td class="cgb-ind">${esc(vn)}<div class="faint">${esc(vc)}</div></td><td>${esc(mpn)}</td><td>${esc(mfr)}</td>
          <td>${esc(dvt)}</td><td class="r num">${num(q)}</td><td>${esc(ref)}</td><td>${esc(t)}</td><td class="c">${chg(x)}</td></tr>`).join('')).join('');
    return `<div data-cg-bom>${k.card('Thông tin BOM', info, `Đồng bộ từ công đoạn Nghiên cứu · chỉ xem`)}
      ${k.card('Danh mục BOM', `<div class="vtable-vp"><table class="vtable cgb-t">${head}<tbody>${body}</tbody></table></div>`, 'Sản phẩm → Module → Linh kiện')}</div>`;
  }
  (function css() { if (document.getElementById('cgb-css')) return; const s = document.createElement('style'); s.id = 'cgb-css';
    s.textContent = '.cgb-t tr.cgb-l0 td{background:#F2F4F7}.cgb-t tr.cgb-l1 td{background:#F7F8FC}.cgb-t td.cgb-ind{padding-left:28px}.cgb-tag{font-size:11px;padding:0 6px}'; document.head.appendChild(s); })();
  function projectCg(p) {
    const k = K(), c = cop1Of(p);
    if (!c) {
      const r = relOf(p.product);
      return `<div data-sx-cg>${k.card('Hồ sơ chuyển giao từ nghiên cứu', r ? `<p>Sản phẩm ${esc(p.product)} · ${esc(p.version)} đã có trong Kho sản phẩm sẵn sàng sản xuất${r.date ? ` từ ${esc(dmy(r.date))}` : ''} (phát hành trước khi có hệ thống).</p>`
        : '<p class="faint">Dự án chưa chọn dự án nghiên cứu (COP1) chuyển giao.</p>')}</div>`;
    }
    const ds = cop1Docs(c), ps = cop1Prods(c), sub = SUB[p.code] || 'hs';
    const at = p.cop1At || (c.nt ? `${addDays(c.nt, 1)} 08:00` : '');
    const sum = k.card('Chuyển giao từ nghiên cứu', `<div class="ginfo c3">${k.kv('Dự án nghiên cứu (COP1)', NC(c.name, c.code))}${k.kv('Trạng thái', badge(...D.sxCop1St[c.status]))}${k.kv('Ngày nghiệm thu', c.nt ? esc(dmy(c.nt)) : k.dash)}
      ${k.kv('Chủ nhiệm', esc(c.pm || ''))}${k.kv('Hồ sơ đã release', `${ds.length} hồ sơ`)}${k.kv('Đồng bộ lần cuối', at ? esc(dmy(at)) : k.dash)}</div>`);
    const nav = `<nav class="tabs dx-tabs cg-sub" role="tablist">${[['hs', 'Hồ sơ chuyển giao'], ['sp', 'Sản phẩm sẵn sàng'], ['bom', 'Danh mục BOM']].map(([v, l]) => `<button type="button" class="tab ${sub === v ? 'on' : ''}" role="tab" aria-selected="${sub === v}" data-cg-sub="${esc(p.code)}|${v}">${l}</button>`).join('')}</nav>`;
    const body = sub === 'bom' ? bomTab(p, c) : sub === 'sp'
      ? k.card('Sản phẩm sẵn sàng sản xuất', paged(k, `sx-cg-sp:${p.code}`, [['Sản phẩm', 340], ['Phiên bản', 150], ['Khối', 90], ['Ngày phát hành', 130], ['Lịch sử phiên bản', 280], ['Lý do thay đổi phiên bản', 280], ['Ngày thay đổi', 120], ['Dự án nghiên cứu (COP1)', 180], ['Trạng thái', 170, 'c']], ps,
          (x) => `<td>${NC(x.name, x.code)}${x.code === p.product && x.ver === p.version ? ` ${badge('Sản phẩm của dự án', 'info')}` : ''}</td><td>${esc(x.ver)}</td><td>${esc(KHOI[x.khoi] || '')}</td><td class="num">${x.rel ? esc(dmy(x.rel)) : k.dash}</td>
            <td>${histTxt(k, x.hist)}</td><td>${x.why ? k.clamp(x.why) : k.dash}</td><td class="num">${x.chg ? esc(dmy(x.chg)) : k.dash}</td>
            <td>${esc(c.code)}</td><td class="c">${badge('Sẵn sàng sản xuất', 'success')}</td>`), 'Sản phẩm · phiên bản dự án nghiên cứu đã phát hành, đồng bộ từ COP1')
      : k.card('Hồ sơ chuyển giao', paged(k, `sx-cg-rel:${p.code}`, [['Hồ sơ', 360], ['Nhóm', 170], ['Bắt buộc', 90, 'c'], ['Phiên bản', 90], ['Ngày release', 120], ['Lịch sử phiên bản', 240], ['Lý do thay đổi phiên bản', 260], ['Ngày thay đổi', 120], ['Tệp', 280]], ds,
          (d) => `<td>${NC(d.name, d.code)}</td><td>${k.clamp(NHOM[d.nhom] || d.nhom)}</td><td class="c">${d.req ? 'Có' : 'Không'}</td><td>${esc(d.ver)}</td><td class="num">${esc(dmy(d.first))}</td>
            <td>${histTxt(k, d.hist)}</td><td>${d.why ? k.clamp(d.why) : k.dash}</td><td class="num">${d.chg ? esc(dmy(d.chg)) : k.dash}</td><td>${dlCell(k, d.file)}</td>`),
          `Đã đồng bộ ${ds.length} hồ sơ và ${ps.length} sản phẩm ở trạng thái Hoàn thành nghiệm thu từ công đoạn Nghiên cứu`);
    return `<div data-sx-cg>${sum}${nav}${body}</div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-cg-sub]');
    if (!b) return;
    const [code, v] = b.dataset.cgSub.split('|');
    SUB[code] = v; rerender();
  });
  /* 4M: dự án đã sản xuất trước khi có hệ thống coi như đạt (dữ liệu chuyển đổi). Góp ý 27/11: không còn tiêu chí tự đánh giá — mọi tiêu chí người dùng tự cập nhật. */
  const LATER = ['IN_PRODUCTION', 'ACCEPTANCE', 'DONE'];
  function m4Of(p) {
    const saved = Object.assign({}, D.sxM4Seed[p.code], U.m4[p.code]), ren = (U.m4n || {})[p.code] || {}, add = ((U.m4x || {})[p.code] || []), hid = new Set(((U.m4h || {})[p.code]) || []);
    /* T74 #97: tiêu chí mặc định (13 tiêu chí QT, D-125) sửa được tên; dòng người dùng thêm (own) sửa / xoá được. Góp ý 27/11: tiêu chí mặc định cũng xoá được (U.m4h); không còn dòng tự động. */
    return D.sxM4.map(([gk, gn, items]) => [gk, gn, items.filter(([ik]) => !hid.has(ik)).map(([ik, iname0, auto, fk]) => [ik, ren[ik] || iname0, auto, fk, false]).concat(add.filter((a) => a.gk === gk).map((a) => [a.ik, a.iname, null, null, true])).map(([ik, iname, auto, fk, own]) => {
      const r0 = m4One(p, saved, ik, iname, auto, fk);
      return Object.assign(r0, { own, base: !own && !auto });
    })]);
  }
  /* Góp ý 27/11: mọi tiêu chí (kể cả MD1 Kho sản phẩm sẵn sàng sản xuất, MD2 Tài liệu bàn giao — trước đây hệ thống tự đánh giá theo gói chuyển giao / luồng SX-BGNM)
     do người dùng tự Cập nhật tiến độ như các điều kiện khác. Kết quả đã xác nhận được ưu tiên; dự án đã qua sản xuất mà chưa có xác nhận thì coi như Đạt trước khi đưa vào hệ thống. */
  function m4One(p, saved, ik, iname, auto, fk) {
    if (saved[ik]) return Object.assign({ ik, iname, fk, ok: false, note: '', who: null, at: null }, saved[ik]);
    if (LATER.includes(p.status)) return { ik, iname, fk, ok: true, note: 'Đạt trước khi đưa vào hệ thống', who: p.pm, at: p.start };
    return { ik, iname, fk, ok: false, note: '', who: null, at: null };
  }
  const gate = (p) => { const it = m4Of(p).flatMap((g) => g[2]); return { ok: it.filter((x) => x.ok).length, all: it.length, miss: it.filter((x) => !x.ok) }; };
  const gateBadge = (p) => { const x = gate(p); return x.ok === x.all ? badge('Sẵn sàng sản xuất', 'success') : badge(`Chưa đủ điều kiện (${x.ok}/${x.all})`, 'warning'); };
  /* Góp ý 27/11: Thêm mới / Sửa / Xoá điều kiện sản xuất mọi giai đoạn trước khi dự án hoàn thành (trước đây chỉ Lập kế hoạch, Chuẩn bị sản xuất). */
  const canM4 = (p) => p.status !== 'DONE' && (p.pm === pid() || isAdmin());
  function projectM4(p) {
    const k = K(), x = gate(p), edit = canM4(p);
    const ib = (ic, label, attrs) => `<button type="button" class="vbtn icon ghost" aria-label="${label}" title="${label}" ${attrs}>${icon(ic)}</button>`;
    const body = m4Of(p).map(([gk, gn, items]) => `<h4 class="ginfo-sub">${esc(gn)}</h4>${window.SxChung.table((edit ? [['Thao tác', 130, 'c']] : []).concat([['Tiêu chí', 330], ['Kết quả', 110, 'c'], ['Ghi chú', 240], ['Người xác nhận', 160], ['Thời gian', 140]]), items,
      (i) => `${edit ? window.SxChung.acts(i.auto ? '' : ib('pen', 'Cập nhật tiến độ', `data-m4="${esc(p.code)}|${esc(i.ik)}"`) + ib('edit', 'Sửa điều kiện', `data-m4-edit="${esc(p.code)}|${esc(i.ik)}"`) + ib('del', 'Xoá điều kiện', `data-m4-del="${esc(p.code)}|${esc(i.ik)}"`)) : ''}<td>${k.clamp(i.iname)}</td><td class="c">${i.ok ? badge('Đạt', 'success') : badge('Chưa đạt', 'error')}</td><td>${i.note ? k.clamp(i.note) : k.dash}</td>
        <td>${i.auto ? 'Hệ thống' : i.who ? k.clamp(pName(i.who)) : k.dash}</td><td class="num">${i.at ? esc(dmy(i.at)) : k.dash}</td>`)}`).join('');
    const sum = x.ok === x.all ? `<div class="hd-alert info">${icon('check')}<span>Đủ điều kiện sản xuất: ${x.all} / ${x.all} tiêu chí đạt.</span></div>`
      : `<div class="hd-alert warning">${icon('info')}<span>Chưa đủ điều kiện sản xuất: ${x.ok} / ${x.all} tiêu chí đạt. Còn: ${esc(x.miss.map((i) => i.iname).join('; '))}.</span></div>`;
    return `<section class="vcard pad24" data-sx-m4><div class="vcard-h"><h3>Điều kiện sản xuất</h3><div class="row"><span class="cap">Checklist theo BM.QLHDSX.02 (nhân lực, máy móc, vật tư, phương pháp)</span>${edit ? `<button type="button" class="vbtn secondary" data-m4-add="${esc(p.code)}">${icon('add')} Thêm điều kiện</button>` : ''}</div></div><div class="hd-alerts">${sum}</div>${body}</section>`;
  }
  async function m4Dlg(code, ik) {
    const { rad, ta, txt, req, opts, file } = window.EForms.b;
    const p = window.SxDuAn.byCode(code), it = m4Of(p).flatMap((g) => g[2]).find((i) => i.ik === ik);
    /* Tiêu chí có tài liệu bắt buộc (vd biên bản xác nhận nội dung đào tạo — QT bước 6): bắt buộc khi Đạt. Chưa đạt: ghi sự không phù hợp, biện pháp khắc phục (QT bước 7). */
    const fx = it.fk ? [file('file', D.sxDocKind[it.fk] || 'Tài liệu', req({ conditional: { hide: '=kq != "DAT"' } }))] : [];
    const r = await window.EFormRun.open({ title: 'Cập nhật điều kiện sản xuất', schema: { id: 'sx-m4', components: [txt(`**${it.iname}**`), rad('kq', 'Kết quả', req({ values: opts([['DAT', 'Đạt'], ['CHUA', 'Chưa đạt']]) })),
      ...fx, ta('note', 'Ghi chú; chưa đạt thì ghi sự không phù hợp và biện pháp khắc phục')] },
      values: { kq: it.ok ? 'DAT' : 'CHUA', note: it.note, file: it.file || '' } });
    if (!r || !r.submit) return;
    const f = r.values.kq === 'DAT' && it.fk ? r.values.file : '';
    U.m4[code] = Object.assign({}, U.m4[code], { [ik]: { ok: r.values.kq === 'DAT', note: r.values.note || (f ? f : ''), file: f, who: pid(), at: nowStamp() } });
    if (f && f !== it.file) window.SxDuAn.addDoc(code, [f, it.fk, 'v1.0', pid(), D.sxToday]);
    persist();
    window.SxDuAn.log(code, 'Cập nhật điều kiện sản xuất', `${it.iname}: ${r.values.kq === 'DAT' ? 'Đạt' : 'Chưa đạt'}`);
    toast('<b>Thành công</b><br>Cập nhật thành công!'); rerender();
  }
  /* T74 #97: Thêm / Sửa (tên, nhóm) / Xoá dòng checklist Điều kiện sản xuất. */
  async function m4EditDlg(code, ik) {
    const p = window.SxDuAn.byCode(code), it = ik ? m4Of(p).flatMap((g) => g[2].map((i) => Object.assign({ gk: g[0] }, i))).find((i) => i.ik === ik) : null;
    const { sel, ta, req, opts } = window.EForms.b;
    const r = await window.EFormRun.open({ title: it ? 'Sửa điều kiện sản xuất' : 'Thêm điều kiện sản xuất', schema: { id: 'sx-m4-edit', components: [
      sel('gk', 'Nhóm', req({ values: opts(D.sxM4.map(([g, n]) => [g, n])), disabled: !!(it && !it.own) })),
      ta('iname', 'Nội dung điều kiện cần kiểm tra', req({ rows: 2, validate: { required: true, maxLength: 500 } }))] },
    values: { gk: it ? it.gk : null, iname: it ? it.iname : '' } });
    if (!r || !r.submit) return;
    const v = r.values, name = String(v.iname).trim();
    if (!it) { (U.m4x[code] || (U.m4x[code] = [])).push({ ik: 'CX' + Date.now().toString(36), iname: name, gk: v.gk }); }
    else if (it.own) { const a = U.m4x[code].find((x) => x.ik === ik); Object.assign(a, { iname: name, gk: v.gk }); }
    else { U.m4n[code] = Object.assign({}, U.m4n[code], { [ik]: name }); }
    persist();
    window.SxDuAn.log(code, it ? 'Sửa điều kiện sản xuất' : 'Thêm điều kiện sản xuất', name);
    toast(`<b>Thành công</b><br>${it ? 'Cập nhật' : 'Thêm mới'} thành công!`); rerender();
  }
  /* Góp ý 27/11: Xoá mọi điều kiện (dòng người dùng thêm và tiêu chí mặc định), trừ tiêu chí hệ thống tự đánh giá; có hộp thoại xác nhận. */
  async function m4Del(code, ik) {
    const p = window.SxDuAn.byCode(code); if (!p || !canM4(p)) return;
    const a = m4Of(p).flatMap((g) => g[2]).find((x) => x.ik === ik); if (!a || a.auto) return;
    if (!(await window.Catalog.confirm({ sev: 'danger', title: 'Bạn chắc chắn muốn xoá không?', desc: `Xoá điều kiện sản xuất: ${a.iname}?`, hl: a.iname, cancel: 'Hủy', ok: 'Xoá' }))) return;
    if (a.own) U.m4x[code] = U.m4x[code].filter((x) => x.ik !== ik);
    else { U.m4h = U.m4h || {}; U.m4h[code] = (U.m4h[code] || []).concat(ik); }
    if (U.m4[code]) delete U.m4[code][ik];
    persist(); window.SxDuAn.log(code, 'Xoá điều kiện sản xuất', a.iname);
    toast('<b>Thành công</b><br>Xoá thành công!'); rerender();
  }
  /* Bắt đầu sản xuất: dự án Chuẩn bị sản xuất, Giám đốc dự án; chỉ khi đủ cổng (4M đạt hết). */
  const headBtn = (p) => (p.status === 'PREPARING' && (p.pm === pid() || isAdmin()) ? `<button type="button" class="vbtn secondary" data-sx-go-prod="${esc(p.code)}">Bắt đầu sản xuất</button>` : '');
  function goProd(code) {
    const p = window.SxDuAn.byCode(code), x = gate(p);
    if (x.ok !== x.all) { toast(esc(`Chưa đủ điều kiện sản xuất: còn ${x.all - x.ok} tiêu chí chưa đạt (${x.miss.map((i) => i.iname).slice(0, 2).join('; ')}${x.miss.length > 2 ? '…' : ''}).`), 'warn'); return; }
    window.SxDuAn.patch(code, { status: 'IN_PRODUCTION' }, 'Bắt đầu sản xuất', 'Đủ điều kiện sản xuất');
    toast('<b>Thành công</b><br>Dự án chuyển sang Đang sản xuất!'); rerender();
  }

  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t.closest) return;
    if (t.closest('[data-sx-cg-new]')) { createDlg(); return; }
    const m4a = t.closest('[data-m4-add]'); if (m4a) { m4EditDlg(m4a.dataset.m4Add, null); return; }
    const m4e = t.closest('[data-m4-edit]'); if (m4e) { const [c, i] = m4e.dataset.m4Edit.split('|'); m4EditDlg(c, i); return; }
    const m4d = t.closest('[data-m4-del]'); if (m4d) { const [c, i] = m4d.dataset.m4Del.split('|'); m4Del(c, i); return; }
    const nm = t.closest('[data-sx-nm-start]');
    if (nm) { const c = F().start('SX-BGNM', nm.dataset.sxNmStart); toast('<b>Thành công</b><br>Khởi tạo bàn giao tài liệu thành công!'); location.hash = `#/sx/viec/${encodeURIComponent(c.code)}/${c.tokens[0].id}`; return; }
    const m = t.closest('[data-m4]');
    if (m) { const [c, i] = m.dataset.m4.split('|'); m4Dlg(c, i); return; }
    const gp = t.closest('[data-sx-go-prod]');
    if (gp) goProd(gp.dataset.sxGoProd);
  });
  document.addEventListener('change', (e) => {
    const u = e.target.closest && e.target.closest('[data-cg-up]');
    if (!u || !u.files || !u.files[0]) return;
    const [g, hs] = u.dataset.cgUp.split('|');
    U.files[g] = Object.assign({}, U.files[g], { [hs]: u.files[0].name });
    U.need[g] = (U.need[g] || []).filter((x) => x !== hs);
    persist(); toast('<b>Thành công</b><br>Tải lên thành công!'); rerender();
  });

  function route(parts) {
    if (parts[0] === 'san-pham') return release();
    return parts[1] ? detail(decodeURIComponent(parts[1])) : list();
  }
  function enter(parts) { if (parts[0] === 'chuyen-giao' && parts[1]) K().setTab(tabKey(decodeURIComponent(parts[1])), 'info'); }
  function reset() { U = blank(); persist(); }

  window.SxCg = { route, enter, reset, all, byCode, detail, ctx, tabKey, viewTitle: 'Xem chi tiết gói chuyển giao', ready, relOf, docs, lacking, gate, gateBadge, projectCg, projectM4, headBtn, stOf, handoverDocs, cop1All, cop1ByCode, cop1Done, cop1Of, cop1Docs, cop1Prods };
})();
