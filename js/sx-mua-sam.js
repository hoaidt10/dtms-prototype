/* Phân hệ Quản lý sản xuất — Đề xuất mua sắm từ sản xuất (T71 S4, D-121 Q6). SX-10: danh sách, lập / chỉnh sửa, chi tiết; tab Mua sắm & hợp đồng của dự án.
   Lập đề xuất: MBOM dự toán (VMMS, chỉ xem) × số lượng dự án, tồn kho khả dụng ERP Kho TCT tra cứu tức thì, đề xuất mua = nhu cầu − tồn (sửa được), chia đợt.
   Góp ý 27/11 (thay T71 S10 / D-124): không còn đề xuất riêng của Sản xuất (mã ĐXSX) và luồng duyệt SX-MS — Lưu gọi API-01 tạo ĐXMS trên ĐTMS ngay (Flow.createDxms),
   đề xuất chỉ có một mã (mã ĐXMS) và một tên; phê duyệt theo quy trình ĐTMS. Hai trạng thái tách rõ: Trạng thái gửi ĐTMS (kết quả gọi API) và Trạng thái phê duyệt (trạng thái ĐXMS trên ĐTMS).
   Lập từ Nhu cầu vật tư (sx-nhu-cau.js) chọn sẵn dòng (preset). Danh sách Gói thầu, hợp đồng (#/sx/goi-thau-hd) đọc ngược từ ĐTMS (API-02, API-03); nhập kho (API-04) GIẢ LẬP.
   Route: #/sx/mua-sam, …/create[/<mã dự án>], …/<mã>, …/<mã>/edit (mã = mã ĐXMS; đề xuất gửi lỗi chưa có mã ĐXMS dùng khoá nội bộ ref). Lưu localStorage sx-proto-ms2. */
(function () {
  const D = window.D, Flow = window.Flow;
  const { esc, icon, badge, toast, vSelect, vModal } = window.UI;
  const K = () => window.Thau.kit;
  /* Góp ý 26/11 mục 3: không hiện cột mã riêng — tên kèm mã (SxChung.nameCode), dự án hiện tên kèm mã. */
  const NC = (n, c, o) => window.SxChung.nameCode(n, c, o), PJ = (c) => window.SxChung.projCell(c);
  const head = (o) => window.Screens.head(o);
  const rerender = () => window.App.render();
  const P = () => window.SxDuAn;
  const dmy = (s) => { if (!s) return ''; const [d, t] = String(s).split(' '); const [y, m, dd] = d.split('-'); return `${dd}/${m}/${y}${t ? ' ' + t : ''}`; };
  const num = (n) => Number(n || 0).toLocaleString('vi-VN');
  const pid = () => Flow.state.persona;
  const isAdmin = () => D.allAccess(pid()) || pid() === 'qt';
  const pName = (id) => { const p = D.personas.find((x) => x.id === id); return p ? p.name : ''; };

  /* ---------- Lưu ---------- */
  /* Góp ý 27/11: đổi khoá (sx-proto-ms → sx-proto-ms2) — bản ghi cũ mang mã ĐXSX riêng không còn dùng. */
  const KEY = 'sx-proto-ms2';
  const blank = () => ({ props: [], edit: {}, stockAt: null, del: [], seq: 0 });
  let U = blank();
  try { U = Object.assign(U, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* bỏ qua */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(U)); } catch (e) { /* bỏ qua */ } };
  /* ref = khoá nội bộ (route, lưu); code = mã ĐXMS do ĐTMS sinh — rỗng khi gửi lỗi. */
  const all = () => U.props.concat(D.sxProposals).map((x) => Object.assign({ ref: x.code }, x, U.edit[x.ref || x.code] || {})).filter((x) => !(U.del || []).includes(x.ref));
  const byCode = (code) => all().find((x) => x.ref === code || (x.code && x.code === code)) || null;
  const visible = () => { const ids = new Set(P().visible().map((p) => p.code)); return all().filter((x) => ids.has(x.project)); };

  /* ---------- Vật tư ---------- */
  const mbomOf = (p) => D.sxMbom[p.product] || [];
  const stockOf = (code) => D.sxStock[code] || 0;
  /* Dòng đề xuất: lines [mã vật tư, số lượng đề xuất mua]. */
  const linesOf = (x) => { const p = P().byCode(x.project); const m = mbomOf(p); return x.lines.map(([c, q]) => Object.assign({}, m.find((r) => r.code === c) || { code: c, name: c, unit: '', per: 0, price: 0, lt: 0 }, { qty: q })); };
  const totalOf = (x) => linesOf(x).reduce((a, r) => a + r.qty * r.price, 0);
  const patchP = (ref, data) => { const own = U.props.find((y) => y.ref === ref); if (own) Object.assign(own, data); else U.edit[ref] = Object.assign(U.edit[ref] || {}, data); persist(); };

  /* ---------- Hai trạng thái (góp ý 27/11, sửa lại 27/11 lần 2) ----------
     Đề xuất phải được Lãnh đạo Khối duyệt (luồng SX-MS) thì hệ thống mới gọi API-01 tạo ĐXMS trên ĐTMS; chưa duyệt thì chưa tạo, chưa có mã ĐXMS.
     Trạng thái phê duyệt = kết quả duyệt nội bộ Sản xuất: Nháp | Chờ phê duyệt | Bị từ chối | Đã phê duyệt.
     Trạng thái gửi ĐTMS = kết quả gọi API-01: Chưa gửi (chưa duyệt) | Đã gửi (có mã ĐXMS; dòng phụ là trạng thái ĐXMS trên ĐTMS, API-02) | Gửi lỗi (có Gửi lại). */
  const FL = () => window.SxFlow;
  const caseOf = (x) => { const l = FL().cases(x.ref, 'SX-MS'); return l[l.length - 1] || null; };
  const pending = (x) => { const c = caseOf(x); return !!c && c.status === 'running'; };
  const approved = (x) => !!x.approved || (!!x.code && x.api !== 'ERR');
  const APPR = { DRAFT: ['Nháp', 'default'], WAIT: ['Chờ phê duyệt', 'warning'], NO: ['Bị từ chối', 'error'], OK: ['Đã phê duyệt', 'success'] };
  const apprSt = (x) => APPR[approved(x) ? 'OK' : pending(x) ? 'WAIT' : x.rejected ? 'NO' : 'DRAFT'];
  const SEND = { NONE: ['Chưa gửi', 'default'], OK: ['Đã gửi', 'success'], ERR: ['Gửi lỗi', 'error'] };
  const sendSt = (x) => SEND[!approved(x) ? 'NONE' : x.api === 'ERR' || !x.code ? 'ERR' : 'OK'];
  /* Trạng thái ĐXMS trên ĐTMS (Screens.DXMS_STATUS: Chưa khởi tạo, Đang phê duyệt, Đã phê duyệt…), đọc ngược qua API-02. */
  const dtmsSt = (x) => { if (sendSt(x) !== SEND.OK) return null; if (x.sync) return [x.sync.dxms[1], x.sync.dxms[2]]; const d = Flow.findDxms(x.code); return d ? window.Screens.DXMS_STATUS[window.Screens.dxmsMeta(d, window.Screens.allCases()).state] : null; };
  const ownerOk = (x) => isAdmin() || x.creator === pid() || (P().byCode(x.project) || {}).pm === pid();
  const canCreate = () => isAdmin() || D.roleOf(pid()) === 'R-SX-PM';
  /* Sửa: Nháp / Bị từ chối (chưa duyệt, không đang chờ duyệt). Xoá: Nháp chưa gửi phê duyệt lần nào (đã có hồ sơ duyệt thì giữ để tra vết). Đã duyệt thì sửa / điều chỉnh trên ĐTMS. */
  const canEditP = (x) => !approved(x) && !pending(x) && (P().byCode(x.project) || {}).status !== 'DONE' && ownerOk(x);
  const canDelP = (x) => canEditP(x) && !FL().cases(x.ref, 'SX-MS').length;
  const canResend = (x) => sendSt(x) === SEND.ERR && ownerOk(x);

  /* ---------- Tiến trình bên ĐTMS (đọc ngược) ---------- */
  function chain(x) {
    if (x.sync) return Object.assign({ live: false }, x.sync);
    if (!x.code || x.api === 'ERR') return null;
    const d = Flow.findDxms(x.code);
    if (!d) return { live: true, dxms: [x.code, 'Không tìm thấy trên ĐTMS', 'error', ''], pkgs: [], hd: [], kho: [] };
    const m = window.Screens.dxmsMeta(d, window.Screens.allCases()), st = window.Screens.DXMS_STATUS[m.state];
    const T = window.Thau, H = window.HopDong;
    const khs = T ? T.khAll().filter((k) => k.src && k.src[1] === d.code) : [];
    const pkgs = khs.flatMap((k) => T.pkgsOf(k)).map((g) => [g.code, g.name].concat(T.pkStLabel(g)));
    const hd = H ? pkgs.map((g) => H.byPkg(g[0])).filter(Boolean).map((h) => [h.code, h.title].concat(H.HD_ST[h.st] || ['Đang xử lý', 'info'], [h.nccN || '', null, ''])) : [];
    return { live: true, dxms: [d.code, st[0], st[1], d.updated || ''], kh: khs[0] ? [khs[0].code].concat(T.khStLabel(khs[0]), ['']) : null, pkgs, hd, kho: [] };
  }
  function chainTable(x) {
    const k = K(), c = chain(x);
    if (!c) return '<p class="faint">Đề xuất chưa có trên ĐTMS — ĐXMS được tạo khi đề xuất được phê duyệt.</p>';
    const d = (s) => (s && /^\d{4}-/.test(s) ? dmy(s) : s || '');
    const rows = [['Đề xuất mua sắm (ĐXMS)', c.dxms[0], '', [c.dxms[1], c.dxms[2]], d(c.dxms[3]), 'API-02', c.live ? `luong/${encodeURIComponent(c.dxms[0])}` : null]]
      .concat(c.kh ? [['Kế hoạch lựa chọn nhà thầu', c.kh[0], '', [c.kh[1], c.kh[2]], d(c.kh[3]), 'API-02', c.live ? `khlcnt/${encodeURIComponent(c.kh[0])}` : null]] : [])
      .concat(c.pkgs.map((g) => ['Gói thầu', g[0], g[1], [g[2], g[3]], '', 'API-02', c.live ? `goi-thau/${encodeURIComponent(g[0])}` : null]))
      .concat(c.hd.map((h) => ['Hợp đồng', h[0], `${h[1]}${h[4] ? ` · ${h[4]}` : ''}${h[5] ? ` · ${num(h[5])} đồng` : ''}`, [h[2], h[3]], d(h[6]), 'API-03', null]))
      .concat(c.kho.map((n) => ['Phiếu nhập kho TCT', n[0], n[1], [n[3], 'success'], d(n[2]), 'API-04', null]));
    return window.SxChung.table([['Đối tượng trên ĐTMS', 180], ['Nội dung', 420], ['Trạng thái', 180, 'c'], ['Ngày cập nhật', 120], ['Luồng tích hợp', 110, 'c']], rows,
      (r) => `<td>${esc(r[0])}</td><td>${NC(r[2], r[1], r[6] ? { go: r[6], tip: 'Xem chi tiết' } : {})}</td><td class="c">${badge(r[3][0], r[3][1])}</td>
        <td class="num">${r[4] ? esc(r[4]) : k.dash}</td><td class="c">${esc(r[5])}</td>`)
      + (c.live && !c.pkgs.length ? '<p class="cap">Kế hoạch lựa chọn nhà thầu, gói thầu, hợp đồng và nhập kho hiện ở đây khi ĐTMS xử lý xong các bước tương ứng.</p>' : '');
  }

  /* ---------- SX-10 Danh sách ---------- */
  const href = (x) => 'sx/mua-sam/' + encodeURIComponent(x.code || x.ref);
  const INFO_Q = ['P-248', 'P-249', 'P-243', 'P-262'];
  const ib2 = (ic, label, attrs) => `<button type="button" class="vbtn icon ghost" aria-label="${label}" title="${label}" ${attrs}>${icon(ic)}</button>`;
  /* Ô tên đề xuất: một tên, một mã (mã ĐXMS) — chỉ có sau khi được duyệt và gửi sang ĐTMS thành công. */
  const nameCell = (x) => (x.code ? NC(x.title, x.code, { go: href(x), tip: 'Xem chi tiết đề xuất mua sắm' })
    : `<a class="link" data-go="${href(x)}" title="Xem chi tiết đề xuất mua sắm">${K().clamp(x.title)}</a><div class="faint">Chưa có mã ĐXMS</div>`);
  const sendCell = (x) => { const d = dtmsSt(x); return `${badge(...sendSt(x))}${d ? `<div class="faint" style="margin-top:4px;white-space:nowrap" title="Trạng thái ĐXMS trên ĐTMS">Trên ĐTMS: ${esc(d[0])}</div>` : ''}`; };
  const apprCell = (x) => badge(...apprSt(x));
  function list() {
    // Theo: task-management (danh sách ĐXMS) — đề xuất mua sắm của sản xuất là ĐXMS trên ĐTMS (một mã, một tên)
    const k = K();
    const info = {
      scr: 'SX-10', name: 'Danh sách đề xuất mua sắm từ sản xuất', uc: 'SX-KS-K2 §2.3, §6 (API-01…04); SX-KS-K1 §2.3, §2.5; CDS-BT-03COP COP2 công đoạn 3',
      notes: [
        '<b>Góp ý 27/11:</b> dùng màn Lập đề xuất mua sắm như ĐTMS; mỗi đề xuất <b>một mã (mã ĐXMS) và một tên</b> — bỏ mã ĐXSX riêng. <b>Gửi phê duyệt</b> → Lãnh đạo Khối Duyệt / Từ chối (luồng SX-MS, GIẢ LẬP P-255); <b>được duyệt thì hệ thống mới gọi API-01 tạo ĐXMS</b> trên ĐTMS, chưa duyệt thì chưa tạo, chưa có mã ĐXMS.',
        '<b>Trạng thái phê duyệt</b> = duyệt nội bộ Sản xuất: Nháp → Chờ phê duyệt → Đã phê duyệt / Bị từ chối (sửa rồi gửi lại, hồ sơ phê duyệt mới). <b>Trạng thái gửi ĐTMS</b> = kết quả gọi API-01: Chưa gửi (chưa duyệt) / Đã gửi (có mã ĐXMS; dòng phụ “Trên ĐTMS” là trạng thái ĐXMS bên ĐTMS, API-02) / Gửi lỗi (bấm <b>Gửi lại</b>).',
        'Sửa: Nháp, Bị từ chối. Xoá: Nháp chưa gửi phê duyệt lần nào. Chờ phê duyệt và đã duyệt thì không sửa ở đây — điều chỉnh thực hiện trên ĐTMS.',
        'Hai đề xuất mẫu là dữ liệu chuyển đổi: trạng thái ĐTMS là ảnh đồng bộ (GIẢ LẬP P-249). Đề xuất gửi lỗi mẫu để minh hoạ Gửi lại (GIẢ LẬP).',
      ],
      q: INFO_Q, src: 'task-management/task-management.component · /task-management',
    };
    return k.listPage({
      id: 'sxms', title: 'Danh sách đề xuất mua sắm từ sản xuất', ph: 'Tìm kiếm theo mã ĐXMS, tên đề xuất, dự án', info,
      right: projOpts().length ? `<button type="button" class="vbtn primary" data-go="sx/mua-sam/create" title="Lập đề xuất mua sắm (được duyệt thì tạo ĐXMS trên ĐTMS)">${icon('add')} Thêm mới</button>` : '',
      rows: () => visible().map((x) => Object.assign({}, x, { st: sendSt(x), ap: apprSt(x), total: totalOf(x) })),
      kwText: (x) => `${x.code || ''} ${x.title} ${x.project}`,
      empty: () => ({ code: '', title: '', project: null, dot: null, st: [], ap: [] }),
      match: (x, f) => k.has(f.code, x.code || '') && k.has(f.title, x.title) && (!f.project || x.project === f.project) && (!f.dot || String(x.dot) === String(f.dot))
        && k.inSet(f.st, x.st[0]) && k.inSet(f.ap, x.ap[0]),
      adv: (txt, sel) => `${txt('code', 'Mã ĐXMS')}${txt('title', 'Tên đề xuất')}
        ${sel('project', 'Dự án', { options: P().visible().map((p) => ({ value: p.code, label: `${p.code} — ${p.name}` })) })}
        ${sel('dot', 'Đợt', { searchable: false, options: [...new Set(visible().map((x) => String(x.dot || 1)))].sort().map((d) => ({ value: d, label: 'Đợt ' + d })) })}
        ${sel('st', 'Trạng thái gửi ĐTMS', { multi: true, searchable: false, options: Object.values(SEND).map((s) => ({ value: s[0], label: s[0] })) })}
        ${sel('ap', 'Trạng thái phê duyệt', { multi: true, searchable: false, options: Object.values(APPR).map((s) => ({ value: s[0], label: s[0] })) })}`,
      cols: [['Thao tác', 100, 'c'], ['Đề xuất mua sắm', 420], ['Dự án', 240], ['Đợt', 70, 'c'], ['Giá trị dự toán (đồng)', 180, 'r'], ['Trạng thái phê duyệt', 150, 'c'], ['Trạng thái gửi ĐTMS', 170, 'c'], ['Ngày gửi ĐTMS', 130]],
      href,
      cell: (x) => `<td class="c"><div class="acts">${canEditP(x) ? ib2('edit', 'Sửa', `data-go="${href(x)}/edit"`) : ''}${canDelP(x) ? ib2('del', 'Xoá', `data-sxm-del="${esc(x.ref)}"`) : ''}${canResend(x) ? ib2('reload', 'Gửi lại sang ĐTMS', `data-sxm-resend="${esc(x.ref)}"`) : ''}</div></td>
        <td>${nameCell(x)}</td><td>${PJ(x.project)}</td><td class="c">${x.dot}</td><td class="r num">${num(x.total)}</td>
        <td class="c">${apprCell(x)}</td><td class="c">${sendCell(x)}</td><td class="num">${x.sent ? esc(dmy(x.sent)) : k.dash}</td>`,
    });
  }

  /* ---------- SX-10 Lập / Chỉnh sửa (khuôn màn Lập đề xuất mua sắm của ĐTMS, SCR-96) ---------- */
  const F = { ref: null, v: {}, err: {} };
  const projOpts = () => P().visible().filter((p) => p.status !== 'DONE' && (isAdmin() || p.pm === pid()));
  const PRIORITIES = ['Thường', 'Khẩn', 'Thượng khẩn'];
  const periodOf = (p) => (p ? `${dmy(p.start).slice(3)} – ${dmy(p.end).slice(3)}` : '');
  function pick(project, dot) {
    const p = P().byCode(project);
    if (!p) return [];
    return mbomOf(p).map((r) => { const need = r.per * p.qty, buy = Math.max(0, need - stockOf(r.code)); return { code: r.code, on: dot === 2 ? r.lt < 16 : r.lt >= 16, qty: buy }; });
  }
  /* Góp ý 30/11: đề xuất lập từ Danh mục vật tư cần mua đã được phê duyệt (sx-nhu-cau.js) — dự án, vật tư, số lượng theo danh mục (không sửa ở đây). */
  const NCm = () => window.SxNc;
  const dmRows = (dm) => dm.lines.map(([c, q]) => ({ code: c, on: true, qty: q }));
  function applyDm(code) {
    const dm = code && NCm().dmByCode(code), p = dm && P().byCode(dm.project);
    F.v.dm = dm ? dm.code : null;
    F.v.project = p ? p.code : null;
    F.v.rows = dm ? dmRows(dm) : [];
    F.v.dot = dm ? Number(dm.dot) || 1 : 1; // góp ý 30/11: đợt mua sắm theo danh mục
    F.v.title = p ? `Mua sắm vật tư sản xuất ${p.product} đợt ${F.v.dot} theo ${dm.code}` : '';
    F.v.period = periodOf(p);
  }
  function resetForm(ref, project, dmCode) {
    F.ref = ref || null; F.err = {}; F.proj = !ref && !dmCode ? project || null : null; // mở từ tab dự án: chỉ danh mục của dự án đó
    const x = ref && byCode(ref);
    if (x) {
      F.ref = x.ref; // route có thể là mã ĐXMS — lưu theo khoá nội bộ
      const m = x.dm && NCm().dmByCode(x.dm) ? dmRows(NCm().dmByCode(x.dm)).map((r) => ({ code: r.code, qty: r.qty, lt: 0 })) : pick(x.project, x.dot);
      F.v = { project: x.project, dm: x.dm || null, title: x.title, dot: x.dot, note: x.note || '', priority: x.priority || 'Thường', period: x.period || periodOf(P().byCode(x.project)),
        rows: m.map((r) => { const l = x.lines.find((y) => y[0] === r.code); return { code: r.code, on: !!l, qty: l ? l[1] : r.qty }; }) };
      return;
    }
    F.v = { project: null, dm: null, title: '', dot: 1, note: '', priority: 'Thường', period: '', rows: [] };
    const dm0 = (dmCode && NCm().dmByCode(dmCode)) || NCm().dmApproved(project || null)[0];
    if (dm0 && dm0.approved) applyDm(dm0.code);
    else if (project) { const p = P().byCode(project); F.v.project = p ? p.code : null; F.v.period = periodOf(p); }
    PRESET = null; // góp ý 30/11: không còn lập đề xuất thẳng từ Nhu cầu vật tư (preset giữ cho tương thích)
  }
  let PRESET = null;
  const preset = (project, map, note) => { PRESET = { project, map, note }; };
  function keep() {
    const g = (id) => document.getElementById(id);
    if (g('sxm-title')) F.v.title = g('sxm-title').value;
    if (g('sxm-note')) F.v.note = g('sxm-note').value;
    if (g('sxm-period')) F.v.period = g('sxm-period').value;
    document.querySelectorAll('[data-sxm-qty]').forEach((i) => { const r = F.v.rows.find((x) => x.code === i.dataset.sxmQty); if (r) r.qty = Math.max(0, Math.floor(Number(i.value) || 0)); });
  }
  function form(ref) {
    // Theo: task-management/components/task-create (mode create / edit) — như màn Lập đề xuất mua sắm của ĐTMS (luong.js form), thêm Dự án sản xuất và bảng vật tư
    const k = K(), v = F.v, err = F.err, x = ref ? byCode(ref) : null;
    const back = x ? href(x) : 'sx/mua-sam';
    if (x && !canEditP(x)) return `<div class="pg">${head({ title: 'Chỉnh sửa đề xuất mua sắm', back, lg: true })}${k.emptyCard('Thông tin chung', approved(x) ? 'Đề xuất đã được phê duyệt và chuyển sang ĐTMS, không chỉnh sửa được ở đây. Điều chỉnh thực hiện trên ĐTMS.' : 'Đề xuất đang chờ phê duyệt, không chỉnh sửa được.')}</div>`;
    const p = v.project ? P().byCode(v.project) : null, cg = window.SxCg, rel = p && cg.relOf(p.product);
    const info = {
      scr: 'SX-10', name: x ? 'Chỉnh sửa đề xuất mua sắm từ sản xuất' : 'Lập đề xuất mua sắm từ sản xuất', uc: 'SX-KS-K2 §2.1 (Tờ trình mua sắm, tồn kho real-time), §2.3 API-01; SX-KS-K1 §2.3, §2.5; SCR-96',
      notes: [
        '<b>Góp ý 27/11:</b> cùng màn Lập đề xuất mua sắm của ĐTMS (SCR-96) — Mã ĐXMS hệ thống ĐTMS tự sinh, Tên đề xuất mua sắm; thay Đề tài / dự án bằng <b>Dự án sản xuất</b>, Đơn vị đề xuất = Trung tâm Sản xuất.',
        '<b>Lưu nháp</b> lưu ở Sản xuất (chưa tạo gì trên ĐTMS). <b>Gửi phê duyệt</b> khởi tạo hồ sơ phê duyệt đề xuất (Lãnh đạo Khối Duyệt / Từ chối — GIẢ LẬP P-255). <b>Được duyệt thì hệ thống mới gọi API-01 tạo ĐXMS</b> trên ĐTMS (nguồn Phân hệ Quản lý sản xuất) và đề xuất nhận mã ĐXMS; chưa duyệt / bị từ chối thì chưa tạo.',
        'API lỗi (mất kết nối, ĐTMS từ chối) thì Trạng thái gửi ĐTMS = Gửi lỗi, chưa có mã ĐXMS; người lập bấm Gửi lại, không phải duyệt lại (GIẢ LẬP: prototype gọi luôn thành công, đề xuất gửi lỗi có sẵn trong dữ liệu mẫu).',
        'Nguồn kinh phí trích từ căn cứ hình thành của dự án; chỉ tiêu kỹ thuật đính kèm từ Kho sản phẩm sẵn sàng sản xuất — sản phẩm chưa qua cổng chuyển giao thì chưa lập được (SX-KS-K2 §4.1). Giá trị dự kiến = tổng thành tiền các vật tư chọn mua.',
        '<b>Góp ý 30/11:</b> đề xuất lập từ <b>Danh mục vật tư cần mua đã được phê duyệt</b> (Nhu cầu vật tư → Lập danh mục → Lãnh đạo Khối duyệt); dự án, vật tư, số lượng lấy theo danh mục, không sửa ở đây. Một danh mục lập một đề xuất.',
        '<b>Nhu cầu vật tư đề xuất mua</b>: MBOM dự toán (VMMS) × số lượng dự án; <b>Tra cứu tồn kho</b> đọc tồn khả dụng ERP Kho TCT tức thì; đề xuất mua = nhu cầu − tồn, sửa được. Đợt 1 gợi ý vật tư leadtime từ 16 tuần, đợt 2 phần còn lại (GIẢ LẬP P-248). Mở từ Nhu cầu vật tư thì chọn sẵn các vật tư đã chọn ở đó.',
      ],
      q: INFO_Q.concat('P-255'), src: 'task-management/components/task-create · /task-management/create',
    };
    const sel = (id, key, opts, o) => vSelect(Object.assign({ id, value: v[key], placeholder: 'Chọn ' + ((o && o.ph) || ''), invalid: !!err[key], options: opts,
      onChange: (val) => { keep(); v[key] = key === 'dot' ? Number(val) : val; delete err[key];
        if (key === 'dm') { applyDm(val); delete err.lines; delete err.gate; rerender(); return; }
        if (key === 'project') { const pp = P().byCode(val); v.title = pp ? `Mua sắm vật tư sản xuất ${pp.product} — đợt ${v.dot}` : ''; v.rows = pick(val, v.dot); v.period = periodOf(pp); }
        if (key === 'dot') { if (!v.dm) v.rows = pick(v.project, v.dot); if (v.project) v.title = v.title.replace(/đợt \d$/, 'đợt ' + v.dot); }
        rerender(); } }, o || {}));
    const m = p ? mbomOf(p) : [];
    const rows = v.rows.map((r) => Object.assign({}, m.find((y) => y.code === r.code), r)), lock = !!v.dm;
    const dmOpts = NCm().dmApproved(F.proj).concat(x && x.dm && !NCm().dmApproved().some((d) => d.code === x.dm) && NCm().dmByCode(x.dm) ? [NCm().dmByCode(x.dm)] : [])
      .map((d) => ({ value: d.code, label: `${d.code} — ${d.title}` }));
    const total = rows.filter((r) => r.on).reduce((a, r) => a + r.qty * r.price, 0);
    const tbl = p && (v.dm || x) ? k.table([['', 50, 'c'], ['Vật tư', 340], ['ĐVT', 70], ['Định mức / bộ', 110, 'r'], ['Nhu cầu', 110, 'r'], ['Tồn kho TCT', 120, 'r'], ['Đề xuất mua', 130, 'r'],
      ['Đơn giá dự toán (đồng)', 170, 'r'], ['Thành tiền (đồng)', 170, 'r'], ['Leadtime (tuần)', 120, 'r'], ['Export License', 120, 'c']], rows,
    (r) => `<td class="c"><input type="checkbox" data-sxm-on="${esc(r.code)}" ${r.on ? 'checked' : ''} ${lock ? 'disabled' : ''} aria-label="Chọn ${esc(r.code)}"></td><td>${NC(r.name, r.code)}</td><td>${esc(r.unit)}</td>
      <td class="r num">${num(r.per)}</td><td class="r num">${num(r.per * p.qty)}</td><td class="r num">${num(stockOf(r.code))}</td>
      <td class="r"><input class="vctl num r" style="width:100px" inputmode="numeric" data-sxm-qty="${esc(r.code)}" value="${r.qty}" ${r.on && !lock ? '' : 'disabled'}></td>
      <td class="r num">${num(r.price)}</td><td class="r num">${r.on ? num(r.qty * r.price) : k.dash}</td><td class="r num">${r.lt}</td><td class="c">${r.el ? 'Có' : 'Không'}</td>`) : (dmOpts.length ? '<p class="faint">Chọn danh mục vật tư cần mua đã phê duyệt để lấy danh sách vật tư.</p>' : '<p class="faint">Chưa có danh mục vật tư cần mua đã phê duyệt. Lập danh mục ở màn Nhu cầu vật tư và gửi phê duyệt trước khi lập đề xuất mua sắm.</p>');
    const ro = (val, ph) => `<input class="vctl" value="${esc(val)}" placeholder="${ph}" disabled>`;
    return `<form class="pg" data-sxm-form="${x ? esc(x.ref) : ''}">
      ${head({ title: x ? 'Chỉnh sửa đề xuất mua sắm' : 'Lập đề xuất mua sắm', back, lg: true, info,
    right: `<button type="button" class="vbtn secondary grey" data-go="${back}">Huỷ</button><button type="button" class="vbtn secondary" data-sxm-save>Lưu nháp</button><button type="submit" class="vbtn primary">Gửi phê duyệt</button>` })}
      ${err.gate ? `<div class="hd-alerts"><div class="hd-alert error">${icon('info')}<span>${esc(err.gate)}</span></div></div>` : ''}
      ${x && x.rejected ? `<div class="hd-alerts"><div class="hd-alert error">${icon('info')}<span>Đề xuất bị từ chối: ${esc(x.rejected)}</span></div></div>` : ''}
      <section class="vcard"><h3>Thông tin chung</h3><div class="grid3">
        ${k.field('Mã ĐXMS', ro('', 'Hệ thống tự sinh khi đề xuất được phê duyệt'))}
        ${k.field('Tên đề xuất mua sắm', `<input class="vctl" id="sxm-title" maxlength="500" placeholder="Ví dụ: Đề xuất mua sắm vật tư dự án A" value="${esc(v.title)}" ${err.title ? 'aria-invalid="true"' : ''}>`, { req: true, err: err.title, cls: 'span2' })}
        ${k.field('Danh mục vật tư cần mua (đã phê duyệt)', sel('sxm-dm', 'dm', dmOpts, { searchable: true, ph: 'danh mục vật tư cần mua', disabled: !!x }), { req: true, err: err.dm, cls: 'span3' })}
        ${k.field('Dự án sản xuất', `<input class="vctl" value="${p ? esc(`${p.code} — ${p.name}`) : ''}" placeholder="Theo danh mục vật tư cần mua" disabled>`, { req: true, cls: 'span2' })}
        ${k.field('Đơn vị đề xuất', ro('Trung tâm Sản xuất', ''), { req: true })}
        ${k.field('Mức ưu tiên', sel('sxm-pri', 'priority', PRIORITIES.map((s) => ({ value: s, label: s })), { searchable: false, ph: 'mức ưu tiên' }), { req: true })}
        ${k.field('Đợt mua sắm', v.dm ? `<input class="vctl" id="sxm-dot" value="Đợt ${esc(v.dot)}" title="Theo danh mục vật tư cần mua" disabled>` : sel('sxm-dot', 'dot', [{ value: 1, label: 'Đợt 1' }, { value: 2, label: 'Đợt 2' }], { ph: 'đợt' }), { req: true })}
        ${k.field('Thời gian thực hiện', `<input class="vctl" id="sxm-period" maxlength="50" placeholder="Ví dụ: 01/2027 – 09/2027" value="${esc(v.period || '')}">`)}
        ${k.field('Giá trị dự kiến (đồng)', ro(p ? num(total) : '', 'Tổng thành tiền vật tư chọn mua'))}
        ${k.field('Nguồn kinh phí', ro(p ? `${D.sxBasis[(p.basis || [])[0]] || ''} — ${(p.basis || [])[1] || ''}` : '', 'Theo căn cứ hình thành của dự án'), { cls: 'span2' })}
        ${k.field('Chỉ tiêu kỹ thuật', ro(p ? (rel ? `${p.product} ${rel.ver || p.version} — Kho sản phẩm sẵn sàng sản xuất${rel.pkg ? ` (gói ${rel.pkg})` : ''}` : 'Sản phẩm chưa có trong Kho sản phẩm sẵn sàng sản xuất') : '', 'Theo Kho sản phẩm sẵn sàng sản xuất'), { cls: 'span2' })}
        ${k.field('Người tạo', ro(pName(x ? x.creator : pid()), ''))}
        ${k.field('Ghi chú', `<textarea class="vctl" id="sxm-note" rows="2" maxlength="2000" placeholder="Nhập ghi chú">${esc(v.note)}</textarea>`, { cls: 'span3' })}
      </div></section>
      <section class="vcard pad24" data-sxm-lines><div class="vcard-h"><h3>Nhu cầu vật tư đề xuất mua</h3><div class="row">
        ${U.stockAt ? `<span class="cap">Tồn kho cập nhật ${esc(U.stockAt)}</span>` : ''}${p ? '<button type="button" class="vbtn secondary" data-sxm-stock>Tra cứu tồn kho</button>' : ''}</div></div>
        ${err.lines ? `<div class="t-err" style="margin:0 0 8px">${esc(err.lines)}</div>` : ''}${tbl}
        ${p && (v.dm || x) ? `<div style="display:flex;justify-content:flex-end;padding-top:12px"><b>Tổng giá trị dự toán: <span data-sxm-total>${num(total)}</span> đồng</b></div>` : ''}</section></form>`;
  }
  function validate(send) {
    keep();
    const v = F.v, err = F.err = {};
    if (!v.title.trim()) err.title = 'Bạn cần nhập Tên đề xuất mua sắm.';
    if (!v.dm && !F.ref) err.dm = 'Bạn cần chọn Danh mục vật tư cần mua đã được phê duyệt.';
    else if (!v.project) err.dm = 'Bạn cần chọn Danh mục vật tư cần mua đã được phê duyệt.';
    const p = v.project && P().byCode(v.project);
    if (p && !window.SxCg.ready(p.product)) err.gate = `Sản phẩm ${p.product} ${p.version} chưa có trong Kho sản phẩm sẵn sàng sản xuất (gói chuyển giao chưa được duyệt), chưa lập được đề xuất mua sắm.`;
    if (send && p && !v.rows.some((r) => r.on && r.qty > 0)) err.lines = 'Bạn cần chọn ít nhất một vật tư có số lượng đề xuất mua lớn hơn 0.';
    return !Object.keys(err).length;
  }
  /* Lưu ở Sản xuất (chưa tạo gì trên ĐTMS). ref = khoá nội bộ của đề xuất chưa có mã ĐXMS. */
  function store() {
    const v = F.v, lines = v.rows.filter((r) => r.on).map((r) => [r.code, r.qty]);
    const data = { project: v.project, dm: v.dm || null, title: v.title.trim(), dot: v.dot, note: v.note.trim(), priority: v.priority, period: (v.period || '').trim(), lines };
    let ref = F.ref;
    if (ref) patchP(ref, data);
    else {
      const n = Math.max(0, ...all().map((x) => Number((/^DX(\d+)$/.exec(x.ref) || [])[1] || 0))) + 1;
      ref = 'DX' + String(n).padStart(4, '0');
      U.props.unshift(Object.assign({ ref, code: '', creator: pid(), created: D.sxToday }, data));
      persist();
      P().log(v.project, 'Lập đề xuất mua sắm', data.title);
    }
    F.ref = ref;
    return ref;
  }
  function saveDraft() {
    if (!validate(false)) { rerender(); return; }
    store();
    toast('<b>Thành công</b><br>Lưu nháp thành công!');
    location.hash = '#/sx/mua-sam';
  }
  /* Gửi phê duyệt: khởi tạo hồ sơ SX-MS (bước 1 Lãnh đạo Khối). Dùng từ form (sau khi lưu) và từ Chi tiết. */
  function submitDlg(ref) {
    const x = byCode(ref);
    if (!x || !canEditP(x)) return;
    if (!x.lines.some((l) => l[1] > 0)) { toast('Bạn cần chọn ít nhất một vật tư có số lượng đề xuất mua lớn hơn 0.', 'warn'); return; }
    const m = vModal({ title: 'Gửi phê duyệt đề xuất', size: 'sm', body: `<p>Gửi đề xuất <b>${esc(x.title)}</b> (dự toán ${num(totalOf(x))} đồng) để Lãnh đạo Khối phê duyệt?</p><p class="cap">Đề xuất được duyệt thì hệ thống mới tạo đề xuất mua sắm trên ĐTMS. Trong thời gian chờ phê duyệt, đề xuất không chỉnh sửa được.</p>`,
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-sxm-send-ok>Gửi</button>' });
    m.el.querySelector('[data-sxm-send-ok]').onclick = () => {
      patchP(ref, { rejected: null });
      FL().start('SX-MS', ref);
      m.close(); toast('<b>Thành công</b><br>Gửi phê duyệt thành công!');
      location.hash = '#/sx/mua-sam';
      rerender();
    };
  }
  function send() {
    if (!validate(true)) { rerender(); return; }
    submitDlg(store());
  }
  /* API-01 (GIẢ LẬP): tạo ĐXMS trên ĐTMS — chỉ gọi khi đề xuất đã được duyệt. Trả mã ĐXMS. */
  function api(x) {
    const p = P().byCode(x.project), est = Math.round(totalOf(x) / 1e6) / 1e3;
    return Flow.createDxms({ nv: null, title: x.title, unit: 'Trung tâm Sản xuất', priority: x.priority || 'Thường', est, period: x.period || periodOf(p), src: 'SX', sxProject: p.code });
  }
  function toDtms(ref) {
    const x = byCode(ref), code = api(x);
    patchP(ref, { code, api: 'OK', sent: D.sxToday, apiErr: null });
    P().log(x.project, 'Gửi đề xuất mua sắm sang ĐTMS (tạo ĐXMS)', `${x.title} → ${code}`);
    return code;
  }
  Object.assign(FL().ACT, {
    'ms.start': (c) => { const x = byCode(c.obj); P().log(x.project, 'Gửi phê duyệt đề xuất mua sắm', x.title); },
    'ms.review': (c, ch) => {
      const x = byCode(c.obj);
      if (ch && ch[2] === 'no') { c.vars.msRejected = true; patchP(x.ref, { rejected: c.vars.ykNoiDung || 'Từ chối' }); P().log(x.project, 'Từ chối đề xuất mua sắm', `${x.title}: ${c.vars.ykNoiDung || ''}`); return; }
      patchP(x.ref, { rejected: null, approved: D.sxToday, approver: pid() });
      P().log(x.project, 'Duyệt đề xuất mua sắm', x.title);
    },
    'ms.send': (c) => { toDtms(c.obj); },
  });
  /* Gửi lại: gọi lại API-01 cho đề xuất đã duyệt nhưng gửi lỗi (không phải duyệt lại). */
  function resend(ref) {
    const x = byCode(ref);
    if (!x || !canResend(x)) return;
    const code = toDtms(ref);
    toast(`<b>Thành công</b><br>Đã gửi sang ĐTMS, mã đề xuất mua sắm ${esc(code)}.`);
    rerender();
  }

  /* ---------- SX-10 Chi tiết ---------- */
  function detail(ref, opt) {
    const o = opt || {}, k = K(), x = byCode(ref);
    const involved = x && FL().cases(x.ref, 'SX-MS').some((cc) => cc.tokens.some((t) => t.who === pid()) || cc.hist.some((h) => h.who === pid()));
    if (!x || (!visible().some((y) => y.ref === x.ref) && !involved && !isAdmin())) return `<div class="pg">${head({ title: o.title || 'Xem chi tiết đề xuất mua sắm', back: o.back || 'sx/mua-sam', lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy đề xuất mua sắm hoặc bạn không có quyền xem.')}</div>`;
    /* T73: đã có ĐXMS trên ĐTMS → nguyên các tab của Chi tiết ĐXMS (luong.js body), chỉ xem. */
    if (x.code && window.Luong && Flow.findDxms(x.code) && !o.task && !o.bar) return window.Luong.detailSx(x.code);
    const p = P().byCode(x.project), lines = linesOf(x), hs = caseOf(x), pr = hs ? FL().progress(hs) : null;
    const info = {
      scr: 'SX-10', name: 'Chi tiết đề xuất mua sắm từ sản xuất', uc: 'SX-KS-K2 §2.3, §6',
      notes: ['Đề xuất chưa có trên ĐTMS (Nháp / Chờ phê duyệt / Bị từ chối, hoặc đã duyệt nhưng gửi lỗi): hiện dữ liệu lưu ở Sản xuất. Được duyệt và gửi thành công thì màn này là Chi tiết ĐXMS của ĐTMS.',
        'Card <b>Hồ sơ phê duyệt đề xuất</b>: hồ sơ mới nhất của luồng phê duyệt (P-255). Màn xử lý việc của Lãnh đạo Khối dùng chính thân màn này + thanh trạng thái.',
        '<b>Xoá</b>: chỉ đề xuất Nháp chưa gửi phê duyệt lần nào — đã có hồ sơ phê duyệt (kể cả Bị từ chối) thì giữ để tra vết.'],
      q: INFO_Q.concat('P-255'), src: 'task-create (mode detail)',
    };
    const right = o.task ? '' : (canDelP(x) ? `<button type="button" class="vbtn secondary" data-sxm-del="${esc(x.ref)}">${icon('del')} Xoá</button>` : '')
      + (canEditP(x) ? `<button type="button" class="vbtn secondary" data-go="${href(x)}/edit">${icon('edit')} Chỉnh sửa</button><button type="button" class="vbtn primary" data-sxm-submit="${esc(x.ref)}">Gửi phê duyệt</button>` : '')
      + (canResend(x) ? `<button type="button" class="vbtn primary" data-sxm-resend="${esc(x.ref)}">Gửi lại</button>` : '');
    const alert = x.rejected && !approved(x) && !pending(x) ? `<div class="hd-alerts"><div class="hd-alert error">${icon('info')}<span>Đề xuất bị từ chối: ${esc(x.rejected)}</span></div></div>`
      : x.apiErr ? `<div class="hd-alerts"><div class="hd-alert error">${icon('info')}<span>Gửi sang ĐTMS lỗi: ${esc(x.apiErr)}</span></div></div>` : '';
    return `<div class="pg" data-sxm-detail="${esc(x.ref)}">
      ${head({ title: o.title || 'Xem chi tiết đề xuất mua sắm', back: o.back || 'sx/mua-sam', lg: true, info, right })}${o.bar || ''}${alert}
      ${k.card('Thông tin chung', `<div class="ginfo c3">${k.kv('Mã ĐXMS', x.code ? esc(x.code) : '<span class="faint">Chưa có — tạo khi đề xuất được phê duyệt</span>')}${k.kv('Tên đề xuất mua sắm', esc(x.title), 'span2')}
        ${k.kv('Trạng thái phê duyệt', apprCell(x))}${k.kv('Trạng thái gửi ĐTMS', sendCell(x))}${k.kv('Dự án sản xuất', `<a class="link" data-go="sx/du-an/${encodeURIComponent(x.project)}">${esc(x.project)}</a>`)}
        ${k.kv('Đợt mua sắm', String(x.dot))}${k.kv('Mức ưu tiên', esc(x.priority || 'Thường'))}${k.kv('Thời gian thực hiện', x.period ? esc(x.period) : null)}
        ${k.kv('Nguồn kinh phí', p ? esc(`${D.sxBasis[(p.basis || [])[0]] || ''} — ${(p.basis || [])[1] || ''}`) : null, 'span2')}${k.kv('Giá trị dự toán', `${num(totalOf(x))} đồng`)}
        ${k.kv('Người tạo', esc(pName(x.creator)))}${k.kv('Ngày tạo', esc(dmy(x.created)))}${k.kv('Ngày gửi ĐTMS', x.sent ? esc(dmy(x.sent)) : null)}
        ${k.kv('Người duyệt', x.approver ? esc(pName(x.approver)) : null)}${k.kv('Ngày duyệt', x.approved ? esc(dmy(x.approved)) : null)}
        ${k.kv('Ghi chú', x.note ? esc(x.note) : null, 'span3')}</div>`)}
      ${k.card('Nhu cầu vật tư đề xuất mua', window.SxChung.table([['Vật tư', 330], ['ĐVT', 60], ['Đề xuất mua', 110, 'r'], ['Đơn giá dự toán (đồng)', 150, 'r'], ['Thành tiền (đồng)', 150, 'r'], ['Leadtime (tuần)', 100, 'r'], ['Export License', 100, 'c']], lines,
        (r) => `<td>${NC(r.name, r.code)}</td><td>${esc(r.unit)}</td><td class="r num">${num(r.qty)}</td><td class="r num">${num(r.price)}</td><td class="r num">${num(r.qty * r.price)}</td><td class="r num">${r.lt}</td><td class="c">${r.el ? 'Có' : 'Không'}</td>`))}
      ${pr ? `<div data-sxm-hs>${k.card('Hồ sơ phê duyệt đề xuất', pr.top + pr.steps)}${k.card('Lịch sử xử lý', pr.hist)}</div>` : ''}
      <section class="vcard pad24" data-sxm-chain><div class="vcard-h"><h3>Tiến trình trên ĐTMS</h3>${x.sync ? '<span class="cap">Dữ liệu đồng bộ từ ĐTMS</span>' : ''}</div>${chainTable(x)}</section></div>`;
  }
  /* Ngữ cảnh eForm của luồng SX-MS. */
  function ctx(ref) {
    const x = byCode(ref);
    return { de: { code: x.code || '', title: x.title, project: x.project, dot: x.dot, lines: x.lines.length, totalText: num(totalOf(x)) } };
  }
  /* Nhãn đối tượng ở Việc của tôi / hồ sơ (SxFlow.objLink): tên đề xuất, kèm mã ĐXMS khi đã có — không hiện khoá nội bộ. */
  const label = (ref) => { const x = byCode(ref); return x ? `${x.title}${x.code ? ` (${x.code})` : ''}` : ref; };

  /* ---------- Gói thầu, hợp đồng (đọc ngược ĐTMS — API-02, API-03; chỉ xem) ---------- */
  function pkgRows() {
    return visible().flatMap((x) => {
      const c = chain(x);
      if (!c) return [];
      const go = (kind, code) => (c.live ? `${kind === 'GT' ? 'goi-thau' : 'hop-dong'}/${encodeURIComponent(code)}` : href(x));
      return c.pkgs.map((g) => ({ kind: 'GT', code: g[0], name: g[1], st: [g[2], g[3]], ncc: '', value: null, at: '', x, go: go('GT', g[0]) }))
        .concat(c.hd.map((h) => ({ kind: 'HD', code: h[0], name: h[1], st: [h[2], h[3]], ncc: h[4] || '', value: h[5], at: h[6] || '', x, go: go('HD', h[0]) })));
    });
  }
  function pkgList() {
    // Theo: task-management (danh sách chỉ xem, như SCR-103 Danh sách đề tài / dự án) — dữ liệu đọc ngược ĐTMS
    const k = K(), KIND = { GT: 'Gói thầu', HD: 'Hợp đồng' };
    const info = {
      scr: 'SX-10', name: 'Danh sách gói thầu, hợp đồng của dự án sản xuất', uc: 'SX-ULNL (Thông tin gói thầu, hợp đồng: Danh sách, Tìm kiếm, Xem chi tiết); SX-KS-K2 §6 API-02, API-03',
      notes: ['Chỉ xem: gói thầu và hợp đồng sinh từ các đề xuất mua sắm của dự án sau khi ĐTMS xử lý (API-02 gói thầu, API-03 hợp đồng). Mã mở thẳng màn ĐTMS khi dữ liệu là liên kết trực tiếp; dữ liệu đồng bộ (đề xuất chuyển đổi) mở đề xuất nguồn.',
        'Thật: BE phân hệ Sản xuất gọi API ĐTMS theo mã ĐXMS đã lưu; không lưu bản sao gói thầu / hợp đồng.'],
      q: ['P-249'], src: 'task-management/task-management.component · /task-management (chỉ xem)',
    };
    return k.listPage({
      id: 'sxgt', exp: 'Danh sach goi thau hop dong', title: 'Danh sách gói thầu, hợp đồng', ph: 'Tìm kiếm theo mã, tên, dự án', info,
      rows: () => pkgRows(), kwText: (r) => `${r.code} ${r.name} ${r.x.project} ${r.ncc}`,
      empty: () => ({ kind: null, project: null, code: '' }),
      match: (r, f) => (!f.kind || r.kind === f.kind) && (!f.project || r.x.project === f.project) && k.has(f.code, r.code),
      adv: (txt, sel) => `${sel('kind', 'Loại', { searchable: false, options: Object.entries(KIND).map(([value, label]) => ({ value, label })) })}
        ${sel('project', 'Dự án', { options: P().visible().map((pp) => ({ value: pp.code, label: `${pp.code} — ${pp.name}` })) })}${txt('code', 'Mã gói thầu / hợp đồng')}`,
      cols: [['Trạng thái', 170, 'c'], ['Loại', 100], ['Tên', 400], ['Dự án', 240], ['Đề xuất mua sắm', 150], ['Nhà thầu', 240], ['Giá trị (đồng)', 170, 'r'], ['Ngày ký', 120]],
      href: (r) => r.go,
      cell: (r) => `<td class="c">${badge(...r.st)}</td><td>${KIND[r.kind]}</td><td>${NC(r.name, r.code, { go: r.go, tip: 'Xem chi tiết' })}</td><td>${PJ(r.x.project)}</td>
        <td><a class="link" data-go="${href(r.x)}">${esc(r.x.code)}</a></td><td>${r.ncc ? k.clamp(r.ncc) : k.dash}</td><td class="r num">${r.value ? num(r.value) : k.dash}</td><td class="num">${r.at ? esc(dmy(r.at)) : k.dash}</td>`,
    });
  }

  /* ---------- Tab Đầu tư mua sắm của dự án (hoaidt10 09/12, thay tab Mua sắm & hợp đồng) ----------
     Bố cục theo màn Danh sách đề xuất mua sắm của ĐTMS: lọc nhanh Loại (Vật tư / Tài sản cố định) và Trạng thái (Dự thảo / Đã đề xuất / Hoàn thành), bảng đề xuất / hồ sơ của dự án.
     Nguồn: đề xuất từ MBOM của dự án (all(), trạng thái suy từ duyệt nội bộ, gửi ĐTMS, nhập kho), D.sxInvestVt (đề xuất vật tư lập trên ĐTMS), D.sxTscd (hồ sơ phê duyệt KĐT tài sản cố định).
     [Lập đề xuất mua sắm] xổ 2 lựa chọn: Vật tư / Linh kiện → màn Lập đề xuất mua sắm; Tài sản cố định → màn Thêm mới hồ sơ phê duyệt KĐT (của ĐTMS, route #/sx/du-an/<mã>/lap-dxms | lap-kdt). */
  const INV_PH = { DRAFT: ['Dự thảo', 'default'], SENT: ['Đã đề xuất', 'info'], WAIT: ['Đã đề xuất', 'info'], DONE: ['Hoàn thành', 'success'] };
  const INV_TY = { VT: ['Vật tư', 'warning'], TS: ['Tài sản cố định', 'sxi-ts'] };
  const LATE4 = ['IN_PRODUCTION', 'ACCEPTANCE', 'DONE']; // đã vào sản xuất: mục mua sắm chưa có dữ liệu coi như xong
  const msPhase = (x) => {
    if (!approved(x) || sendSt(x) !== SEND.OK) return 'DRAFT';
    const c = chain(x); if (c && c.kho && c.kho.length) return 'DONE';
    const s = dtmsSt(x); return s && s[0] === 'Đã phê duyệt' ? 'WAIT' : 'SENT';
  };
  const tscd = (p) => (D.sxTscd || {})[p.code] || [];
  function invest(p) {
    /* hoaidt10 09/12: bấm mã — Vật tư mở Chi tiết đề xuất mua sắm của ĐTMS (#/luong/<mã ĐXMS>), Tài sản cố định mở Chi tiết hồ sơ KĐT (#/ho-so-kdt/<mã hồ sơ>). Đề xuất chưa có mã ĐXMS (gửi lỗi) mở chi tiết đề xuất ở Sản xuất. */
    const own = all().filter((x) => x.project === p.code).map((x) => ({ type: 'VT', code: x.code, ref: x.ref, title: x.title, value: totalOf(x), creator: x.creator, created: x.created, phase: msPhase(x), go: x.code ? 'luong/' + encodeURIComponent(x.code) : href(x) }));
    const vt = ((D.sxInvestVt || {})[p.code] || []).map((x) => Object.assign({ type: 'VT', go: 'luong/' + encodeURIComponent(x.code) }, x));
    const ts = tscd(p).filter((x) => x.rec).map((x) => Object.assign({ type: 'TS', title: x.name, item: x.key, go: 'ho-so-kdt/' + encodeURIComponent(x.rec.code) }, x.rec));
    return own.concat(vt, ts).sort((a, b) => (a.created < b.created ? 1 : a.created > b.created ? -1 : 0));
  }
  /* Trạng thái mục bước 4 ở tab Kế hoạch: NONE Chưa bắt đầu | SENT Đã đề xuất | WAIT Chờ mua sắm | DONE Hoàn thành. part = 'VT' | 'TS' | 'TS.<hạng mục>'. */
  const ORD4 = ['NONE', 'SENT', 'WAIT', 'DONE'];
  function phase4(p, part) {
    const ph = (x) => (x.phase === 'DRAFT' ? 'NONE' : x.phase);
    if (part.startsWith('TS.')) { const it = tscd(p).find((x) => x.key === part.slice(3)); return it && it.rec ? ph(it.rec) : 'NONE'; }
    const l = part === 'VT' ? invest(p).filter((x) => x.type === 'VT' && x.phase !== 'DRAFT') : [];
    if (!l.length) return LATE4.includes(p.status) ? 'DONE' : 'NONE';
    return ORD4[Math.min(...l.map((x) => ORD4.indexOf(ph(x))))];
  }
  const INV = { type: {}, st: {}, menu: null, sub: {} };
  const EYE_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M2.5 12S5.5 5.5 12 5.5 21.5 12 21.5 12 18.5 18.5 12 18.5 2.5 12 2.5 12Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.5"/></svg>';
  const EYE = EYE_SVG;
  const nvOf = (p) => { const l = window.SxCv ? window.SxCv.all().filter((x) => x.kind === 'DV' && x.project === p.code && !x.parent) : []; return l[0] || null; };
  (function css() {
    if (document.getElementById('sxi-css')) return;
    const st = document.createElement('style'); st.id = 'sxi-css';
    st.textContent = `.sxi-f{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:12px}.sxi-f>.l{width:72px;color:#5D5E61;font-size:13px}
.sxi-pill{display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 12px;border:1px solid #DCDEE0;border-radius:99px;background:#fff;font-size:13px;color:#1A1C1E;cursor:pointer}
.sxi-pill .n{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;border-radius:99px;background:#F1F1F2;font-size:12px}
.sxi-pill.on{border-color:#FFAEAB;background:#FFF1F0;color:#D7001F;font-weight:500}.sxi-pill.on .n{background:#FFD8D6;color:#B30024}
.vbadge.sxi-ts{background:#EFE9FF;border-color:#D3C4FF;color:#5B3FB3}.sxi-code{color:#D7001F;font-weight:500}.sxi-nv .cap{display:block;margin-top:2px;color:#5D5E61;font-size:12px}
.sxi-menu .more-pop{min-width:260px}[data-sxi-bom]{margin-bottom:16px}
.sxb-steps{display:flex;align-items:flex-start;gap:12px;padding:14px 16px;margin-bottom:12px;border:1px solid #E4E7EC;border-radius:10px}.sxb-step{flex:1;display:flex;gap:10px;font-size:13px}.sxb-step .cap{color:#5D5E61;font-size:12px;margin:2px 0 4px}
.sxb-step .no{flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:#F1F1F2;color:#5D5E61;font-weight:600}
.sxb-step.done .no{background:#12B76A;color:#fff}.sxb-step.cur .no{background:#E5002D;color:#fff}.sxb-step.cur b{color:#D7001F}.sxb-sep{flex:none;width:40px;border-top:1px solid #98A2B3;margin-top:13px}
.sxb-t tr.sxb-mod td{background:#F7F8FC}.sxb-tag{font-size:11px;padding:0 6px}.sxb-t tr.sxb-foot td{background:#F9FAFB;border-top:1px solid #E4E7EC}.sxb-ok{color:#067647}[data-sxi-bom] .hd-alert{margin-bottom:12px}.sxi-top{margin-bottom:16px}.sxi-top .sxi-f:last-child{margin-bottom:0}
.sxi-range{display:flex;align-items:center;gap:8px}.sxi-range .vctl{flex:1;min-width:0}
.sxi-note{display:flex;gap:8px;align-items:center;padding:10px 14px;margin-bottom:16px;border:1px dashed #B3C4FF;border-radius:8px;background:#F4F6FF;color:#3A59AD;font-size:13px}`;
    document.head.appendChild(st);
  })();
  /* ---------- Block Danh mục vật tư (hoaidt10 10/12) ----------
     eBOM theo sản phẩm của dự án: Sản phẩm → Module → Vật tư (D.sxBom), theo màn Danh mục mua sắm theo sản phẩm (eBOM). Chỉ xem.
     3 bước: Kỹ sư khai báo danh mục → Giám đốc dự án phê duyệt → lập đề xuất mua sắm (ĐXMS). Chưa phê duyệt thì [Lập đề xuất mua sắm] › Vật tư / Linh kiện bị khoá.
     hoaidt10 10/12 (2): tab con riêng; nút Thêm mới (thêm vật tư vào module có sẵn hoặc module mới) và Phê duyệt (Giám đốc dự án) — danh mục đã duyệt thì cả hai bị khoá.
     Bổ sung / phê duyệt lưu localStorage sx-proto-bom (BU.adds[mã dự án] = [[tên module, dòng vật tư]], BU.ok[mã dự án] = { by, at }). */
  const BKEY = 'sx-proto-bom';
  let BU = { adds: {}, ok: {} };
  try { BU = Object.assign(BU, JSON.parse(localStorage.getItem(BKEY) || '{}')); } catch (e) { /* bỏ qua */ }
  const bPersist = () => { try { localStorage.setItem(BKEY, JSON.stringify(BU)); } catch (e) { /* bỏ qua */ } };
  function bomOf(p) {
    const base = (D.sxBom || {})[p.code], adds = BU.adds[p.code] || [], ok = BU.ok[p.code];
    if (!base && !adds.length) return null;
    const b = base ? Object.assign({}, base, { mods: base.mods.map((m) => [m[0], m[1], m[2].slice()]) })
      : { st: 'DRAFT', by: adds[0][2], at: D.sxToday, approver: null, fund: 'Vốn sản xuất kinh doanh', cost: 'PL2 - Chi nguyên liệu, vật liệu', avail: 200000000, mods: [] };
    adds.forEach(([mn, line]) => { let m = b.mods.find((x) => x[1] === mn); if (!m) { m = [`MD-${String(p.product).replace(/[^A-Za-z0-9]/g, '')}-${String(b.mods.length + 1).padStart(2, '0')}`, mn, []]; b.mods.push(m); } m[2].push(line); });
    if (ok) Object.assign(b, { st: 'OK', approver: ok.by, at: ok.at });
    return b;
  }
  const bomCanAdd = (p) => p.status !== 'DONE' && (isAdmin() || p.pm === pid() || D.roleOf(pid()) === 'R-SX-SUBPM');
  const bomCanOk = (p) => p.status !== 'DONE' && (isAdmin() || p.pm === pid());
  const bomOk = (p) => { const b = bomOf(p); return !!b && b.st === 'OK'; };
  const BOM_ST = { DRAFT: ['Đang khai báo', 'warning'], WAIT: ['Chờ phê duyệt', 'info'], OK: ['Đã phê duyệt', 'success'] };
  function bomBlock(p) {
    const k = K(), b = bomOf(p), c = p.code, done = !!b && b.st === 'OK';
    const nLine = b ? b.mods.reduce((a, m) => a + m[2].length, 0) : 0;
    const lock = done ? ' disabled title="Danh mục vật tư đã được phê duyệt"' : '';
    const btns = `<div class="row">${b ? badge(...BOM_ST[b.st]) : badge('Chưa khai báo', 'default')}${bomCanAdd(p) ? `<button type="button" class="vbtn secondary" data-sxb-add="${esc(c)}"${lock}>${icon('add')} Thêm mới</button>` : ''}
      ${bomCanOk(p) ? `<button type="button" class="vbtn primary" data-sxb-ok="${esc(c)}"${done ? lock : !nLine ? ' disabled title="Danh mục chưa có vật tư"' : ''}>Phê duyệt</button>` : ''}</div>`;
    if (!b) return `<section class="vcard pad24" data-sxi-bom><div class="vcard-h"><h3>Danh mục vật tư</h3>${btns}</div>
      <div class="hd-alert warning">${icon('info')}<span>Dự án chưa có danh mục vật tư (eBOM) được phê duyệt — chưa lập được đề xuất mua sắm vật tư.</span></div></section>`;
    const ok = b.st === 'OK', step = (n, t, d, st, done, cur) => `<div class="sxb-step ${done ? 'done' : cur ? 'cur' : ''}"><span class="no">${done ? '✓' : n}</span><div><b>${t}</b><div class="cap">${d}</div>${badge(...st)}</div></div>`;
    const lines = b.mods.flatMap((m) => m[2]), total = lines.reduce((a, l) => a + l[4] * l[5], 0), nProp = lines.filter((l) => l[6]).length;
    const steps = `<div class="sxb-steps">${step(1, 'Kỹ sư khai báo danh mục vật tư', `${esc(pName(b.by))} · Sản phẩm → Module → Vật tư, số lượng, giá trị dự tính`, ['Hoàn thành', 'success'], true)}<span class="sxb-sep"></span>
      ${step(2, 'Giám đốc dự án phê duyệt', ok ? `Đã duyệt · ${esc(pName(b.approver))} · ${esc(dmy(b.at))}` : 'Chưa phê duyệt', ok ? ['Hoàn thành', 'success'] : ['Chờ phê duyệt', 'info'], ok, !ok)}<span class="sxb-sep"></span>
      ${step(3, 'Lập đề xuất mua sắm (ĐXMS)', 'Chuyển danh mục vật tư sang đề xuất mua sắm', ok ? (nProp === lines.length ? ['Hoàn thành', 'success'] : ['Đang thực hiện', 'warning']) : ['Chưa thực hiện', 'default'], ok && nProp === lines.length, ok && nProp < lines.length)}</div>`;
    const alert = ok ? `<div class="hd-alert success">${icon('info')}<span>Danh mục vật tư đã được Giám đốc dự án ${esc(pName(b.approver))} phê duyệt ngày ${esc(dmy(b.at))}. Danh mục là căn cứ lập đề xuất mua sắm.</span></div>`
      : `<div class="hd-alert warning">${icon('info')}<span>Danh mục vật tư đang chờ Giám đốc dự án phê duyệt. Chỉ lập được đề xuất mua sắm vật tư khi danh mục đã được phê duyệt.</span></div>`;
    const head = `<thead><tr><th class="ord">STT</th><th style="min-width:200px">Nguồn vốn</th><th style="min-width:200px">Loại chi phí</th><th style="min-width:320px">Khoản mục chi phí</th><th style="width:70px">ĐVT</th><th class="r" style="min-width:150px">Còn lại khả dụng</th><th class="r" style="min-width:120px">Số lượng đề xuất</th><th class="r" style="min-width:150px">Giá trị dự tính (đồng)</th><th style="min-width:160px">Đề xuất mua sắm</th></tr></thead>`;
    const body = b.mods.map(([mc, mn, ls], i) => `<tr class="sxb-mod"><td class="ord">1.${i + 1}</td><td colspan="8"><span class="vbadge info sxb-tag">Module</span> <b>${esc(mc)}</b> <b>${esc(mn)}</b> <span class="faint">· ${ls.length} vật tư</span></td></tr>`
      + ls.map(([vc, vn, spec, dvt, qty, price, dx], j) => `<tr><td class="ord">1.${i + 1}.${j + 1}</td><td>${esc(b.fund)}</td><td>${esc(b.cost)}</td><td>${esc(vn)}<div class="faint">${esc(vc)} · ${esc(spec)}</div></td><td>${esc(dvt)}</td>
        <td class="r num">${num(b.avail)} đồng</td><td class="r num">${num(qty)}</td><td class="r num">${num(qty * price)}</td>
        <td>${dx ? `<a class="link sxi-code" data-sxi-open="luong/${encodeURIComponent(dx)}" data-sxi-code="${esc(c)}" title="Xem chi tiết đề xuất mua sắm">${esc(dx)}</a>` : '<span class="faint">Chưa đề xuất</span>'}</td></tr>`).join('')).join('');
    const foot = `<tr class="sxb-foot"><td colspan="7" class="r"><b>Tổng giá trị dự tính</b></td><td class="r num"><b>${num(total)} đồng</b></td><td></td></tr>
      <tr class="sxb-foot"><td colspan="7" class="r"><b>Còn lại khả dụng</b></td><td class="r num"><b class="${b.avail - total < 0 ? 't-err' : 'sxb-ok'}">${num(b.avail - total)} đồng</b></td><td></td></tr>`;
    return `<section class="vcard pad24" data-sxi-bom><div class="vcard-h"><h3>Danh mục vật tư</h3>${btns}</div>${steps}${alert}
      <h4 class="ginfo-sub">Sản phẩm ${esc(p.product)} → Module → Vật tư <span class="faint" style="font-weight:400">· ${lines.length} vật tư · ${b.mods.length} module</span></h4>
      <div class="vtable-vp"><table class="vtable sxb-t">${head}<tbody>${body}${foot}</tbody></table></div></section>`;
  }
  function projectTab(p) {
    const k = K(), rows = invest(p), c = p.code;
    const can = p.status !== 'DONE' && (isAdmin() || p.pm === pid());
    const ty = INV.type[c] || 'all', st = INV.st[c] || 'all';
    const stKey = (x) => (x.phase === 'WAIT' ? 'SENT' : x.phase);
    const byTy = rows.filter((x) => ty === 'all' || x.type === ty);
    const pill = (attr, v, cur, label, n) => `<button type="button" class="sxi-pill ${cur === v ? 'on' : ''}" ${attr}="${v}" data-sxi-code="${esc(c)}" aria-pressed="${cur === v}">${esc(label)} <span class="n">${n}</span></button>`;
    const filters = `<div class="sxi-f" data-sxi-types><span class="l">Loại</span>${pill('data-sxi-type', 'all', ty, 'Tất cả loại', rows.length)}${pill('data-sxi-type', 'VT', ty, 'Vật tư', rows.filter((x) => x.type === 'VT').length)}${pill('data-sxi-type', 'TS', ty, 'Tài sản cố định', rows.filter((x) => x.type === 'TS').length)}</div>
      <div class="sxi-f" data-sxi-sts><span class="l">Trạng thái</span>${['DRAFT', 'SENT', 'DONE'].map((s) => pill('data-sxi-st', s, st, INV_PH[s][0], byTy.filter((x) => stKey(x) === s).length)).join('')}</div>`;
    /* hoaidt10 10/12: bỏ ô "Tất cả" của Trạng thái — bấm lại trạng thái đang chọn để bỏ lọc. */
    const list = byTy.filter((x) => st === 'all' || stKey(x) === st);
    const nv = nvOf(p);
    const nvCell = nv ? `<div class="sxi-nv"><b>${esc(nv.code)}</b><span class="cap">${esc(nv.title)}</span></div>` : `<div class="sxi-nv"><b>${esc(p.code)}</b><span class="cap">${esc(p.name)}</span></div>`;
    const menu = INV.menu === c;
    const btn = can ? `<div class="more dt-sync sxi-menu"><button type="button" class="vbtn primary" data-sxi-menu="${esc(c)}" aria-expanded="${menu}">${icon('add')} Lập đề xuất mua sắm ${icon('chev')}</button>
      ${menu ? `<div class="more-pop" data-sxi-pop>${bomOk(p) ? `<button type="button" class="vbtn ghost" data-sxi-go="sx/du-an/${encodeURIComponent(c)}/lap-dxms">Vật tư / Linh kiện</button>`
        : '<button type="button" class="vbtn ghost" disabled title="Danh mục vật tư chưa được phê duyệt — chưa lập được đề xuất mua sắm vật tư">Vật tư / Linh kiện <span class="faint">(chờ phê duyệt danh mục)</span></button>'}
        <button type="button" class="vbtn ghost" data-sxi-go="sx/du-an/${encodeURIComponent(c)}/lap-kdt">Tài sản cố định</button></div>` : ''}</div>` : '';
    /* Mã / icon mở màn ĐTMS qua data-sxi-open: ghi nhớ tab này để nút ← của màn ĐTMS quay về (RET bên dưới). */
    const view = (x) => `<button type="button" class="vbtn icon ghost" aria-label="Xem chi tiết" title="Xem chi tiết" data-sxi-open="${x.go}" data-sxi-code="${esc(c)}">${EYE}</button>`;
    /* hoaidt10 10/12: 3 tab con — Danh mục vật tư, Danh sách đề xuất mua sắm, Tiến độ VTLK (đã giao / dự kiến giao / bị chậm theo từng hợp đồng mua sắm của dự án, SxKq.vtlkBlock). */
    const sub = INV.sub[c] || 'bom';
    const nav = `<nav class="tabs dx-tabs cg-sub" role="tablist">${[['bom', 'Danh mục vật tư'], ['dx', 'Danh sách đề xuất mua sắm'], ['vtlk', 'Tiến độ VTLK']].map(([v, l]) => `<button type="button" class="tab ${sub === v ? 'on' : ''}" role="tab" aria-selected="${sub === v}" data-sxi-sub="${esc(c)}|${v}">${l}</button>`).join('')}</nav>`;
    if (sub === 'vtlk') return `<div data-sx-ms>${nav}<div data-sxi-vtlk>${window.SxKq ? window.SxKq.vtlkBlock(p) : ''}</div></div>`;
    if (sub === 'bom') return `<div data-sx-ms>${nav}${bomBlock(p)}</div>`;
    return `<div data-sx-ms>${nav}
      <section class="vcard pad24" data-sxi-dx><div class="vcard-h"><h3>Danh sách đề xuất mua sắm</h3>${btn}</div>
        ${filters}
        ${window.SxChung.table([['Thao tác', 80, 'c'], ['Trạng thái', 130], ['Loại', 140], ['Mã đề xuất / hồ sơ', 170], ['Tên đề xuất mua sắm', 380], ['Đề tài / nhiệm vụ', 380], ['Giá trị đề xuất (đồng)', 170, 'r'], ['Người tạo', 160], ['Ngày tạo', 110]], list,
    (x) => `${window.SxChung.acts(view(x))}<td>${badge(...INV_PH[x.phase])}</td><td>${badge(...INV_TY[x.type])}</td>
      <td>${x.code ? `<a class="link sxi-code" data-sxi-open="${x.go}" data-sxi-code="${esc(c)}" title="${x.type === 'TS' ? 'Xem chi tiết hồ sơ' : 'Xem chi tiết đề xuất mua sắm'}">${esc(x.code)}</a>` : '<span class="faint">Chưa có mã ĐXMS</span>'}</td><td>${k.clamp(x.title)}</td><td>${nvCell}</td>
      <td class="r num">${num(x.value)}</td><td>${k.clamp(pName(x.creator))}</td><td class="num">${esc(dmy(x.created))}</td>`)}</section></div>`;
  }
  /* ---------- Menu Đầu tư mua sắm (hoaidt10 10/12) ----------
     Tổng hợp đề xuất / hồ sơ của mọi dự án trong phạm vi xem — cùng nguồn và bố cục với tab Đầu tư mua sắm của dự án (invest), thêm cột Dự án (tên, mã dưới).
     Chỉ xem: không Thêm mới / Sửa / Xoá (lập đề xuất ở tab của dự án). Cột Đề xuất mua sắm hiện 2 dòng: mã (link sang màn ĐTMS), tên.
     Tìm kiếm nâng cao: Đề xuất mua sắm (mã / tên), Dự án, Loại, Trạng thái, Đề tài / nhiệm vụ, Giá trị đề xuất (từ – đến, đồng), Người tạo. */
  const ALL_ID = 'sxinv';
  const nvText = (p) => { const nv = nvOf(p); return nv ? [nv.code, nv.title] : [p.code, p.name]; };
  function investAll() {
    const k = K();
    const stKey = (x) => (x.phase === 'WAIT' ? 'SENT' : x.phase);
    const base = P().visible().flatMap((p) => invest(p).map((x) => Object.assign({}, x, { project: p.code, projectName: p.name, nv: nvText(p), creatorN: pName(x.creator) })))
      .sort((a, b) => (a.created < b.created ? 1 : a.created > b.created ? -1 : 0));
    /* hoaidt10 10/12: menu không có ô thống kê Loại / Trạng thái — lọc bằng Tìm kiếm nâng cao. */
    const L = k.LST[ALL_ID], d = L ? L.d : {};
    const numIn = (f, ph) => `<input class="vctl num" inputmode="numeric" data-tf="${ALL_ID}:${f}" maxlength="18" placeholder="${ph}" value="${esc(d[f] || '')}">`;
    const toNum = (v) => { const s = String(v == null ? '' : v).replace(/[^0-9]/g, ''); return s ? Number(s) : null; };
    const info = { scr: 'SX-24', name: 'Danh sách đầu tư mua sắm', uc: 'Góp ý hoaidt10 10/12 — tổng hợp tab Đầu tư mua sắm của các dự án sản xuất',
      notes: ['Tổng hợp đề xuất mua sắm vật tư / linh kiện (ĐXMS trên ĐTMS) và hồ sơ phê duyệt KĐT tài sản cố định của <b>mọi dự án trong phạm vi xem</b> — cùng nguồn với tab Đầu tư mua sắm của Chi tiết dự án.',
        'Chỉ xem: không Thêm mới, Sửa, Xoá — lập đề xuất ở tab Đầu tư mua sắm của dự án. Bấm mã: Vật tư mở Chi tiết đề xuất mua sắm, Tài sản cố định mở Chi tiết hồ sơ KĐT (màn ĐTMS); nút ← quay lại danh sách này.',
        'Không có ô thống kê Loại / Trạng thái (góp ý 10/12) — lọc bằng Tìm kiếm nâng cao theo Đề xuất mua sắm (mã / tên), Dự án, Loại, Trạng thái, Đề tài / nhiệm vụ, Giá trị đề xuất (đồng, từ – đến), Người tạo.'], q: [] };
    return '' + k.listPage({
      id: ALL_ID, exp: 'Danh sach dau tu mua sam', title: 'Danh sách đầu tư mua sắm', ph: 'Tìm kiếm theo mã, tên đề xuất, dự án', info,
      rows: () => base, kwText: (x) => `${x.code || ''} ${x.title} ${x.project} ${x.projectName}`,
      empty: () => ({ q: '', project: null, type: null, st: [], nv: '', vmin: '', vmax: '', creator: null }),
      match: (x, f) => { const a = toNum(f.vmin), b = toNum(f.vmax);
        return k.has(f.q, `${x.code || ''} ${x.title}`) && (!f.project || x.project === f.project) && (!f.type || x.type === f.type) && k.inSet(f.st, stKey(x)) && k.has(f.nv, x.nv.join(' '))
          && (a == null || x.value >= a) && (b == null || x.value <= b) && (!f.creator || x.creator === f.creator); },
      adv: (txt, sel) => `${txt('q', 'Đề xuất mua sắm').replace(/placeholder="[^"]*"/, 'placeholder="Nhập mã hoặc tên đề xuất"')}
        ${sel('project', 'Dự án', { options: P().visible().map((p) => ({ value: p.code, label: `${p.code} — ${p.name}` })) })}
        ${sel('type', 'Loại', { searchable: false, options: Object.entries(INV_TY).map(([value, v]) => ({ value, label: v[0] })) })}
        ${sel('st', 'Trạng thái', { multi: true, searchable: false, options: ['DRAFT', 'SENT', 'DONE'].map((s) => ({ value: s, label: INV_PH[s][0] })) })}
        ${txt('nv', 'Đề tài / nhiệm vụ').replace(/placeholder="[^"]*"/, 'placeholder="Nhập mã hoặc tên đề tài / nhiệm vụ"')}
        <div class="vfield"><div class="lr"><label>Giá trị đề xuất (đồng)</label></div><div class="sxi-range">${numIn('vmin', 'Từ')}<span>-</span>${numIn('vmax', 'Đến')}</div></div>
        ${sel('creator', 'Người tạo', { options: [...new Set(base.map((x) => x.creator).filter(Boolean))].map((id) => ({ value: id, label: pName(id) })) })}`,
      cols: [['Thao tác', 80, 'c'], ['Trạng thái', 130], ['Loại', 140], ['Đề xuất mua sắm', 360], ['Dự án', 300], ['Đề tài / nhiệm vụ', 320], ['Giá trị đề xuất (đồng)', 170, 'r'], ['Người tạo', 160], ['Ngày tạo', 110]],
      href: (x) => x.go,
      cell: (x) => `${window.SxChung.acts(`<button type="button" class="vbtn icon ghost" aria-label="Xem chi tiết" title="Xem chi tiết" data-sxi-open="${x.go}" data-sxi-back="#/sx/dau-tu-mua-sam">${EYE}</button>`)}
        <td>${badge(...INV_PH[x.phase])}</td><td>${badge(...INV_TY[x.type])}</td>
        <td><div class="sxi-nv">${x.code ? `<a class="link sxi-code" data-sxi-open="${x.go}" data-sxi-back="#/sx/dau-tu-mua-sam" title="${x.type === 'TS' ? 'Xem chi tiết hồ sơ' : 'Xem chi tiết đề xuất mua sắm'}">${esc(x.code)}</a>` : '<span class="faint">Chưa có mã ĐXMS</span>'}<span class="cap">${esc(x.title)}</span></div></td>
        <td>${PJ(x.project)}</td><td><div class="sxi-nv"><b>${esc(x.nv[0])}</b><span class="cap">${esc(x.nv[1])}</span></div></td>
        <td class="r num">${num(x.value)}</td><td>${k.clamp(x.creatorN)}</td><td class="num">${esc(dmy(x.created))}</td>`,
    }).replace('<div class="pg">', '<div class="pg" data-sxi-list>');
  }
  /* ---------- Màn điều hướng sang ĐTMS từ [Lập đề xuất mua sắm] (bản tượng trưng của màn ĐTMS) ----------
     lap-dxms: Lập đề xuất mua sắm (vật tư / linh kiện) — theo màn Lập đề xuất mua sắm của ĐTMS (luong.js), Đề tài / dự án chọn sẵn dự án.
     lap-kdt: Thêm mới hồ sơ phê duyệt KĐT (tài sản cố định) — theo màn Thêm mới hồ sơ phê duyệt KĐT (kdt.js), bảng bóc tách kế thừa từ hồ sơ chủ trương, dòng = hạng mục TSCĐ của dự án. */
  function investForm(code, kind) {
    const p = P().byCode(code), k = K();
    if (!p) return window.Screens.phanHe({ label: 'Dự án sản xuất', notes: [] }, null);
    const back = `sx/du-an/${encodeURIComponent(p.code)}/ms`, isTs = kind === 'lap-kdt';
    const title = isTs ? 'Thêm mới hồ sơ phê duyệt KĐT' : 'Lập đề xuất mua sắm';
    /* hoaidt10 10/12: mở thẳng route khi danh mục vật tư chưa được phê duyệt — chặn. */
    if (!isTs && !bomOk(p)) return `<div class="pg">${head({ title, back, lg: true })}${k.emptyCard('Danh mục vật tư chưa được phê duyệt', 'Chỉ lập được đề xuất mua sắm vật tư khi danh mục vật tư của dự án đã được Giám đốc dự án phê duyệt.')}</div>`;
    const info = {
      scr: 'SCR-SX-01', name: title + ' (mở từ tab Đầu tư mua sắm của dự án sản xuất)', uc: 'hoaidt10 09/12 — tab Đầu tư mua sắm, nút Lập đề xuất mua sắm',
      notes: [isTs ? 'Chọn <b>Tài sản cố định</b> ở nút [Lập đề xuất mua sắm] → điều hướng sang màn <b>"Thêm mới hồ sơ phê duyệt KĐT"</b> của phân hệ Đầu tư mua sắm. Màn ở đây là bản tượng trưng; khi làm thật mở thẳng màn của ĐTMS, truyền mã dự án để chọn sẵn và bóc tách các hạng mục tài sản cố định của dự án.'
        : 'Chọn <b>Vật tư / Linh kiện</b> ở nút [Lập đề xuất mua sắm] → điều hướng sang màn <b>"Lập đề xuất mua sắm"</b> của phân hệ Đầu tư mua sắm. Màn ở đây là bản tượng trưng; khi làm thật mở thẳng màn của ĐTMS, truyền mã dự án để chọn sẵn Đề tài / dự án và bóc tách chi phí vật tư từ dự toán.',
      'Lưu nháp / Gửi xong quay về tab Đầu tư mua sắm của dự án; đề xuất / hồ sơ mới hiện trong danh sách và cập nhật trạng thái mục bước 4 ở tab Kế hoạch.'],
      q: [], src: isTs ? 'ĐTMS — Thêm mới hồ sơ phê duyệt KĐT (kdt.js)' : 'ĐTMS — Lập đề xuất mua sắm (luong.js)',
    };
    const right = `<button type="button" class="vbtn secondary grey" data-go="${back}">Huỷ</button><button type="button" class="vbtn secondary" data-sxi-save="${back}">Lưu nháp</button><button type="button" class="vbtn primary" data-sxi-send="${back}">Gửi</button>`;
    const inp = (v, ph, dis) => `<input class="vctl" ${v ? `value="${esc(v)}"` : ''} placeholder="${esc(ph || '')}" ${dis ? 'disabled' : ''}>`;
    const sel = (id, v, opts, ph, dis) => vSelect({ id, value: v, placeholder: ph, searchable: false, disabled: !!dis, options: opts.map((x) => ({ value: x, label: x })), onChange: () => {} });
    const proj = `${p.code} — ${p.name}`;
    const note = `<div class="sxi-note" data-sxi-note>${icon('info')}<span>Điều hướng sang màn "${esc(title)}"</span></div>`;
    if (!isTs) {
      return `<div class="pg" data-sxi-form="dxms">${head({ title, back, lg: true, info, right })}${note}
        <section class="vcard"><h3>Căn cứ và nội dung mua sắm — Bóc tách hạng mục</h3>
          ${k.field('Đề tài / dự án', sel('sxi-proj', proj, [proj], 'Chọn đề tài / dự án', true), { req: true })}
          <p class="cap">Chọn Đề tài / dự án để bóc tách chi phí từ dự toán.</p></section>
        <section class="vcard"><h3>Thông tin chung</h3><div class="grid3">
          ${k.field('Mã ĐXMS', inp('', 'Hệ thống tự sinh', true))}${k.field('Tên đề xuất mua sắm', inp('', 'Ví dụ: Đề xuất mua sắm cho dự án A'), { req: true, cls: 'span2' })}
          ${k.field('Nhóm mục đích mua sắm', sel('sxi-g', null, ['Phục vụ sản xuất', 'Phục vụ nghiên cứu'], 'Chọn nhóm mục đích'), { req: true })}
          ${k.field('Nguồn vốn', sel('sxi-nv', null, ['Vốn sản xuất kinh doanh', 'Quỹ phát triển khoa học công nghệ'], 'Chọn nguồn vốn'), { req: true })}
          ${k.field('Đơn vị đề xuất', sel('sxi-dv', null, [p.unit || 'Trung tâm Sản xuất'], 'Chọn đơn vị đề xuất'), { req: true })}
          ${k.field('Căn cứ đã được phê duyệt', sel('sxi-cc', 'Chưa phê duyệt', ['Chưa phê duyệt', 'Đã phê duyệt']), { req: true })}
          ${k.field('Giá trị dự kiến (đồng)', inp('', 'Nhập giá trị dự kiến'))}
          ${k.field('Mức ưu tiên', sel('sxi-ut', 'Thường', ['Thường', 'Khẩn']), { req: true })}
          ${k.field('Mật', sel('sxi-mat', 'Không', ['Không', 'Mật']))}
          ${k.field('Hình thức trình ký', sel('sxi-tk', 'VOffice', ['VOffice', 'MySign']), { req: true })}
          ${k.field('Đợt mua sắm', inp('', 'Nhập số đợt'))}
          ${k.field('Thời gian thực hiện', inp('', 'Ví dụ: 01/2027 – 09/2027'))}
          ${k.field('Cấp phê duyệt', inp('', 'Xác định theo giá trị báo giá (bước 10)', true))}
          ${k.field('Người tạo', inp(pName(pid()), '', true))}</div></section>
        <section class="vcard"><div class="vcard-h"><h3>Căn cứ pháp lý</h3><button type="button" class="vbtn secondary">${icon('upload')} Tải file lên</button></div>
          ${k.table([['Thao tác', 100, 'c'], ['Tên tài liệu', 380], ['Loại tài liệu căn cứ', 300], ['Gắn vào', 200], ['Ngày tạo', 130]], [], () => '')}</section></div>`;
    }
    const items = tscd(p).length ? tscd(p) : [{ key: 'TS1', name: 'Thiết bị, máy đo chuyên dụng', rec: null }];
    const val = (x) => (x.rec ? x.rec.value : 850000000);
    const total = items.reduce((a, x) => a + val(x), 0), y = String(D.sxToday || '2026').slice(0, 4);
    const hsct = `HS-${y}-0150 — KĐT-${y}-0023 · Đầu tư tài sản cố định dự án ${p.code} — ${num(total)} VNĐ`;
    const rowsT = items.map((x) => ({ x, v: val(x) }));
    return `<div class="pg" data-sxi-form="kdt">${head({ title, back, lg: true, info, right })}${note}
      <section class="vcard"><h3>Căn cứ và nội dung KĐT — Bóc tách hạng mục</h3>
        ${k.field('Hồ sơ chủ trương', sel('sxi-hsct', hsct, [hsct], 'Chọn hồ sơ chủ trương'), { req: true })}
        <p class="cap">Kế thừa từ hồ sơ chủ trương HS-${y}-0150</p>
        ${k.table([['Mã đề tài / dự án', 150], ['Nguồn vốn', 200], ['Loại chi phí', 220], ['Khoản mục chi phí', 300], ['ĐVT', 70], ['Còn lại khả dụng', 160, 'r'], ['SL còn được mua', 130, 'r'], ['Số lượng đề xuất', 140], ['Giá trị dự tính (VNĐ)', 170], ['Hình thành gói thầu', 150]], rowsT,
    (r) => `<td>${esc(p.code)}</td><td>Vốn sản xuất kinh doanh</td><td>PL2 - Chi phí vật tư thiết bị</td><td>${k.clamp(r.x.name)}</td><td>Bộ</td><td class="r num">${num(r.v)} VNĐ</td><td class="r num">1 Bộ</td>
      <td><input class="vctl" value="1" disabled></td><td><input class="vctl" value="${num(r.v)}" disabled></td><td>${k.dash}</td>`)}</section>
      <section class="vcard"><h3>Thông tin chung</h3><div class="grid3">
        ${k.field('Mã hồ sơ', inp('', 'Hệ thống tự sinh', true))}${k.field('Tên hồ sơ', inp(`Đầu tư tài sản cố định dự án ${p.name}`, ''), { req: true, cls: 'span2' })}
        ${k.field('Loại hồ sơ', sel('sxi-lhs', 'Phê duyệt KĐT', ['Phê duyệt KĐT'], '', true), { req: true })}
        ${k.field('Tờ trình chủ trương đã phê duyệt', inp(`150/TTr-TTVT — ngày 27/11/${y}`, '', true))}
        ${k.field('Tổng mức vốn KĐT (VNĐ)', inp(num(total), '', true), { req: true })}
        ${k.field('Đơn vị đề xuất', inp(p.unit || 'Trung tâm Sản xuất', '', true))}${k.field('Người tạo', inp(pName(pid()), '', true))}${k.field('Ngày tạo', inp(dmy(D.sxToday), '', true))}
        ${k.field('Lĩnh vực', sel('sxi-lv', 'Viễn thông - CNTT', ['Viễn thông - CNTT'], '', true))}
        ${k.field('Loại khoản đầu tư', sel('sxi-lk', 'Sản xuất kinh doanh', ['Sản xuất kinh doanh'], '', true))}
        ${k.field('Tính chất tài sản', sel('sxi-tc', 'Cần tích hợp hệ thống trước khi sử dụng', ['Cần tích hợp hệ thống trước khi sử dụng'], '', true))}
        ${k.field('Hình thành tài sản cố định', sel('sxi-ht', 'Theo hồ sơ chủ trương', ['Theo hồ sơ chủ trương'], '', true))}
        ${k.field('Thời gian thực hiện', `<div class="row">${inp(dmy(p.start), '')}<span>-</span>${inp(dmy(p.end), '')}</div>`)}
        ${k.field('Mật', sel('sxi-mat2', 'Không', ['Không', 'Mật']))}
        ${k.field('Mục tiêu', `<textarea class="vctl" rows="2">Đầu tư tài sản cố định phục vụ sản xuất ${esc(p.product)} của dự án ${esc(p.code)}.</textarea>`, { cls: 'span3' })}</div></section></div>`;
  }
  /* hoaidt10 09/12: mở Chi tiết đề xuất mua sắm / Chi tiết hồ sơ KĐT (ĐTMS) từ tab Đầu tư mua sắm → nút ← của màn đó về lại tab Đầu tư mua sắm của dự án.
     RET = { to: đường dẫn màn ĐTMS, back: tab dự án }; còn hiệu lực khi đang ở màn đó hoặc màn con (vd /bpmn), sang màn khác thì bỏ. Không sửa file dùng chung. */
  let RET = null;
  const dec = (h) => { try { return decodeURIComponent(String(h || '').replace(/^#\/?/, '')); } catch (err) { return String(h || ''); } };
  window.addEventListener('hashchange', () => { if (RET && !dec(location.hash).startsWith(RET.to) && dec(location.hash) !== dec(RET.back)) RET = null; });
  document.addEventListener('click', (e) => {
    if (!RET || !e.target.closest) return;
    const b = e.target.closest('.pg-head .vbtn.back');
    if (!b || dec(location.hash) !== RET.to) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const back = RET.back; RET = null; location.hash = back;
  }, true);
  /* Menu Đầu tư mua sắm: bấm dòng (không qua mã / icon) cũng nhớ danh sách để nút ← của màn ĐTMS quay về. */
  document.addEventListener('click', (e) => {
    const r = e.target.closest && e.target.closest('[data-sxi-list] tr.click[data-go]');
    if (r && !e.target.closest('[data-sxi-open]')) RET = { to: dec(r.dataset.go), back: '#/sx/dau-tu-mua-sam' };
  }, true);
  document.addEventListener('click', (e) => {
    const t = e.target; if (!t.closest) return;
    const o = t.closest('[data-sxi-open]');
    if (o) { e.preventDefault(); e.stopImmediatePropagation(); RET = { to: dec(o.dataset.sxiOpen), back: o.dataset.sxiBack || '#/sx/du-an/' + encodeURIComponent(o.dataset.sxiCode) + '/ms' }; location.hash = '#/' + o.dataset.sxiOpen; return; }
    const sb = t.closest('[data-sxi-sub]');
    if (sb) { const [cc, v] = sb.dataset.sxiSub.split('|'); INV.sub[cc] = v; INV.menu = null; rerender(); return; }
    const m = t.closest('[data-sxi-menu]');
    if (m) { INV.menu = INV.menu === m.dataset.sxiMenu ? null : m.dataset.sxiMenu; rerender(); return; }
    const g = t.closest('[data-sxi-go]');
    if (g) { INV.menu = null; location.hash = '#/' + g.dataset.sxiGo; return; }
    if (INV.menu && !t.closest('.sxi-menu')) { INV.menu = null; rerender(); }
    const ty = t.closest('[data-sxi-type]');
    if (ty) { INV.type[ty.dataset.sxiCode] = ty.dataset.sxiType; INV.st[ty.dataset.sxiCode] = 'all'; rerender(); return; }
    const s = t.closest('[data-sxi-st]');
    if (s) { const c = s.dataset.sxiCode; INV.st[c] = INV.st[c] === s.dataset.sxiSt ? 'all' : s.dataset.sxiSt; rerender(); return; }
    const sv = t.closest('[data-sxi-save], [data-sxi-send]');
    if (sv) { toast(sv.dataset.sxiSave ? '<b>Thành công</b><br>Lưu nháp thành công!' : '<b>Thành công</b><br>Gửi thành công!'); location.hash = '#/' + (sv.dataset.sxiSave || sv.dataset.sxiSend); }
  });

  async function delP(ref) {
    const x = byCode(ref);
    if (!x || !canDelP(x)) return;
    const yes = await window.Catalog.confirm({ sev: 'danger', title: 'Bạn chắc chắn muốn xoá không?', desc: `Bạn có chắc chắn muốn xóa đề xuất mua sắm: ${x.title} không?`, hl: x.title, cancel: 'Hủy', ok: 'Xoá' });
    if (!yes) return;
    U.props = U.props.filter((y) => y.ref !== x.ref);
    if (D.sxProposals.some((y) => (y.ref || y.code) === x.ref)) U.del = (U.del || []).concat(x.ref);
    persist();
    P().log(x.project, 'Xoá đề xuất mua sắm', x.title); // chỉ Nháp chưa gửi phê duyệt — chưa có gì trên ĐTMS
    toast('<b>Thành công</b><br>Xoá đề xuất mua sắm thành công');
    if (location.hash !== '#/sx/mua-sam') location.hash = '#/sx/mua-sam'; else rerender();
  }
  /* ---------- Danh mục vật tư: Thêm mới, Phê duyệt ---------- */
  function bomAdd(code) {
    const p = P().byCode(code); if (!p || !bomCanAdd(p) || bomOk(p)) return;
    const mods = (bomOf(p) || { mods: [] }).mods.map((m) => m[1]);
    const f = (id, label, req, extra) => `<div class="vfield"><div class="lr"><label for="${id}">${label}</label>${req ? '<span class="req">*</span>' : ''}</div>${extra || `<input class="vctl" id="${id}" maxlength="255">`}<div class="msg" hidden></div></div>`;
    const m = vModal({ title: 'Thêm vật tư vào danh mục', size: 'md', body: `<div class="grid2" data-sxb-form>
        <div class="span2">${f('sxb-mod', 'Module', true, `<input class="vctl" id="sxb-mod" list="sxb-mods" maxlength="255" placeholder="Chọn module có sẵn hoặc nhập module mới"><datalist id="sxb-mods">${mods.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`)}</div>
        ${f('sxb-code', 'Mã vật tư', true)}${f('sxb-name', 'Tên vật tư', true)}<div class="span2">${f('sxb-spec', 'Thông số kỹ thuật', false)}</div>
        ${f('sxb-dvt', 'ĐVT', true)}${f('sxb-qty', 'Số lượng đề xuất', true, '<input class="vctl num" id="sxb-qty" inputmode="numeric" maxlength="9">')}
        ${f('sxb-price', 'Đơn giá dự tính (đồng)', true, '<input class="vctl num" id="sxb-price" inputmode="numeric" maxlength="15">')}</div>`,
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" id="sxb-save">Lưu</button>' });
    const q = (id) => m.el.querySelector('#' + id), val = (id) => q(id).value.trim(), n = (id) => Number(val(id).replace(/[^0-9]/g, '')) || 0;
    q('sxb-save').onclick = () => {
      let bad = false;
      [['sxb-mod', 'Module'], ['sxb-code', 'Mã vật tư'], ['sxb-name', 'Tên vật tư'], ['sxb-dvt', 'ĐVT'], ['sxb-qty', 'Số lượng đề xuất'], ['sxb-price', 'Đơn giá dự tính']].forEach(([id, l]) => {
        const fl = q(id).closest('.vfield'), e = fl.querySelector('.msg'), miss = id === 'sxb-qty' || id === 'sxb-price' ? n(id) <= 0 : !val(id);
        fl.classList.toggle('invalid', miss); e.hidden = !miss; e.textContent = miss ? `Bạn cần nhập ${l}.` : ''; bad = bad || miss;
      });
      if (bad) return;
      (BU.adds[code] || (BU.adds[code] = [])).push([val('sxb-mod'), [val('sxb-code'), val('sxb-name'), val('sxb-spec'), val('sxb-dvt'), n('sxb-qty'), n('sxb-price'), null], pid()]);
      bPersist(); m.close();
      P().log(code, 'Thêm vật tư vào danh mục vật tư', `${val('sxb-code')} — ${val('sxb-name')}`);
      toast('<b>Thành công</b><br>Thêm mới thành công!'); rerender();
    };
  }
  async function bomApprove(code) {
    const p = P().byCode(code), b = p && bomOf(p); if (!b || !bomCanOk(p) || b.st === 'OK') return;
    const yes = await window.Catalog.confirm({ sev: 'info', title: 'Phê duyệt danh mục vật tư?', desc: `Phê duyệt danh mục vật tư của dự án ${p.name}. Sau khi phê duyệt, danh mục không bổ sung được và là căn cứ lập đề xuất mua sắm.`, hl: p.name, cancel: 'Hủy', ok: 'Phê duyệt' });
    if (!yes) return;
    BU.ok[code] = { by: pid(), at: D.sxToday }; bPersist();
    P().log(code, 'Phê duyệt danh mục vật tư', p.name);
    toast('<b>Thành công</b><br>Phê duyệt thành công!'); rerender();
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-sxb-add], [data-sxb-ok]'); if (!a || a.disabled) return;
    if (a.dataset.sxbAdd) bomAdd(a.dataset.sxbAdd); else bomApprove(a.dataset.sxbOk);
  });
  /* ---------- Sự kiện ---------- */
  document.addEventListener('submit', (e) => { if (e.target.closest && e.target.closest('[data-sxm-form]')) { e.preventDefault(); send(); } });
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t.closest) return;
    if (t.closest('[data-sxm-save]')) { saveDraft(); return; }
    const sb = t.closest('[data-sxm-submit]');
    if (sb) { submitDlg(sb.dataset.sxmSubmit); return; }
    const dl = t.closest('[data-sxm-del]');
    if (dl) { e.stopImmediatePropagation(); delP(dl.dataset.sxmDel); return; }
    const rs = t.closest('[data-sxm-resend]');
    if (rs) { e.stopImmediatePropagation(); resend(rs.dataset.sxmResend); return; } // không để dòng (data-go) mở chi tiết
    if (t.closest('[data-sxm-stock]')) { keep(); U.stockAt = `${dmy(D.sxToday)} ${new Date().toTimeString().slice(0, 5)}`; persist(); toast('Đã cập nhật tồn kho khả dụng từ ERP Kho TCT.', 'success'); rerender(); }
  });
  document.addEventListener('change', (e) => {
    const on = e.target.closest && e.target.closest('[data-sxm-on]');
    if (on) { keep(); const r = F.v.rows.find((x) => x.code === on.dataset.sxmOn); if (r) r.on = on.checked; delete F.err.lines; rerender(); return; }
    const q = e.target.closest && e.target.closest('[data-sxm-qty]');
    if (q) { keep(); rerender(); }
  });

  function route(parts) {
    if (parts[0] === 'goi-thau-hd') return pkgList();
    const [, a, b] = parts;
    if (a === 'create') return form(null);
    if (a && b === 'edit') return form(decodeURIComponent(a));
    if (a) { const c = decodeURIComponent(a); return !byCode(c) && /^ĐXMS/.test(c) && window.Luong ? window.Luong.detailSx(c) : detail(c); }
    /* Góp ý 27/11: menu Đề xuất mua sắm — một mã (mã ĐXMS, có khi được duyệt và gửi), một tên; cột Trạng thái phê duyệt (duyệt nội bộ) và Trạng thái gửi ĐTMS. */
    return list();
  }
  function enter(parts) {
    if (parts[0] !== 'mua-sam') return;
    if (parts[1] === 'create') { if (parts[2] === 'dm') resetForm(null, null, decodeURIComponent(parts[3] || '')); else resetForm(null, parts[2] ? decodeURIComponent(parts[2]) : null); }
    else if (parts[2] === 'edit') resetForm(decodeURIComponent(parts[1]));
  }
  function reset() { U = blank(); persist(); BU = { adds: {}, ok: {} }; bPersist(); }

  window.SxMs = { route, enter, reset, all, byCode, chain, projectTab, invest, investAll, bomOf, bomOk, phase4, tscd, investForm, totalOf, detail, ctx, preset, stOf: apprSt, sendOf: sendSt, label, viewTitle: 'Xem chi tiết đề xuất mua sắm', tabKey: (code) => 'ms:' + code };
})();
