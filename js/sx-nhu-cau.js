/* Phân hệ Quản lý sản xuất — Nhu cầu vật tư (T71 S10, D-124; SX-ULNL "Bước 4: Cung ứng vật tư › Nhu cầu vật tư", "Tích hợp với module Kho"). SX-17:
   mỗi dòng = một vật tư của một dự án: nhu cầu = định mức MBOM (VMMS) × số lượng dự án, tồn khả dụng ERP Kho TCT, còn thiếu, ngày cần, hạn đặt hàng = ngày cần − leadtime.
   Thêm mới / Sửa / Xem (hộp thoại eForm như catalog-form-dialog), Xoá (dòng chưa đề xuất), Tạo từ MBOM (thêm dòng còn thiếu của một dự án), Tra cứu tồn kho,
   chọn dòng cùng dự án → Lập danh mục vật tư cần mua → phê duyệt (SX-DMVT) → Lập đề xuất mua sắm từ danh mục đã duyệt (góp ý 30/11; trước đây lập đề xuất ngay). Ngày cần mặc định = ngày bắt đầu giai đoạn Tổ chức sản xuất (GIẢ LẬP P-260).
   Route: #/sx/nhu-cau. Lưu localStorage sx-proto-nc. */
(function () {
  const D = window.D, Flow = window.Flow;
  const { esc, icon, badge, toast } = window.UI;
  const K = () => window.Thau.kit;
  /* Góp ý 26/11 mục 3: không hiện cột mã riêng — tên kèm mã (SxChung.nameCode), dự án hiện tên kèm mã. */
  const NC = (n, c, o) => window.SxChung.nameCode(n, c, o), PJ = (c) => window.SxChung.projCell(c);
  const rerender = () => window.App.render();
  const P = () => window.SxDuAn;
  const B = () => window.EForms.b;
  const DAY = 86400000;
  const ms = (s) => Date.parse(String(s).slice(0, 10) + 'T00:00:00');
  const iso = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const dmy = (s) => { if (!s) return ''; const [d, t] = String(s).split(' '); const [y, m, dd] = d.split('-'); return `${dd}/${m}/${y}${t ? ' ' + t : ''}`; };
  const fromDmy = (s) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(s || '').trim()); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; };
  const num = (n) => Number(n || 0).toLocaleString('vi-VN');
  const pid = () => Flow.state.persona;
  const isAdmin = () => D.allAccess(pid()) || pid() === 'qt';

  /* ---------- Dữ liệu ---------- */
  const KEY = 'sx-proto-nc';
  const blank = () => ({ rows: null, stockAt: null, sup: {}, dm: [], dmEdit: {}, dmDel: [] });
  let U = blank();
  try { U = Object.assign(U, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* bỏ qua */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(U)); } catch (e) { /* bỏ qua */ } };
  const mbomOf = (p) => (p && D.sxMbom[p.product]) || [];
  const needDateOf = (p) => iso(P().planOf(p)[2].s);
  const codeFor = (project, list) => { const pre = `NCVT-${project.slice(-3)}-`, n = Math.max(0, ...list.filter((r) => r.code.startsWith(pre)).map((r) => Number(r.code.slice(-2)))) + 1; return pre + String(n).padStart(2, '0'); };
  /* Dữ liệu mẫu: dự án đã chốt kế hoạch có MBOM — toàn bộ dòng MBOM. */
  function seed() {
    const out = [];
    D.sxProjects.filter((p) => p.baseline && D.sxMbom[p.product] && !['ACCEPTANCE', 'DONE'].includes(p.status)).forEach((p0) => {
      const p = P().byCode(p0.code), need = needDateOf(p);
      /* T73: Danh mục = tổng số lượng; Nhu cầu = số lượng cần có trước ngày cần (góp ý 30/11: không còn tự tách đợt 60% / 40%). */
      mbomOf(p).forEach((m) => {
        /* Góp ý 30/11: bỏ tự tách 2 đợt (60% / 40%, cách 30 ngày) — một dòng / vật tư = tổng nhu cầu, cần trước ngày bắt đầu Tổ chức sản xuất.
           Cần chia theo mốc thì người dùng Thêm mới dòng / sửa số lượng, ngày cần; đợt mua sắm đặt ở Danh mục vật tư cần mua. */
        /* Vật tư đã nằm trong danh mục mẫu (D.sxMatLists) → VHT mua (vd WM-6: VHT thuê gia công trọn gói gồm cả vật tư) — bên mua sắm khớp với đề xuất. */
        const inDm = (D.sxMatLists || []).some((x) => x.project === p.code && x.lines.some((l) => l[0] === m.code));
        out.push(Object.assign({ code: codeFor(p.code, out), qty: m.per * p.qty, need, note: '', project: p.code, mat: m.code, src: 'MBOM', creator: p.pm, created: p.baseline }, inDm ? { buyer: 'VHT' } : {}));
      });
    });
    return out;
  }
  const rows = () => U.rows || seed();
  const save = (list) => { U.rows = list; persist(); };
  const matOf = (r) => { const p = P().byCode(r.project); return mbomOf(p).find((m) => m.code === r.mat) || { code: r.mat, name: r.mat, unit: '', lt: 0, price: 0 }; };
  const stockOf = (code) => D.sxStock[code] || 0;
  /* Đề xuất mua sắm của cùng dự án có vật tư này (mới nhất). */
  /* Góp ý 30/11: dòng đã vào danh mục vật tư cần mua → đề xuất lập từ danh mục đó; đề xuất cũ (không qua danh mục) khớp theo dự án + vật tư. */
  const propOf = (r) => { const dm = dmOfRow(r); if (dm) return dmProp(dm);
    return window.SxMs.all().filter((x) => !x.dm && x.project === r.project && x.lines.some((l) => l[0] === r.mat)).sort((a, b) => (a.created < b.created ? 1 : -1))[0] || null; };
  /* (b) Q7 — Bên mua sắm (QT-TTSX-4A11 §5.4 bước 4, ghi chú): VHT ký hợp đồng trực tiếp với nhà cung cấp → đề xuất mua sắm sang ĐTMS;
     mua qua đối tác trung gian (tổng thầu, gia công) → đối tác ký hợp đồng với nhà cung cấp, QLSX chỉ theo dõi tập kết. Mặc định theo mô hình tổ chức:
     VHT tự sản xuất → VHT mua; VMC tổng thầu / thuê gia công → đối tác mua, trừ vật tư leadtime dài (≥ 20 tuần) hoặc cần Export License → VHT mua trước. Sửa được ở Chỉnh sửa. */
  const BUYER = { VHT: 'VHT mua trực tiếp', DT: 'Đối tác mua' };
  const buyerOf = (r) => { if (r.buyer) return r.buyer; const p = P().byCode(r.project), m = matOf(r); return !p || p.model === 'VHT_TU_SX' || m.lt >= 20 || m.el ? 'VHT' : 'DT'; };
  /* Tập kết vật tư (QT bước 4 đầu ra: báo cáo tiến độ tập kết NVL, biên bản bàn giao / trả hàng với nhà cung cấp). VHT mua: thật đọc phiếu nhập kho (API-04); đối tác mua: PM / nhà máy cập nhật. GIẢ LẬP — nhập tay cả hai. */
  const supOf = (r) => U.sup[r.code] || { qty: 0, date: null, note: '', file: '', ret: 0 };
  function decorate(r, avail) {
    const m = matOf(r), short = Math.max(0, r.qty - avail), order = iso(ms(r.need) - (m.lt || 0) * 7 * DAY), prop = propOf(r), buyer = buyerOf(r), dm = dmOfRow(r);
    let st;
    if (prop) st = prop.sent ? ['Đã đề xuất', 'success'] : ['Đang đề xuất', 'info'];
    else if (dm) st = ROW_DM[dmKey(dm)]; // góp ý 30/11: đã đưa vào danh mục vật tư cần mua
    else if (buyer === 'DT') st = ['Đối tác mua', 'default'];
    else if (!short) st = ['Đủ tồn kho', 'default'];
    else if (order < D.sxToday) st = ['Trễ hạn đặt hàng', 'error'];
    else st = ['Chưa đề xuất', 'warning'];
    return Object.assign({}, r, { m, avail, short, order, prop, st, buyer, sup: supOf(r), dm, free: !prop && !dm && short > 0 && buyer === 'VHT' });
  }
  const visibleProjects = () => P().visible();
  const all = () => { const ids = new Set(visibleProjects().map((p) => p.code)); const left = {};
    /* Tồn kho khả dụng trừ dần theo thứ tự ngày cần của cùng vật tư trong dự án. */
    return rows().filter((r) => ids.has(r.project)).sort((a, b) => (a.need < b.need ? -1 : a.need > b.need ? 1 : 0)).map((r) => { const k = `${r.project}|${r.mat}`; if (!(k in left)) left[k] = stockOf(r.mat); const a = left[k]; left[k] = Math.max(0, a - r.qty); return decorate(r, a); }); };
  const canManage = (project) => { const p = P().byCode(project); return !!p && p.status !== 'DONE' && (isAdmin() || p.pm === pid() || (p.khoi === 'K1' && D.roleOf(pid()) === 'R-SX-SUBPM')); };
  const canCreate = () => isAdmin() || ['R-SX-PM', 'R-SX-SUBPM'].includes(D.roleOf(pid()));
  const projOpts = () => visibleProjects().filter((p) => D.sxMbom[p.product] && canManage(p.code));

  /* ---------- SX-17 Danh sách ---------- */
  const SEL = new Set();
  const CAT = { page: 1, size: 10 };
  function list() {
    // Theo: task-management (danh sách; cột chọn như bảng Rà soát tồn kho của ĐXMS); hộp thoại theo ecat catalog-form-dialog (ngoại lệ B6)
    const k = K();
    [...SEL].forEach((c) => { const r = all().find((x) => x.code === c); if (!r || !r.free) SEL.delete(c); });
    const info = {
      scr: 'SX-17', name: 'Danh sách nhu cầu vật tư', uc: 'SX-ULNL Bước 4 Cung ứng vật tư (Nhu cầu vật tư: Xem danh sách, Tìm kiếm, Thêm mới, Chỉnh sửa, Xem chi tiết, Xóa, Tích hợp với module Kho); SX-KS-K2 §2.1; SX-KS-K1 §3.1 bước 4',
      notes: [
        'Mỗi dòng = một vật tư của một dự án. <b>Nhu cầu</b> = định mức MBOM (đồng bộ VMMS) × số lượng dự án; <b>Tồn kho TCT</b> = tồn khả dụng ERP Kho Tổng công ty (Tra cứu tồn kho gọi API Kho — GIẢ LẬP); <b>Còn thiếu</b> = nhu cầu − tồn.',
        '<b>Ngày cần</b> mặc định = ngày bắt đầu giai đoạn Tổ chức sản xuất của kế hoạch (sửa được); <b>Hạn đặt hàng</b> = ngày cần − leadtime. Trạng thái: Đã / Đang đề xuất (có trong đề xuất mua sắm của dự án), Đủ tồn kho, Trễ hạn đặt hàng (chưa đề xuất, đã qua hạn đặt hàng), Chưa đề xuất (GIẢ LẬP P-260).',
        '<b>Tạo từ MBOM</b>: thêm các vật tư MBOM chưa có dòng của một dự án. <b>Góp ý 30/11:</b> chọn dòng còn thiếu (cùng dự án) → <b>Lập danh mục vật tư cần mua</b> (số lượng = còn thiếu) → Gửi phê duyệt → Lãnh đạo Khối duyệt → <b>Lập đề xuất mua sắm</b> từ danh mục đã duyệt → đề xuất duyệt ở QLSX → tạo đề xuất mua sắm trên ĐTMS.',
        '<b>Nhập Excel</b> (T71 S12): file mẫu (Dự án, Mã vật tư, Số lượng, Ngày cần), kiểm lỗi từng dòng — vật tư phải thuộc MBOM của dự án, chưa có dòng nhu cầu, người nhập quản lý dự án; chỉ ghi khi Xác nhận nhập. <b>Xuất Excel</b> đúng các cột đang hiện, mọi dòng thỏa bộ lọc.',
        'Thêm mới / Sửa / Xem bằng hộp thoại (như danh mục). Xoá chỉ dòng chưa đưa vào đề xuất. Người quản lý: PM của dự án, Sub PM (Khối 1).',
        '<b>Bên mua sắm</b> (QT-TTSX-4A11 bước 4): VHT mua trực tiếp → lập đề xuất sang ĐTMS; Đối tác mua (tổng thầu, gia công ký hợp đồng với nhà cung cấp) → không lập đề xuất, theo dõi tập kết ở tab Mua sắm & hợp đồng của dự án. Mặc định theo mô hình tổ chức; vật tư leadtime dài / Export License mặc định VHT mua trước.',
      ],
      q: ['P-260', 'P-248', 'P-262'], src: 'task-management/task-management.component · /task-management; ecat catalog-form-dialog',
    };
    const RANK = (r) => { const i = ['Chưa đề xuất', 'Trễ hạn đặt hàng', 'Danh mục bị từ chối', 'Đang lập danh mục', 'Danh mục chờ duyệt', 'Danh mục đã duyệt', 'Đang đề xuất', 'Đã đề xuất', 'Đủ tồn kho', 'Đối tác mua'].indexOf(r.st[0]); return i < 0 ? 9 : i; };
    const ST = ['Chưa đề xuất', 'Trễ hạn đặt hàng', 'Đang lập danh mục', 'Danh mục chờ duyệt', 'Danh mục bị từ chối', 'Danh mục đã duyệt', 'Đang đề xuất', 'Đã đề xuất', 'Đủ tồn kho'];
    const right = `<button type="button" class="vbtn secondary" data-sxnc-stock>Tra cứu tồn kho</button>`
      + (canCreate() ? `<button type="button" class="vbtn secondary" data-sxnc-import>${icon('upload')} Nhập Excel</button><button type="button" class="vbtn secondary" data-sxnc-mbom>Tạo từ MBOM</button><button type="button" class="vbtn secondary" data-sxnc-prop ${SEL.size ? '' : 'disabled'} title="Lập danh mục vật tư cần mua từ các dòng đã chọn (cùng dự án)">Lập danh mục vật tư cần mua${SEL.size ? ` (${SEL.size})` : ''}</button><button class="vbtn primary" data-sxnc-add>${icon('add')} Thêm mới</button>` : '');
    const iconBtn = (ic, label, attrs) => `<button type="button" class="vbtn icon ghost" aria-label="${label}" title="${label}" ${attrs}>${icon(ic)}</button>`;
    /* Khối 1 — Định mức vật tư (MBOM; trước 30/11 tên "Danh mục vật tư", đổi để khỏi nhầm với Danh mục vật tư cần mua): tổng số lượng theo MBOM dự toán (VMMS, chỉ xem) × số lượng dự án. Khối 2 — Nhu cầu vật tư: số lượng cần có trước ngày cần (bảng bên dưới). */
    const catRows = visibleProjects().filter((p) => D.sxMbom[p.product]).flatMap((p0) => { const p = P().byCode(p0.code); return mbomOf(p).map((m) => Object.assign({ project: p.code, total: m.per * p.qty }, m)); });
    const cpages = Math.max(1, Math.ceil(catRows.length / CAT.size));
    if (CAT.page > cpages) CAT.page = cpages;
    const catalog = `<section class="vcard pad24" data-sxnc-cat><div class="vcard-h"><h3>Định mức vật tư (MBOM)</h3><span class="cap">Tổng số lượng theo MBOM dự toán (VMMS, chỉ xem) × số lượng dự án</span></div>
      ${window.SxChung.table([['Dự án', 240], ['Vật tư', 340], ['ĐVT', 70], ['Định mức / bộ', 110, 'r'], ['Tổng số lượng', 120, 'r'], ['Tồn kho TCT', 120, 'r'], ['Đơn giá dự toán (đồng)', 160, 'r'], ['Leadtime (tuần)', 120, 'r'], ['Export License', 120, 'c']], catRows.slice((CAT.page - 1) * CAT.size, CAT.page * CAT.size),
      (m) => `<td>${PJ(m.project)}</td><td>${NC(m.name, m.code)}</td><td>${esc(m.unit)}</td><td class="r num">${num(m.per)}</td><td class="r num">${num(m.total)}</td><td class="r num">${num(stockOf(m.code))}</td><td class="r num">${num(m.price)}</td><td class="r num">${m.lt}</td><td class="c">${m.el ? 'Có' : 'Không'}</td>`)}
      <div class="row" style="justify-content:flex-end;gap:8px;align-items:center;padding-top:12px"><span class="cap">${catRows.length ? (CAT.page - 1) * CAT.size + 1 : 0}–${Math.min(CAT.page * CAT.size, catRows.length)} / ${catRows.length} vật tư</span><button type="button" class="vbtn secondary sm" data-sxnc-cat="prev" ${CAT.page <= 1 ? 'disabled' : ''}>Trước</button><span class="cap">Trang ${CAT.page} / ${cpages}</span><button type="button" class="vbtn secondary sm" data-sxnc-cat="next" ${CAT.page >= cpages ? 'disabled' : ''}>Sau</button></div></section>`;
    const pageHtml = k.listPage({
      id: 'sxnc', exp: 'Danh sach nhu cau vat tu', title: 'Nhu cầu vật tư', ph: 'Tìm kiếm theo mã đề xuất, vật tư, dự án', info, right,
      top: (U.stockAt ? `<p class="cap" data-sxnc-at style="margin:-8px 0 12px">Tồn kho TCT cập nhật lúc ${esc(U.stockAt)}</p>` : '') + '<h3 style="margin:0 0 8px">Nhu cầu vật tư <span class="cap">— số lượng cần có trước ngày cần để đảm bảo sản xuất</span></h3>',
      /* Chưa đề xuất / Trễ hạn lên đầu để thấy đủ trạng thái; cùng trạng thái theo dự án, hạn đặt hàng. */
      rows: () => all().sort((a, b) => (RANK(a) - RANK(b)) || (a.project === b.project ? (a.order < b.order ? -1 : 1) : a.project < b.project ? -1 : 1)),
      kwText: (r) => `${r.code} ${r.prop ? r.prop.code : ''} ${r.mat} ${r.m.name} ${r.project}`,
      empty: () => ({ project: null, mat: '', st: [], lt: null }),
      match: (r, f) => (!f.project || r.project === f.project) && (k.has(f.mat, r.mat) || k.has(f.mat, r.m.name)) && k.inSet(f.st, r.st[0]) && (!f.lt || (f.lt === 'DAI') === (r.m.lt >= 16)),
      adv: (txt, sel) => `${sel('project', 'Dự án', { options: visibleProjects().map((p) => ({ value: p.code, label: `${p.code} — ${p.name}` })) })}${txt('mat', 'Vật tư')}
        ${sel('st', 'Trạng thái', { multi: true, searchable: false, options: ST.map((x) => ({ value: x, label: x })) })}
        ${sel('lt', 'Leadtime', { searchable: false, options: [{ value: 'DAI', label: 'Dài (từ 16 tuần)' }, { value: 'NGAN', label: 'Dưới 16 tuần' }] })}`,
      cols: [['Thao tác', 100, 'c'], ['', 48, 'c'], ['Trạng thái', 170, 'c'], ['Vật tư', 340], ['Dự án', 240], ['Đề xuất mua sắm', 260], ['Bên mua sắm', 150], ['ĐVT', 70], ['Số lượng cần', 110, 'r'],
        ['Tồn kho TCT', 120, 'r'], ['Còn thiếu', 110, 'r'], ['Cần trước ngày', 130], ['Leadtime (tuần)', 120, 'r'], ['Hạn đặt hàng', 130]],
      href: () => 'sx/nhu-cau',
      cell: (r) => `<td class="c"><div class="acts">${canManage(r.project) ? iconBtn('edit', 'Sửa', `data-sxnc-edit="${esc(r.code)}"`) : ''}${canManage(r.project) && !r.prop && !r.dm ? `<span class="sep"></span>${iconBtn('del', 'Xoá', `data-sxnc-del="${esc(r.code)}"`)}` : ''}</div></td>
        <td class="c">${r.free && canManage(r.project) ? `<input type="checkbox" data-sxnc-sel="${esc(r.code)}" ${SEL.has(r.code) ? 'checked' : ''} aria-label="Chọn ${esc(r.code)}">` : ''}</td>
        <td class="c">${badge(...r.st)}</td><td><a class="link" data-sxnc-view="${esc(r.code)}" title="Xem chi tiết nhu cầu vật tư">${k.clamp(r.m.name)}</a><div class="faint">${esc(r.mat)}</div></td><td>${PJ(r.project)}</td><td>${r.prop || !r.dm ? propCell(r.prop, k) : dmPropCell(r.dm, k, true)}</td><td>${esc(BUYER[r.buyer])}</td><td>${esc(r.m.unit)}</td>
        <td class="r num">${num(r.qty)}</td><td class="r num">${num(r.avail)}</td><td class="r num">${r.short ? num(r.short) : k.dash}</td><td class="num">${esc(dmy(r.need))}</td>
        <td class="r num">${r.m.lt}</td><td class="num${r.st[0] === 'Trễ hạn đặt hàng' ? ' due-over' : ''}">${esc(dmy(r.order))}</td>`,
    });
    const at = pageHtml.lastIndexOf('</div>');
    return pageHtml.slice(0, at) + dmCard() + catalog + pageHtml.slice(at);
  }

  /* ---------- Hộp thoại (eForm) ---------- */
  async function view(code) {
    const r = all().find((x) => x.code === code);
    if (!r) return;
    const { txt } = B();
    await window.EFormRun.open({ title: 'Xem chi tiết nhu cầu vật tư', readOnly: true, schema: { id: 'sx-nc-view', components: [
      txt(`**${r.code}** — ${r.m.name} (${r.mat})\nDự án ${r.project} · ${r.st[0]}`),
      txt(`Nhu cầu **${num(r.qty)} ${r.m.unit}** · Tồn kho TCT ${num(stockOf(r.mat))} · Còn thiếu ${num(r.short)}\nNgày cần ${dmy(r.need)} · Leadtime ${r.m.lt} tuần · Hạn đặt hàng ${dmy(r.order)}`),
      txt(`Đề xuất mua sắm: ${r.prop ? r.prop.code || r.prop.title : '-'} · Nguồn: ${r.src === 'MBOM' ? 'Tạo từ MBOM' : 'Nhập tay'}${r.note ? `\nGhi chú: ${r.note}` : ''}`)] }, values: {} });
  }
  async function edit(code) {
    const list = rows(), r = list.find((x) => x.code === code);
    if (!r) return;
    const m = matOf(r), { txt, num: n, dt, ta, req, sel, opts } = B(), L = (k) => ({ layout: { columns: k } });
    const dm = dmOfRow(r), locked = !!propOf(r) || !!dm, qtyLock = !!propOf(r) || (!!dm && !dmEditable(dm));
    const res = await window.EFormRun.open({ title: 'Chỉnh sửa nhu cầu vật tư', schema: { id: 'sx-nc-edit', components: [
      txt(`**${r.code}** — ${m.name} (${r.mat}) · Dự án ${r.project}`),
      qtyLock ? txt(`Số lượng nhu cầu: **${num(r.qty)} ${m.unit}** — không sửa được vì đã ${propOf(r) ? 'đưa vào đề xuất mua sắm' : `gửi phê duyệt trong danh mục ${dm.code}`}.`)
        : n('ncQty', `Số lượng nhu cầu (${m.unit})`, req(Object.assign(L(8), { validate: { required: true, min: 1 } }))), dt('ncNeed', 'Ngày cần', req(L(8))),
      locked ? txt(`Bên mua sắm: **${BUYER[buyerOf(r)]}** (đã đưa vào ${propOf(r) ? 'đề xuất mua sắm' : `danh mục ${dm.code}`})`) : sel('ncBuyer', 'Bên mua sắm', req(Object.assign(L(8), { values: opts(Object.entries(BUYER)) }))),
      ta('ncNote', 'Ghi chú', { rows: 2 })] },
    values: { ncQty: r.qty, ncNeed: dmy(r.need), ncNote: r.note || '', ncBuyer: buyerOf(r) },
    check: (v) => (!fromDmy(v.ncNeed) ? 'Ngày cần phải đúng định dạng DD/MM/YYYY.' : null) });
    if (!res || !res.submit) return;
    Object.assign(r, { need: fromDmy(res.values.ncNeed), note: (res.values.ncNote || '').trim() }, qtyLock ? {} : { qty: Number(res.values.ncQty) }, locked ? {} : { buyer: res.values.ncBuyer });
    save(list);
    if (dm && !qtyLock) dmSync(dm.code); // danh mục Nháp / Bị từ chối: số lượng cần mua theo nhu cầu mới
    toast('<b>Thành công</b><br>Cập nhật thành công!');
    rerender();
  }
  async function add() {
    const list = rows();
    const opts = projOpts().flatMap((p) => mbomOf(p).map((m) => [`${p.code}|${m.code}`, `${p.code} · ${m.code} — ${m.name}`]));
    if (!opts.length) { toast('Mọi vật tư trong MBOM của các dự án bạn quản lý đã có dòng nhu cầu.', 'warn'); return; }
    const { sel, num: n, dt, ta, req, opts: o } = B(), L = (k) => ({ layout: { columns: k } });
    const res = await window.EFormRun.open({ title: 'Thêm mới nhu cầu vật tư', schema: { id: 'sx-nc-add', components: [
      sel('ncMat', 'Dự án · vật tư (theo MBOM dự toán)', req({ searchable: true, values: o(opts) })),
      n('ncQty', 'Số lượng nhu cầu', req(Object.assign(L(8), { validate: { required: true, min: 1 } }))), dt('ncNeed', 'Ngày cần', req(L(8))), ta('ncNote', 'Ghi chú', { rows: 2 })] },
    values: { ncMat: null, ncQty: null, ncNeed: '', ncNote: '' },
    check: (v) => (!fromDmy(v.ncNeed) ? 'Ngày cần phải đúng định dạng DD/MM/YYYY.' : null) });
    if (!res || !res.submit) return;
    const [project, mat] = res.values.ncMat.split('|');
    const code = codeFor(project, list);
    list.push({ code, project, mat, qty: Number(res.values.ncQty), need: fromDmy(res.values.ncNeed), note: (res.values.ncNote || '').trim(), src: 'TAY', creator: pid(), created: D.sxToday });
    save(list);
    P().log(project, 'Thêm nhu cầu vật tư', `${code}: ${mat}`);
    toast('<b>Thành công</b><br>Thêm mới thành công!');
    rerender();
  }
  async function fromMbom() {
    const ps = projOpts();
    if (!ps.length) { toast('Bạn chưa quản lý dự án nào có MBOM dự toán.', 'warn'); return; }
    const { sel, txt, req, opts: o } = B();
    const res = await window.EFormRun.open({ title: 'Tạo nhu cầu từ MBOM', schema: { id: 'sx-nc-mbom', components: [
      txt('Thêm các vật tư trong MBOM dự toán (đồng bộ VMMS) chưa có dòng nhu cầu của dự án: số lượng = định mức × số lượng dự án, ngày cần = ngày bắt đầu giai đoạn Tổ chức sản xuất.'),
      sel('ncProject', 'Dự án sản xuất', req({ searchable: true, values: o(ps.map((p) => [p.code, `${p.code} — ${p.name}`])) }))] }, values: { ncProject: null } });
    if (!res || !res.submit) return;
    const list = rows(), p = P().byCode(res.values.ncProject), need = needDateOf(p);
    let n = 0;
    mbomOf(p).forEach((m) => { if (!list.some((r) => r.project === p.code && r.mat === m.code)) { list.push({ code: codeFor(p.code, list), project: p.code, mat: m.code, qty: m.per * p.qty, need, note: '', src: 'MBOM', creator: pid(), created: D.sxToday }); n += 1; } });
    if (!n) { toast(`Dự án ${p.code} đã có đủ dòng nhu cầu theo MBOM.`, 'warn'); return; }
    save(list);
    P().log(p.code, 'Tạo nhu cầu vật tư từ MBOM', `${n} vật tư`);
    toast(`<b>Thành công</b><br>Đã tạo ${n} dòng nhu cầu từ MBOM.`);
    rerender();
  }
  /* ---------- Góp ý 30/11: Danh mục vật tư cần mua (DMVT) ----------
     Nhu cầu vật tư → chọn dòng còn thiếu (cùng dự án, VHT mua) → Lập danh mục vật tư cần mua (Nháp) → Gửi phê duyệt (luồng SX-DMVT, Lãnh đạo Khối Duyệt / Từ chối)
     → Đã phê duyệt → Lập đề xuất mua sắm từ danh mục (sx-mua-sam.js) → đề xuất duyệt ở QLSX (SX-MS) rồi mới tạo ĐXMS trên ĐTMS. Một danh mục lập một đề xuất.
     Lưu: U.dm (người dùng lập), U.dmEdit / U.dmDel (dữ liệu mẫu D.sxMatLists). Route chi tiết #/sx/nhu-cau/dm/<mã>. */
  const FL = () => window.SxFlow;
  const head = (o) => window.Screens.head(o);
  const pName = (id) => { const p = D.personas.find((x) => x.id === id); return p ? p.name : ''; };
  const dmAll = () => (U.dm || []).concat(D.sxMatLists || []).filter((x) => !(U.dmDel || []).includes(x.code)).map((x) => Object.assign({}, x, (U.dmEdit || {})[x.code] || {}));
  const dmByCode = (code) => dmAll().find((x) => x.code === code) || null;
  const dmCase = (x) => { const l = FL().cases(x.code, 'SX-DMVT'); return l[l.length - 1] || null; };
  const dmPending = (x) => { const c = dmCase(x); return !!c && c.status === 'running'; };
  const dmProp = (x) => (window.SxMs ? window.SxMs.all().find((y) => y.dm === x.code) : null) || null;
  const DM_ST = { DRAFT: ['Nháp', 'default'], WAIT: ['Chờ phê duyệt', 'warning'], NO: ['Bị từ chối', 'error'], OK: ['Đã phê duyệt', 'success'], PROP: ['Đang đề xuất', 'info'], SENT: ['Đã đề xuất', 'success'] };
  const dmKey = (x) => (x.approved ? (dmProp(x) ? (dmProp(x).sent ? 'SENT' : 'PROP') : 'OK') : dmPending(x) ? 'WAIT' : x.rejected ? 'NO' : 'DRAFT');
  const dmSt = (x) => DM_ST[dmKey(x)];
  /* Sửa / Gửi phê duyệt: Nháp, Bị từ chối (người quản lý dự án). Xoá: Nháp chưa gửi phê duyệt lần nào. Đã phê duyệt: chỉ xem, lập đề xuất. */
  const dmEditable = (x) => !x.approved && !dmPending(x) && canManage(x.project);
  const dmCanDel = (x) => dmEditable(x) && !FL().cases(x.code, 'SX-DMVT').length;
  const dmCanProp = (x) => !!x.approved && !dmProp(x) && canManage(x.project);
  const dmLines = (x) => { const p = P().byCode(x.project); return x.lines.map(([mat, qty]) => Object.assign({}, mbomOf(p).find((m) => m.code === mat) || { code: mat, name: mat, unit: '', price: 0, lt: 0 }, { qty })); };
  const dmTotal = (x) => dmLines(x).reduce((a, r) => a + r.qty * (r.price || 0), 0);
  const dmPatch = (code, data) => { const own = (U.dm || []).find((y) => y.code === code); if (own) Object.assign(own, data); else { U.dmEdit = U.dmEdit || {}; U.dmEdit[code] = Object.assign({}, U.dmEdit[code], data); } persist(); };
  const dmOfRow = (r) => dmAll().filter((x) => (x.nc ? x.nc.includes(r.code) : x.project === r.project && x.lines.some((l) => l[0] === r.mat))).sort((a, b) => (a.created < b.created ? 1 : -1))[0] || null;
  const dmHref = (x) => 'sx/nhu-cau/dm/' + encodeURIComponent(x.code);
  /* Danh mục đã phê duyệt, chưa lập đề xuất — nguồn của màn Lập đề xuất mua sắm. */
  const dmApproved = (project) => dmAll().filter((x) => x.approved && !dmProp(x) && (!project || x.project === project) && canManage(x.project));
  const ROW_DM = { DRAFT: ['Đang lập danh mục', 'info'], WAIT: ['Danh mục chờ duyệt', 'warning'], NO: ['Danh mục bị từ chối', 'error'], OK: ['Danh mục đã duyệt', 'success'], PROP: ['Đang đề xuất', 'info'], SENT: ['Đã đề xuất', 'success'] };
  const ib = (ic, label, attrs) => `<button type="button" class="vbtn icon ghost" aria-label="${label}" title="${label}" ${attrs}>${icon(ic)}</button>`;

  /* Số lượng cần mua theo vật tư = tổng phần còn thiếu của các dòng nhu cầu trong danh mục. */
  const aggLines = (l) => Object.entries(l.reduce((a, r) => Object.assign(a, { [r.mat]: (a[r.mat] || 0) + r.short }), {})).filter(([, q]) => q > 0);
  /* (3) Sửa dòng nhu cầu thuộc danh mục Nháp / Bị từ chối → tính lại số lượng của danh mục. */
  function dmSync(code) {
    const x = dmByCode(code);
    if (!x || !x.nc || !dmEditable(x)) return;
    const l = all().filter((r) => x.nc.includes(r.code)), lines = aggLines(l);
    if (lines.length) dmPatch(code, { lines });
  }
  function toList() {
    const l = all().filter((r) => SEL.has(r.code));
    if (!l.length) return;
    const ps = [...new Set(l.map((r) => r.project))];
    if (ps.length > 1) { toast('Chọn vật tư của cùng một dự án để lập một danh mục vật tư cần mua.', 'warn'); return; }
    const p = P().byCode(ps[0]), n = Math.max(0, ...dmAll().map((x) => Number(x.code.slice(-3)) || 0)) + 1, code = 'DMVT-2026-' + String(n).padStart(3, '0');
    const dot = Math.max(0, ...dmAll().filter((x) => x.project === p.code).map((x) => Number(x.dot) || 1)) + 1; // đợt mua sắm tiếp theo của dự án
    U.dm = U.dm || [];
    U.dm.unshift({ code, project: p.code, title: `Danh mục vật tư cần mua ${p.product} — đợt ${dot}`, dot, lines: aggLines(l), nc: l.map((r) => r.code), creator: pid(), created: D.sxToday, note: '' });
    persist(); SEL.clear();
    P().log(p.code, 'Lập danh mục vật tư cần mua', code);
    toast(`<b>Thành công</b><br>Đã lập danh mục vật tư cần mua ${esc(code)} (${l.length} vật tư). Gửi phê duyệt để lập đề xuất mua sắm.`);
    location.hash = '#/' + dmHref({ code });
  }
  function dmEditDlg(code) {
    const x = dmByCode(code);
    if (!x || !dmEditable(x)) return;
    const k = K(), ls = dmLines(x);
    const m = window.UI.vModal({ title: 'Chỉnh sửa danh mục vật tư cần mua', size: 'lg', body: `<div class="grid2" data-dme>
        ${k.field('Tên danh mục', `<input class="vctl" id="dme-title" maxlength="500" value="${esc(x.title)}">`, { req: true, cls: 'span2' })}
        ${k.field('Đợt mua sắm', `<input class="vctl" id="dme-dot" inputmode="numeric" maxlength="2" value="${esc(x.dot || 1)}">`, { req: true })}
        ${k.field('Ghi chú', `<textarea class="vctl" id="dme-note" rows="2" maxlength="1000">${esc(x.note || '')}</textarea>`, { cls: 'span2' })}</div>
      ${k.table([['Vật tư', 340], ['ĐVT', 70], ['Số lượng cần mua', 160, 'r'], ['Bỏ khỏi danh mục', 140, 'c']], ls,
    (r) => `<td>${NC(r.name, r.code)}</td><td>${esc(r.unit)}</td><td class="r"><input class="vctl num r" style="width:120px" inputmode="numeric" data-dme-qty="${esc(r.code)}" value="${r.qty}"></td><td class="c"><input type="checkbox" data-dme-rm="${esc(r.code)}" aria-label="Bỏ ${esc(r.code)}"></td>`)}
      <p class="msg t-err" id="dme-err" role="alert" style="margin:8px 0 0"></p>`,
    actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" id="dme-ok">Lưu</button>' });
    m.el.querySelector('#dme-ok').onclick = () => {
      const g = (s) => m.el.querySelector(s), title = g('#dme-title').value.trim();
      const lines = ls.filter((r) => !g(`[data-dme-rm="${r.code}"]`).checked).map((r) => [r.code, Math.max(0, Math.floor(Number(g(`[data-dme-qty="${r.code}"]`).value) || 0))]).filter((l) => l[1] > 0);
      if (!title) { g('#dme-err').textContent = 'Bạn cần nhập Tên danh mục.'; return; }
      const dot = Number(g('#dme-dot').value);
      if (!Number.isInteger(dot) || dot < 1) { g('#dme-err').textContent = 'Đợt mua sắm phải là số nguyên từ 1.'; return; }
      if (!lines.length) { g('#dme-err').textContent = 'Danh mục cần ít nhất một vật tư có số lượng lớn hơn 0.'; return; }
      const keepMat = new Set(lines.map((l) => l[0]));
      dmPatch(code, Object.assign({ title, dot, note: g('#dme-note').value.trim(), lines }, x.nc ? { nc: x.nc.filter((c) => { const r = rows().find((y) => y.code === c); return r && keepMat.has(r.mat); }) } : {}));
      P().log(x.project, 'Chỉnh sửa danh mục vật tư cần mua', code);
      m.close(); toast('<b>Thành công</b><br>Cập nhật thành công!'); rerender();
    };
  }
  function dmSubmit(code) {
    const x = dmByCode(code);
    if (!x || !dmEditable(x)) return;
    const m = window.UI.vModal({ title: 'Gửi phê duyệt danh mục vật tư cần mua', size: 'sm', body: `<p>Gửi danh mục <b>${esc(x.title)}</b> (${x.lines.length} vật tư, dự toán ${num(dmTotal(x))} đồng) để Lãnh đạo Khối phê duyệt?</p><p class="cap">Danh mục được duyệt mới lập được đề xuất mua sắm. Trong thời gian chờ phê duyệt, danh mục không chỉnh sửa được.</p>`,
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-dm-send-ok>Gửi</button>' });
    m.el.querySelector('[data-dm-send-ok]').onclick = () => {
      dmPatch(code, { rejected: null });
      FL().start('SX-DMVT', code);
      m.close(); toast('<b>Thành công</b><br>Gửi phê duyệt thành công!'); rerender();
    };
  }
  async function dmDel(code) {
    const x = dmByCode(code);
    if (!x || !dmCanDel(x)) return;
    if (!(await window.Catalog.confirm({ sev: 'danger', title: 'Bạn chắc chắn muốn xoá không?', desc: `Xoá danh mục vật tư cần mua: ${x.title}?`, hl: x.title, cancel: 'Hủy', ok: 'Xoá' }))) return;
    if ((U.dm || []).some((y) => y.code === code)) U.dm = U.dm.filter((y) => y.code !== code); else U.dmDel = (U.dmDel || []).concat(code);
    persist(); P().log(x.project, 'Xoá danh mục vật tư cần mua', code);
    toast('<b>Thành công</b><br>Xoá danh mục thành công!');
    if (location.hash !== '#/sx/nhu-cau') location.hash = '#/sx/nhu-cau'; else rerender();
  }
  Object.assign(FL().ACT, {
    'dm.start': (c) => { const x = dmByCode(c.obj); P().log(x.project, 'Gửi phê duyệt danh mục vật tư cần mua', x.code); },
    'dm.review': (c, ch) => {
      const x = dmByCode(c.obj);
      if (ch && ch[2] === 'no') { c.vars.dmRejected = true; dmPatch(x.code, { rejected: c.vars.ykNoiDung || 'Từ chối' }); P().log(x.project, 'Từ chối danh mục vật tư cần mua', `${x.code}: ${c.vars.ykNoiDung || ''}`); return; }
      dmPatch(x.code, { rejected: null, approved: D.sxToday, approver: pid() });
      P().log(x.project, 'Duyệt danh mục vật tư cần mua', x.code);
    },
  });
  const dmActs = (x) => (dmEditable(x) ? ib('edit', 'Sửa', `data-sxdm-edit="${esc(x.code)}"`) : '') + (dmCanDel(x) ? ib('del', 'Xoá', `data-sxdm-del="${esc(x.code)}"`) : '')
    + (dmEditable(x) ? window.SxChung.ib('send', 'Gửi phê duyệt', `data-sxdm-submit="${esc(x.code)}"`) : '')
    + (dmCanProp(x) ? window.SxChung.ib('propose', 'Lập đề xuất mua sắm', `data-go="sx/mua-sam/create/dm/${encodeURIComponent(x.code)}"`) : '');
  /* Ô Đề xuất mua sắm: tên đề xuất (link) + dòng phụ mã ĐXMS — dùng chung cho bảng Nhu cầu vật tư và Danh mục vật tư cần mua (góp ý 30/11). */
  const propCell = (pr, k) => (pr ? `<a class="link" data-go="sx/mua-sam/${encodeURIComponent(pr.code || pr.ref)}" title="Xem chi tiết đề xuất mua sắm">${k.clamp(pr.title)}</a><div class="faint">${esc(pr.code || 'Chưa có mã ĐXMS')}</div>` : k.dash);
  const propGo = (x) => `<a class="link" data-go="sx/mua-sam/create/dm/${encodeURIComponent(x.code)}" title="Lập đề xuất mua sắm từ danh mục đã phê duyệt">${icon('add')} Lập đề xuất mua sắm</a>`;
  /* Góp ý 30/11: ô Đề xuất mua sắm của bảng / chi tiết Danh mục vật tư cần mua chỉ hiện đề xuất đã lập (Lập đề xuất ở icon Thao tác, banner, nút đầu màn).
     go = bảng Nhu cầu vật tư: dòng thuộc danh mục đã duyệt chưa có đề xuất → link Lập đề xuất mua sắm (người quản lý dự án). */
  const dmPropCell = (x, k, go) => (dmProp(x) ? propCell(dmProp(x), k) : go && x.approved && dmCanProp(x) ? propGo(x) : k.dash);
  function dmCard() {
    const k = K(), ids = new Set(visibleProjects().map((p) => p.code));
    const l = dmAll().filter((x) => ids.has(x.project)).sort((a, b) => (a.created < b.created ? 1 : a.created > b.created ? -1 : a.code < b.code ? 1 : -1));
    return `<section class="vcard pad24" data-sxnc-dm><div class="vcard-h"><h3>Danh mục vật tư cần mua</h3><span class="cap">Chọn dòng nhu cầu còn thiếu (cùng dự án) → Lập danh mục → phê duyệt → Lập đề xuất mua sắm</span></div>
      ${window.SxChung.table([['Thao tác', 170, 'c'], ['Danh mục vật tư cần mua', 380], ['Dự án', 240], ['Đợt', 70, 'c'], ['Số vật tư', 90, 'r'], ['Giá trị dự toán (đồng)', 170, 'r'], ['Trạng thái', 150, 'c'], ['Đề xuất mua sắm', 260]], l,
    (x) => `<td class="c"><div class="acts">${dmActs(x)}</div></td><td>${NC(x.title, x.code, { go: dmHref(x), tip: 'Xem chi tiết danh mục vật tư cần mua' })}</td><td>${PJ(x.project)}</td><td class="c">${x.dot || 1}</td>
      <td class="r num">${x.lines.length}</td><td class="r num">${num(dmTotal(x))}</td><td class="c">${badge(...dmSt(x))}</td><td>${dmPropCell(x, k)}</td>`)}</section>`;
  }
  function dmDetail(code, opt) {
    const o = opt || {}, k = K(), x = dmByCode(code);
    const involved = x && FL().cases(x.code, 'SX-DMVT').some((cc) => cc.tokens.some((t) => t.who === pid()) || cc.hist.some((h) => h.who === pid()));
    const title = o.title || 'Xem chi tiết danh mục vật tư cần mua', back = o.back || 'sx/nhu-cau';
    if (!x || (!visibleProjects().some((p) => p.code === x.project) && !involved && !isAdmin())) return `<div class="pg">${head({ title, back, lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy danh mục vật tư cần mua hoặc bạn không có quyền xem.')}</div>`;
    const ls = dmLines(x), hs = dmCase(x), pr = hs ? FL().progress(hs) : null, prop = dmProp(x);
    const info = {
      scr: 'SX-17', name: 'Chi tiết danh mục vật tư cần mua', uc: 'SX-ULNL Bước 4 Cung ứng vật tư; SX-KS-K2 §2.1, §2.3',
      notes: ['<b>Góp ý 30/11:</b> danh mục vật tư cần mua lập từ các dòng nhu cầu vật tư còn thiếu (cùng dự án, VHT mua trực tiếp); phải được Lãnh đạo Khối phê duyệt (luồng phê duyệt danh mục, GIẢ LẬP) thì mới lập được đề xuất mua sắm. Đề xuất mua sắm lại được duyệt ở QLSX rồi mới tạo đề xuất mua sắm trên ĐTMS.',
        'Sửa / Gửi phê duyệt khi Nháp hoặc Bị từ chối; Xoá khi Nháp chưa gửi phê duyệt lần nào. Một danh mục lập một đề xuất mua sắm.'],
      q: ['P-248', 'P-255'], src: 'task-create (mode detail)',
    };
    const right = o.task ? '' : (dmCanDel(x) ? `<button type="button" class="vbtn secondary" data-sxdm-del="${esc(x.code)}">${icon('del')} Xoá</button>` : '')
      + (dmEditable(x) ? `<button type="button" class="vbtn secondary" data-sxdm-edit="${esc(x.code)}">${icon('edit')} Chỉnh sửa</button><button type="button" class="vbtn primary" data-sxdm-submit="${esc(x.code)}">Gửi phê duyệt</button>` : '')
      + (dmCanProp(x) ? `<button type="button" class="vbtn primary" data-go="sx/mua-sam/create/dm/${encodeURIComponent(x.code)}">${icon('add')} Lập đề xuất mua sắm</button>` : '');
    const alert = x.rejected && !x.approved && !dmPending(x) ? `<div class="hd-alerts"><div class="hd-alert error">${icon('info')}<span>Danh mục bị từ chối: ${esc(x.rejected)}</span></div></div>`
      : x.approved && !prop ? `<div class="hd-alerts" data-sxdm-ready><div class="hd-alert info" style="align-items:center">${icon('info')}<span style="flex:1">Danh mục đã được phê duyệt ngày ${esc(dmy(x.approved))}${dmCanProp(x) ? ' — lập đề xuất mua sắm từ danh mục này để gửi phê duyệt và tạo trên ĐTMS.' : ', chưa lập đề xuất mua sắm (người quản lý dự án lập).'}</span>${dmCanProp(x) && !o.task ? `<button type="button" class="vbtn primary sm" data-go="sx/mua-sam/create/dm/${encodeURIComponent(x.code)}">${icon('add')} Lập đề xuất mua sắm</button>` : ''}</div></div>` : '';
    return `<div class="pg" data-sxdm-detail="${esc(x.code)}">
      ${head({ title, back, lg: true, info, right })}${o.bar || ''}${alert}
      ${k.card('Thông tin chung', `<div class="ginfo c3">${k.kv('Mã danh mục', esc(x.code))}${k.kv('Tên danh mục', esc(x.title), 'span2')}
        ${k.kv('Trạng thái', badge(...dmSt(x)))}${k.kv('Dự án sản xuất', `<a class="link" data-go="sx/du-an/${encodeURIComponent(x.project)}">${esc(x.project)}</a>`)}${k.kv('Đợt mua sắm', String(x.dot || 1))}${k.kv('Số vật tư', String(x.lines.length))}
        ${k.kv('Giá trị dự toán', `${num(dmTotal(x))} đồng`)}${k.kv('Người lập', esc(pName(x.creator)))}${k.kv('Ngày lập', esc(dmy(x.created)))}
        ${k.kv('Người duyệt', x.approver ? esc(pName(x.approver)) : null)}${k.kv('Ngày duyệt', x.approved ? esc(dmy(x.approved)) : null)}${k.kv('Đề xuất mua sắm', prop ? dmPropCell(x, k) : null)}
        ${k.kv('Ghi chú', x.note ? esc(x.note) : null, 'span3')}</div>`)}
      ${k.card('Vật tư cần mua', window.SxChung.table([['Vật tư', 340], ['ĐVT', 70], ['Số lượng cần mua', 140, 'r'], ['Đơn giá dự toán (đồng)', 170, 'r'], ['Thành tiền (đồng)', 170, 'r'], ['Leadtime (tuần)', 120, 'r'], ['Export License', 120, 'c']], ls,
        (r) => `<td>${NC(r.name, r.code)}</td><td>${esc(r.unit)}</td><td class="r num">${num(r.qty)}</td><td class="r num">${num(r.price)}</td><td class="r num">${num(r.qty * (r.price || 0))}</td><td class="r num">${r.lt}</td><td class="c">${r.el ? 'Có' : 'Không'}</td>`)
        + `<div style="display:flex;justify-content:flex-end;padding-top:12px"><b>Tổng giá trị dự toán: ${num(dmTotal(x))} đồng</b></div>`)}
      ${pr ? `<div data-sxdm-hs>${k.card('Hồ sơ phê duyệt danh mục', pr.top + pr.steps)}${k.card('Lịch sử xử lý', pr.hist)}</div>` : ''}</div>`;
  }
  /* Ngữ cảnh eForm của luồng SX-DMVT; nhãn đối tượng ở Việc của tôi. */
  const dmCtx = (code) => { const x = dmByCode(code); return { dm: { code: x.code, title: x.title, project: x.project, dot: x.dot || 1, lines: x.lines.length, totalText: num(dmTotal(x)) } }; };
  const dmLabel = (code) => { const x = dmByCode(code); return x ? `${x.title} (${x.code})` : code; };
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-sxdm-edit],[data-sxdm-del],[data-sxdm-submit]');
    if (!t) return;
    e.stopPropagation(); e.preventDefault();
    const ds = t.dataset;
    if (ds.sxdmEdit) dmEditDlg(ds.sxdmEdit); else if (ds.sxdmDel) dmDel(ds.sxdmDel); else dmSubmit(ds.sxdmSubmit);
  }, true);

  /* ---------- Sự kiện (pha capture: nút trong dòng có data-go) ---------- */
  document.addEventListener('click', async (e) => {
    const t = e.target.closest && e.target.closest('[data-sxnc-sel],[data-sxnc-edit],[data-sxnc-del],[data-sxnc-view]');
    if (!t) return;
    e.stopPropagation();
    if (t.dataset.sxncSel) { if (t.checked) SEL.add(t.dataset.sxncSel); else SEL.delete(t.dataset.sxncSel); rerender(); return; }
    e.preventDefault();
    if (t.dataset.sxncEdit) { edit(t.dataset.sxncEdit); return; }
    if (t.dataset.sxncView) { view(t.dataset.sxncView); return; }
    const r = all().find((x) => x.code === t.dataset.sxncDel);
    const yes = await window.Catalog.confirm({ sev: 'danger', title: 'Bạn chắc chắn muốn xoá không?', desc: `Bạn có chắc chắn muốn xóa nhu cầu vật tư: ${r.code} — ${r.m.name} không?`, hl: `${r.code} — ${r.m.name}`, cancel: 'Hủy', ok: 'Xoá' });
    if (!yes) return;
    save(rows().filter((x) => x.code !== r.code));
    toast('<b>Thành công</b><br>Xoá nhu cầu vật tư thành công');
    rerender();
  }, true);
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-sxnc-cat]");
    if (!b || b.disabled) return;
    CAT.page += b.dataset.sxncCat === "next" ? 1 : -1;
    rerender();
  });
  /* Bấm vào dòng (ngoài nút / liên kết): xem chi tiết. */
  document.addEventListener('click', (e) => {
    const tr = e.target.closest && e.target.closest('tr.click[data-go="sx/nhu-cau"]');
    if (!tr || e.target.closest('a,button,input')) return;
    e.stopPropagation(); e.preventDefault();
    const c = tr.querySelector('[data-sxnc-view]');
    if (c) view(c.dataset.sxncView);
  }, true);
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-sxnc-add],[data-sxnc-mbom],[data-sxnc-prop],[data-sxnc-stock]');
    if (!t) return;
    if (t.dataset.sxncAdd !== undefined) add();
    else if (t.dataset.sxncMbom !== undefined) fromMbom();
    else if (t.dataset.sxncProp !== undefined) toList();
    else { U.stockAt = `${dmy(D.sxToday)} ${new Date().toTimeString().slice(0, 5)}`; persist(); toast('Đã cập nhật tồn kho khả dụng từ ERP Kho TCT.', 'success'); rerender(); }
  });

  /* ---------- T71 S12: Nhập Excel ----------
     File giả lập 5 dòng: dòng 3 vật tư không thuộc MBOM của dự án, dòng 4 vật tư đã có dòng nhu cầu, dòng 5 dự án không tồn tại. */
  const IMP = [['DA-SX-2026-004', 'FPGA-ZU47DR', 6000, '2027-01-11'], ['DA-SX-2026-004', 'PA-GAN-80W', 12000, '2027-01-11'], ['DA-SX-2026-004', 'FPGA-XC7K325', 10, '2027-01-11'],
    ['DA-SX-2026-003', 'SOC-MT7981', 120000, '2026-06-01'], ['DA-SX-2026-009', 'SOC-ONT-X2', 5000, '2027-02-01']];
  function importDlg() {
    window.SxChung.importDlg({ entity: 'nhu cầu vật tư', tpl: 'mau-nhap-nhu-cau-vat-tu.xlsx', file: 'nhu-cau-vat-tu.xlsx', unit: 'dòng nhu cầu',
      cols: [['Dự án', 160], ['Vật tư', 360], ['Số lượng', 110], ['Ngày cần', 120]],
      rows: () => IMP.map(([project, mat, qty, need]) => {
        const errs = [], p = P().byCode(project), m = p ? mbomOf(p).find((x) => x.code === mat) : null;
        if (!p) errs.push(`Dự án ${project} không tồn tại.`);
        else if (!canManage(project)) errs.push(`Bạn không quản lý dự án ${project}.`);
        else if (!m) errs.push(`Vật tư ${mat} không thuộc MBOM của sản phẩm ${p.product}.`);
        return { errs, data: { project, mat, qty, need }, cells: [project, m ? `${m.name} (${mat})` : mat, num(qty), dmy(need)] };
      }),
      commit: (ok) => {
        const list = rows().slice();
        ok.forEach((r) => list.push(Object.assign({ code: codeFor(r.data.project, list), note: '', src: 'XLS', creator: pid(), created: D.sxToday }, r.data)));
        save(list);
        return ok.length;
      } });
  }
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-sxnc-import]')) importDlg(); });

  function route(parts) { return parts && parts[0] === 'dm' && parts[1] ? dmDetail(decodeURIComponent(parts[1])) : list(); }
  function reset() { U = blank(); persist(); SEL.clear(); }
  /* ---------- Tab Mua sắm & hợp đồng của dự án: tiến độ tập kết vật tư (QT bước 4 đầu ra) ---------- */
  function supplyCard(p) {
    const k = K(), l = all().filter((r) => r.project === p.code), can = canManage(p.code);
    const stS = (r) => { const q = r.sup.qty - r.sup.ret; return q >= r.qty ? ['Đã tập kết đủ', 'success'] : q > 0 ? ['Đang tập kết', 'info'] : r.need < D.sxToday ? ['Chậm tập kết', 'error'] : ['Chưa về', 'default']; };
    const done = l.filter((r) => r.sup.qty - r.sup.ret >= r.qty).length;
    return `<section class="vcard pad24" data-sxnc-sup><div class="vcard-h"><h3>Tiến độ tập kết vật tư</h3><span class="cap">${done} / ${l.length} vật tư đã tập kết đủ</span></div>
      ${window.SxChung.table((can ? [['Thao tác', 100, 'c']] : []).concat([['Vật tư', 380], ['Bên mua sắm', 150], ['Nhu cầu', 110, 'r'], ['Đã về', 110, 'r'], ['Trả hàng', 100, 'r'], ['Ngày cần', 120], ['Ngày về gần nhất', 140], ['Biên bản bàn giao / trả hàng', 240], ['Trạng thái', 150, 'c']]), l,
    (r) => `${can ? window.SxChung.acts(ib('pen', 'Cập nhật tập kết vật tư', `data-sxnc-sup-up="${esc(r.code)}"`)) : ''}<td>${NC(r.m.name, r.mat)}</td><td>${esc(BUYER[r.buyer])}</td><td class="r num">${num(r.qty)}</td><td class="r num">${num(r.sup.qty)}</td><td class="r num">${r.sup.ret ? num(r.sup.ret) : k.dash}</td>
      <td class="num">${esc(dmy(r.need))}</td><td class="num">${r.sup.date ? esc(dmy(r.sup.date)) : k.dash}</td><td>${r.sup.file ? k.clamp(r.sup.file) : k.dash}</td><td class="c">${badge(...stS(r))}</td>`)}</section>`;
  }
  async function supDlg(code) {
    const r = all().find((x) => x.code === code);
    if (!r) return;
    const { txt, num: n, dt, ta, file, req } = B(), L = (k) => ({ layout: { columns: k } }), s = r.sup;
    const res = await window.EFormRun.open({ title: 'Cập nhật tập kết vật tư', schema: { id: 'sx-nc-sup', components: [
      txt(`**${r.mat}** — ${r.m.name} · Dự án ${r.project} · ${BUYER[r.buyer]}\nNhu cầu ${num(r.qty)} ${r.m.unit}`),
      n('supQty', `Số lượng đã về (${r.m.unit})`, req(Object.assign(L(8), { validate: { required: true, min: 0 } }))), n('supRet', 'Số lượng trả hàng (không đạt IQC)', L(8)),
      dt('supDate', 'Ngày về', req(L(8))), file('supFile', 'Biên bản bàn giao hàng hóa với nhà cung cấp / biên bản trả hàng', L(16)),
      ta('supNote', 'Ghi chú; không phù hợp thì ghi nguyên nhân, biện pháp khắc phục', { rows: 2 })] },
    values: { supQty: s.qty, supRet: s.ret || 0, supDate: s.date ? dmy(s.date) : dmy(D.sxToday), supFile: s.file || '', supNote: s.note || '' },
    check: (v) => (!fromDmy(v.supDate) ? 'Ngày về phải đúng định dạng DD/MM/YYYY.' : null) });
    if (!res || !res.submit) return;
    const v = res.values;
    U.sup[code] = { qty: Number(v.supQty || 0), ret: Number(v.supRet || 0), date: fromDmy(v.supDate), file: v.supFile || '', note: (v.supNote || '').trim() };
    persist();
    if (v.supFile && v.supFile !== s.file) P().addDoc(r.project, [v.supFile, 'NCC', 'v1.0', pid(), D.sxToday]);
    P().log(r.project, 'Cập nhật tập kết vật tư', `${r.mat}: đã về ${num(v.supQty)}${Number(v.supRet) ? `, trả ${num(v.supRet)}` : ''} / ${num(r.qty)}`);
    toast('<b>Thành công</b><br>Cập nhật thành công!'); rerender();
  }
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-sxnc-sup-up]'); if (b) supDlg(b.dataset.sxncSupUp); });
  /* byCode / detail / ctx / label / viewTitle / tabKey: đối tượng 'matlist' của luồng SX-DMVT (sx-flow.js). */
  window.SxNc = { route, reset, all, supplyCard, buyerOf, dmAll, dmByCode, dmApproved, dmLines, dmSt, byCode: dmByCode, detail: dmDetail, ctx: dmCtx, label: dmLabel, viewTitle: 'Xem chi tiết danh mục vật tư cần mua', tabKey: (c) => 'dm:' + c };
})();
