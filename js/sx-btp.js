/* Phân hệ Quản lý sản xuất — Bán thành phẩm & tiến độ (T71 S5, D-121). Tab của Chi tiết dự án + SX-11 Cập nhật sản lượng (hộp thoại, dùng được ở khổ điện thoại).
   Hạng mục = bước 9 của kế hoạch theo Mô hình tổ chức: tự sản xuất → bán thành phẩm (số bộ), VMC tổng thầu → mốc tổng (% hoàn thành), gia công → lô (số thiết bị).
   Nhật ký sản lượng: nhập tay hoặc lấy số đạt từ trạm đo VMMS (chỉ xem, đồng bộ). % và ngày hoàn thành thực tế của bước 9 ở tab Kế hoạch & mốc đọc từ nhật ký (SxDuAn.leaf).
   Cảnh báo: Chậm tiến độ (quá hạn chưa xong), Có nguy cơ chậm (thấp hơn kế hoạch đến hôm nay ≥ 15 điểm % — GIẢ LẬP P-250). Lưu localStorage sx-proto-btp. */
(function () {
  const D = window.D, Flow = window.Flow;
  const { esc, icon, badge, toast } = window.UI;
  const K = () => window.Thau.kit;
  /* Góp ý 26/11 mục 3: không hiện cột mã riêng — tên kèm mã (SxChung.nameCode), dự án hiện tên kèm mã. */
  const NC = (n, c, o) => window.SxChung.nameCode(n, c, o), PJ = (c) => window.SxChung.projCell(c);
  const P = () => window.SxDuAn;
  const rerender = () => window.App.render();
  const DAY = 86400000;
  const ms = (iso) => Date.parse(String(iso).slice(0, 10) + 'T00:00:00');
  const iso = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const dmy = (s) => { if (!s) return ''; const [d, t] = String(s).split(' '); const [y, m, dd] = d.split('-'); return `${dd}/${m}/${y}${t ? ' ' + t : ''}`; };
  const fromDmy = (s) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(s || '').trim()); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; };
  const num = (n) => Number(n || 0).toLocaleString('vi-VN');
  const today = () => ms(D.sxToday);
  const pid = () => Flow.state.persona;
  const isAdmin = () => D.allAccess(pid()) || pid() === 'qt';
  const pName = (id) => { const p = D.personas.find((x) => x.id === id); return p ? p.name : ''; };
  const RISK = 15;

  /* ---------- Nhật ký ---------- */
  const KEY = 'sx-proto-btp';
  let U = { logs: {} };
  try { U = Object.assign(U, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* bỏ qua */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(U)); } catch (e) { /* bỏ qua */ } };
  const logsOf = (code) => (D.sxOutput[code] || []).concat(U.logs[code] || []).map(([item, date, qty, ng, src, by, note]) => ({ item, date, qty, ng, src, by, note }));
  /* Mục tiêu theo mã hạng mục (không gọi planOf để tránh vòng lặp với SxDuAn.leaf): BTP → số bộ dự án; L<n> → cỡ lô; M<n> → mốc (null, theo %). */
  function targetOf(p, ck) {
    if (/^M\d/.test(ck)) return null;
    if (/^L\d/.test(ck)) { const lot = p.lot || Math.ceil(p.qty / 6), i = Number(ck.slice(1)) - 1; return Math.min(lot, p.qty - i * lot); }
    return p.qty;
  }
  /* % hoàn thành và ngày hoàn thành thực tế của hạng mục từ nhật ký. */
  function progress(p, ck) {
    const t = targetOf(p, ck), l = logsOf(p.code).filter((x) => x.item === ck).sort((a, b) => (a.date < b.date ? -1 : 1));
    if (t == null) { const last = l.reduce((a, x) => Math.max(a, x.qty), 0), hit = l.find((x) => x.qty >= 100); return { pct: Math.min(100, last), done: last, act: hit ? ms(hit.date) : null }; }
    let sum = 0, act = null;
    l.forEach((x) => { sum += x.qty; if (act == null && sum >= t) act = ms(x.date); });
    return { pct: Math.min(100, Math.round(sum / t * 100)), done: sum, act };
  }
  /* Trạng thái hạng mục: Hoàn thành / Chậm tiến độ / Có nguy cơ chậm / Đang thực hiện / Chưa bắt đầu. */
  function stOf(it, r) {
    const exp = Math.round(Math.max(0, Math.min(1, (today() - it.s) / Math.max(DAY, it.e - it.s))) * 100);
    if (r.pct >= 100) return { exp, st: ['Hoàn thành', 'success'] };
    if (today() > it.e) return { exp, st: ['Chậm tiến độ', 'error'] };
    if (exp - r.pct >= RISK) return { exp, st: ['Có nguy cơ chậm', 'warning'] };
    if (today() < it.s && !r.done) return { exp, st: ['Chưa bắt đầu', 'default'] };
    return { exp, st: ['Đang thực hiện', 'info'] };
  }
  const items = (p) => P().b9Items(p).map((it) => { const r = progress(p, it.key); return Object.assign(it, { r }, stOf(it, r)); });
  const stations = (p) => D.sxStations[p.code] || [];
  const RUN = ['IN_PRODUCTION', 'ACCEPTANCE'];
  /* Ai cập nhật: Giám đốc dự án; Sub PM với bán thành phẩm Khối 1; Nhà máy với dự án giao cho nhà máy mình (lô, mốc). */
  const canUpdate = (p, it) => RUN.includes(p.status) && (isAdmin() || p.pm === pid() || (pid() === 'sxsub' && /^BTP/.test(it.key) && p.khoi === 'K1') || (pid() === 'sxnm' && p.factory === 'NM-HP'));

  /* ---------- Tab Tiến độ và chất lượng — góp ý 26/11 mục 4, 27/11, 08/12 ----------
     Góp ý 08/12: sản lượng phải gắn với hạng mục → gộp "Sản lượng 7 ngày gần nhất" vào bảng Tiến độ theo hạng mục (mở hạng mục xem sản lượng từng ngày);
     gộp "Tổng hợp lỗi đo kiểm (IPQC)" vào bảng Chất lượng theo hạng mục (mở hạng mục xem lỗi theo loại). Hai bảng có lọc Từ ngày – Đến ngày, hiện đủ dữ liệu cả dự án.
     Số liệu đồng bộ từ VMMS (Khối 1) / MES đối tác (Khối 2, 3) — chỉ xem, không có nút Cập nhật / Thêm mới. */
  const KIND = { VHT_TU_SX: 'Theo dõi theo từng bán thành phẩm (đơn vị: bộ)', VMC_TONG_THAU: 'Theo dõi theo mốc tổng của gói tổng thầu (% hoàn thành)', GIA_CONG: 'Theo dõi theo lô gia công' };
  const ipqcOf = (p, key) => (window.SxNt ? window.SxNt.ipqcAll() : []).filter((x) => x.project === p.code && x.item === key).sort((a, b) => (a.at < b.at ? 1 : -1));

  /* Sản lượng, lỗi theo ngày của từng hạng mục — GIẢ LẬP (P-250), dựng tất định từ dữ liệu mẫu:
     - Hạng mục đã có nhật ký: số đạt / số lỗi mỗi lần ghi trải đều lên các ngày làm việc (trừ Chủ nhật) từ lần ghi trước đến ngày ghi.
     - Hạng mục đang sản xuất: 7 ngày gần nhất lấy đúng số liệu ngày của VMMS / MES (SxKq), phần lũy kế trước đó trải đều từ ngày bắt đầu hạng mục —
       nên tổng các hạng mục khớp ô "Sản lượng lũy kế đến hiện tại" và "Lỗi IPQC lũy kế đến hiện tại" của khối Kết quả sản xuất.
     - Hạng mục mốc % không có sản lượng đơn vị: dòng con là các lần cập nhật % hoàn thành.
     - Lỗi mỗi ngày chia theo loại lỗi IPQC của dự án theo tỷ trọng lũy kế (chia phần dư lớn nhất). */
  const isWork = (t) => new Date(t).getDay() !== 0;
  const day0 = (t) => ms(iso(t));
  const workdays = (a, b) => { const l = []; for (let t = day0(a); t <= b; t = day0(t + DAY + 3600000)) if (isWork(t)) l.push(t); return l; };
  const spread = (n, k) => Array.from({ length: k }, (_, i) => Math.round((i + 1) * n / k) - Math.round(i * n / k));
  const perDay = (it, qty) => { const w = workdays(it.s, it.e).length; return w ? Math.max(1, Math.round(qty / w)) : 0; };
  /* Chia lỗi theo loại: lần lượt từng lỗi của hạng mục, chọn loại theo tỷ trọng lũy kế (weighted round-robin) — tỷ trọng mỗi hạng mục sát tỷ trọng dự án. */
  function splitErrs(rows, types) {
    const W = types.reduce((a, e) => a + e[5], 0), cw = types.map(() => 0);
    rows.forEach((r) => {
      r.errs = {};
      if (!W) return;
      for (let n = 0; n < r.ng; n++) {
        let m = 0;
        types.forEach((e, i) => { cw[i] += e[5]; if (cw[i] > cw[m]) m = i; });
        cw[m] -= W; r.errs[types[m][0]] = (r.errs[types[m][0]] || 0) + 1;
      }
    });
  }
  function daily(p) {
    const list = items(p), d = window.SxKq ? window.SxKq.dataOf(p) : null, logs = logsOf(p.code);
    const types = d ? d.err.filter((e) => e[2] === 'IPQC') : [];
    const lg = (key) => logs.filter((x) => x.item === key).sort((a, b) => (a.date < b.date ? -1 : 1));
    const win = d ? d.day.map(([dt, plan, ok, ng]) => ({ t: ms(dt), plan, ok, ng })) : [];
    const has = list.filter((it) => lg(it.key).length);
    const act = win.length ? (has.filter((it) => it.r.pct < 100).pop() || has[has.length - 1] || list.find((it) => it.s <= win[win.length - 1].t && it.e >= win[0].t) || list[list.length - 1]) : null;
    const out = [];
    let oOk = 0, oNg = 0;
    list.forEach((it) => {
      if (it === act) return;
      const l = lg(it.key);
      if (it.target == null) { l.forEach((x) => out.push({ item: it.key, t: ms(x.date), pct: x.qty, note: x.note, log: true })); return; }
      /* Lần ghi đầu: trải từ ngày bắt đầu kế hoạch, hoặc lùi đúng thời lượng kế hoạch nếu ngày ghi sớm hơn / quá sát ngày bắt đầu. */
      let from = l.length ? Math.min(it.s, ms(l[0].date) - (it.e - it.s)) : it.s;
      const pd = perDay(it, it.target);
      l.forEach((x) => {
        const end = ms(x.date), days = workdays(Math.min(from, end), end), oks = spread(x.qty, days.length), ngs = spread(x.ng || 0, days.length);
        days.forEach((t, i) => out.push({ item: it.key, t, plan: t >= day0(it.s) && t <= it.e ? pd : 0, ok: oks[i], ng: ngs[i], note: i === days.length - 1 ? x.note : '' }));
        from = end + DAY; oOk += x.qty; oNg += x.ng || 0;
      });
    });
    if (act) {
      const pctItem = act.target == null, unitTarget = pctItem ? p.qty : act.target;
      const total = pctItem || !act.r.done ? Math.max(0, d.total.ok - oOk) : act.r.done, totalNg = Math.max(0, d.total.ng - oNg);
      const wOk = win.reduce((a, w) => a + w.ok, 0), wNg = win.reduce((a, w) => a + w.ng, 0);
      const pre = workdays(act.s, win[0].t - DAY), pOk = spread(Math.max(0, total - wOk), pre.length), pNg = spread(Math.max(0, totalNg - wNg), pre.length), pd = perDay(act, unitTarget);
      pre.forEach((t, i) => out.push({ item: act.key, t, plan: t >= day0(act.s) && t <= act.e ? pd : 0, ok: pOk[i], ng: pNg[i], note: '' }));
      win.forEach((w) => out.push({ item: act.key, t: w.t, plan: w.plan, ok: w.ok, ng: w.ng, note: '' }));
      /* Mốc %: ghi chú và % hoàn thành của lần cập nhật gắn vào ngày tương ứng. */
      lg(act.key).forEach((x) => {
        const r = out.find((o) => o.item === act.key && o.t === ms(x.date));
        if (r) { if (pctItem) r.pct = x.qty; r.note = x.note; } else if (pctItem) out.push({ item: act.key, t: ms(x.date), pct: x.qty, note: x.note, log: true });
      });
    }
    const rows = out.filter((r) => r.t <= today()).sort((a, b) => a.t - b.t);
    list.forEach((it) => splitErrs(rows.filter((r) => r.item === it.key && !r.log), types));
    return { rows, types, act: act && act.key };
  }

  /* Lọc Từ ngày – Đến ngày của từng bảng (prog / qual), theo dự án; giá trị DD/MM/YYYY. Mở / thu hạng mục giữ theo dự án. */
  const F = {}, OPEN = {};
  const fOf = (code, t) => (F[code + '|' + t] = F[code + '|' + t] || { from: '', to: '' });
  const rangeOf = (code, t) => { const f = fOf(code, t), a = fromDmy(f.from), b = fromDmy(f.to); return { a: a ? ms(a) : -Infinity, b: b ? ms(b) + DAY - 1 : Infinity, on: !!(a || b), bad: !!(a && b && a > b) }; };
  const pctTxt = (a, b, dg) => (b ? (a / b * 100).toFixed(dg == null ? 1 : dg).replace('.', ',') + '%' : '-');
  const openOf = (p, t, keys) => OPEN[p.code + '|' + t] || (OPEN[p.code + '|' + t] = new Set(keys));
  function filterBar(p, t, summary) {
    const f = fOf(p.code, t), r = rangeOf(p.code, t), at = (w) => `data-btp-f="${esc(p.code)}|${t}|${w}"`;
    return `<div class="btp-f">${window.UI.vDateRange({ split: ['Từ ngày', 'Đến ngày'], err: r.bad ? 'Đến ngày phải sau hoặc bằng Từ ngày' : '', from: [at('from'), f.from], to: [at('to'), f.to] })}
      ${r.on ? `<button type="button" class="vbtn secondary" data-btp-fclear="${esc(p.code)}|${t}">Xoá lọc</button>` : ''}<span class="cap btp-sum">${summary}</span></div>`;
  }
  const BTP_CSS = '<style data-btp-css>.btp-f{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:12px}.btp-f .vfield{width:180px;margin:0}'
    + '.btp-f .btp-sum{margin-left:auto;padding-bottom:8px}.btp-note{font-size:12px}'
    + '.btp-mt td.btp-day,.btp-mt td.ord{vertical-align:top;border-right:1px solid #E4E7EC}.btp-mt tr:not(.btp-dlast) td:not([rowspan]){border-bottom-style:dashed}</style>';

  /* hoaidt10 09/12: dự án có hạng mục sản xuất theo module / sản phẩm (D.sxProdItems) — 2 bảng theo ngày (mới nhất trước), mỗi ngày một nhóm dòng — mỗi hạng mục một dòng, 7 ngày / trang.
     7 ngày gần nhất theo ngày của số liệu VMMS / MES; phần lũy kế trước đó trải đều các ngày làm việc từ ngày bắt đầu hạng mục (GIẢ LẬP P-250). Dự án khác giữ bảng dạng cây. */
  function modDaily(p) {
    const its = (D.sxProdItems || {})[p.code]; if (!its) return null;
    const d = window.SxKq ? window.SxKq.dataOf(p) : null, win = d ? d.day.map((x) => ms(x[0])) : [];
    const per = its.map((it) => {
      const last = it.last === 'KQ' ? (d ? d.day.map((x) => [x[1], x[2], x[3]]) : []) : it.last;
      const pre = workdays(ms(it.from), (win.length ? win[0] : today() + DAY) - DAY);
      const oks = spread(Math.max(0, it.ok - last.reduce((a, x) => a + x[1], 0)), pre.length), ngs = spread(Math.max(0, it.ng - last.reduce((a, x) => a + x[2], 0)), pre.length);
      const m = new Map();
      pre.forEach((t, i) => m.set(t, { plan: it.plan, ok: oks[i], ng: ngs[i] }));
      win.forEach((t, i) => { if (last[i]) m.set(t, { plan: last[i][0], ok: last[i][1], ng: last[i][2] }); });
      return m;
    });
    const cum = its.map(() => 0);
    const rows = [...new Set(per.flatMap((m) => [...m.keys()]))].sort((a, b) => a - b)
      .map((t) => ({ t, v: per.map((m, i) => { const x = m.get(t); if (x) cum[i] += x.ok; return x ? Object.assign({ cum: cum[i] }, x) : null; }) }));
    return { its, rows };
  }
  /* hoaidt10 09/12 (sửa): hạng mục xếp dọc — mỗi ngày một nhóm dòng (ô Ngày gộp), mỗi hạng mục một dòng; dự án nhiều module vẫn hiển thị được. Phân trang theo ngày (7 ngày / trang). */
  function modTable(id, its, rows, sub, cell) {
    const k = K(), L = k.LST[id] || (k.LST[id] = { page: 1, size: 7, psOpen: false });
    const pages = Math.max(1, Math.ceil(rows.length / L.size)); if (L.page > pages) L.page = pages;
    const off = (L.page - 1) * L.size, n = its.length;
    const head = `<thead><tr><th class="ord">STT</th><th style="width:120px;min-width:120px">Ngày</th><th style="width:380px;min-width:300px">Hạng mục</th>${sub.map(([h, w]) => `<th class="r" style="width:${w}px;min-width:${w}px">${h}</th>`).join('')}</tr></thead>`;
    const body = rows.slice(off, off + L.size).map((r, i) => r.v.map((x, j) => `<tr class="${j === n - 1 ? 'btp-dlast' : ''}">${j === 0 ? `<td class="ord" rowspan="${n}">${off + i + 1}</td><td class="num btp-day" rowspan="${n}">${esc(dmy(iso(r.t)))}</td>` : ''}
      <td>${esc(its[j].name)}<div class="faint btp-note">Mục tiêu ${num(its[j].target)} ${esc(its[j].unit)}</div></td>${x ? cell(x, its[j]) : sub.map(() => `<td class="r">${k.dash}</td>`).join('')}</tr>`).join('')).join('')
      || `<tr><td class="vtable-empty" colspan="${3 + sub.length}"><img src="assets/empty-table.svg" alt="">Chưa có dữ liệu</td></tr>`;
    return `<div class="vtable-vp"><table class="vtable btp-mt">${head}<tbody>${body}</tbody></table></div>`
      + window.UI.pager({ id, total: rows.length, page: L.page, size: L.size, open: L.psOpen, sizes: [7, 14, 30] });
  }
  function modBlocks(p, M, alerts, note) {
    const R1 = rangeOf(p.code, 'prog'), R2 = rangeOf(p.code, 'qual'), k = K();
    const td = (v, cls) => `<td class="r"><span class="num${cls ? ' ' + cls : ''}">${v}</span></td>`;
    const inR = (R) => M.rows.filter((r) => r.t >= R.a && r.t <= R.b).reverse();
    const tot = (l, i, f) => l.reduce((a, r) => a + ((r.v[i] || {})[f] || 0), 0);
    const r1 = inR(R1), r2 = inR(R2);
    const sum1 = M.its.map((it, i) => `${esc(it.name.split(' — ')[0])}: ${R1.on ? `${num(tot(r1, i, 'ok'))} ${esc(it.unit)} trong kỳ` : `${num(it.ok)} / ${num(it.target)} ${esc(it.unit)} (${pctTxt(it.ok, it.target)})`}`).join(' · ');
    const sum2 = M.its.map((it, i) => { const ok = R2.on ? tot(r2, i, 'ok') : it.ok, ng = R2.on ? tot(r2, i, 'ng') : it.ng; return `${esc(it.name.split(' — ')[0])}: ${num(ng)} lỗi · tỷ lệ đạt ${pctTxt(ok, ok + ng)}`; }).join(' · ');
    const prog = modTable('btp-mprog-' + p.code, M.its, r1, [['Kế hoạch ngày', 110], ['Sản lượng đạt', 120], ['Lũy kế (hoàn thành)', 160]],
      (x, it) => `${x.plan ? td(num(x.plan)) : `<td class="r">${k.dash}</td>`}${td(num(x.ok), x.plan && x.ok < x.plan ? 't-err' : '')}<td class="r"><span class="num">${num(x.cum)}</span> <span class="faint">(${pctTxt(x.cum, it.target)})</span></td>`);
    const qual = modTable('btp-mqual-' + p.code, M.its, r2, [['Số đạt', 100], ['Số lỗi IPQC', 110], ['Tỷ lệ lỗi', 100]],
      (x) => `${td(num(x.ok))}${td(num(x.ng), x.ng ? 't-err' : '')}${td(x.ok + x.ng ? pctTxt(x.ng, x.ok + x.ng) : k.dash)}`);
    return `<section class="vcard pad24" data-btp-prog><div class="vcard-h"><h3>Tiến độ sản lượng theo hạng mục</h3><span class="cap">Sản lượng từng ngày theo hạng mục, mới nhất trước</span></div>${alerts}${note}${filterBar(p, 'prog', sum1)}${prog}</section>
      <section class="vcard pad24" data-btp-qual><div class="vcard-h"><h3>Chất lượng theo hạng mục (IPQC)</h3><span class="cap">Số đạt, số lỗi IPQC từng ngày theo hạng mục, mới nhất trước</span></div>${filterBar(p, 'qual', sum2)}${qual}</section>`;
  }
  function projectTab(p) {
    const k = K(), list = items(p), risk = list.filter((x) => x.st[0] === 'Có nguy cơ chậm');
    const alerts = risk.length ? `<div class="hd-alerts"><div class="hd-alert warning">${icon('info')}<span>${risk.length} hạng mục có nguy cơ chậm: ${esc(risk.map((x) => x.name).join('; '))}</span></div></div>` : '';
    const note = RUN.includes(p.status) ? '' : `<p class="cap">${p.status === 'DONE' ? 'Dự án đã hoàn thành.' : 'Dự án chưa bắt đầu sản xuất: số liệu cập nhật khi dự án chuyển Đang sản xuất.'}</p>`;
    const M = modDaily(p);
    if (M) { const S = window.SxKq; return `<div data-sx-btp>${BTP_CSS}${S ? S.prodBlocks(p) : ''}${modBlocks(p, M, alerts, note)}${S ? S.iqcBlock(p) : ''}</div>`; }
    const D9 = daily(p), unit = esc(p.unitName || '');
    const sum = (l, f) => l.reduce((a, x) => a + (x[f] || 0), 0);
    const td = (v, cls) => `<span class="num${cls ? ' ' + cls : ''}">${v}</span>`;
    const toggle = (set) => (key) => { if (set.has(key)) set.delete(key); else set.add(key); rerender(); };

    /* Bảng 1 — Tiến độ sản lượng theo hạng mục: dòng cha = hạng mục, dòng con = sản lượng từng ngày (mới nhất trước). */
    const R1 = rangeOf(p.code, 'prog');
    const progRows = list.map((it) => {
      let cum = 0;
      const all = D9.rows.filter((r) => r.item === it.key).map((r) => { if (!r.log) cum += r.ok; return Object.assign({}, r, { cum }); });
      const kids = all.filter((r) => r.t >= R1.a && r.t <= R1.b), u = kids.filter((r) => !r.log);
      return { key: it.key, it, u: u.length, plan: sum(u, 'plan'), ok: sum(u, 'ok'), ng: sum(u, 'ng'),
        children: kids.reverse().map((r, i) => Object.assign({ key: `${it.key}.${i}`, kid: 1, it }, r)) };
    });
    const open1 = openOf(p, 'prog', D9.act ? [D9.act] : []);
    const uRows = progRows.filter((x) => x.u), nDays = new Set(D9.rows.filter((r) => !r.log).map((r) => r.t)).size;
    const sum1 = R1.on ? `Trong kỳ: ${num(sum(uRows, 'ok'))} ${unit} đạt · ${num(sum(uRows, 'ng'))} lỗi` : `Toàn bộ dự án · ${num(nDays)} ngày có số liệu`;
    const prog = window.UI.vTreeTable({ id: 'btp-prog-' + p.code, expanded: open1, empty: 'Chưa có hạng mục', rows: progRows, onToggle: toggle(open1),
      columns: [
        { h: 'Hạng mục / ngày', w: 300, toggler: true, cell: (x) => (x.kid ? `<span class="num">${esc(dmy(iso(x.t)))}</span>${x.note ? `<div class="faint btp-note">${esc(x.note)}</div>` : ''}`
          : `<b>${esc(x.it.name)}</b><div class="faint">${esc(dmy(iso(x.it.s)))} – ${esc(dmy(iso(x.it.e)))}${x.it.who ? ' · ' + esc(x.it.who) : ''}</div>`) },
        { h: 'Mục tiêu', w: 100, align: 'r', cell: (x) => (x.kid ? '' : td(x.it.target == null ? '100%' : num(x.it.target))) },
        { h: 'Kế hoạch ngày', w: 110, align: 'r', cell: (x) => (!x.kid || x.log || !x.plan ? (x.kid ? k.dash : '') : td(num(x.plan))) },
        { h: 'Sản lượng đạt', w: 120, align: 'r', cell: (x) => (x.log || (!x.kid && !x.u) ? k.dash : td(num(x.ok), x.kid && x.plan && x.ok < x.plan ? 't-err' : '')) },
        { h: 'So kế hoạch ngày', w: 130, align: 'r', cell: (x) => (!x.kid ? '' : x.log || !x.plan ? k.dash : td(pctTxt(x.ok, x.plan, 0))) },
        { h: 'Số lỗi', w: 90, align: 'r', cell: (x) => (x.log || (!x.kid && !x.u) ? k.dash : td(num(x.ng), x.ng ? 't-err' : '')) },
        { h: 'Lũy kế', w: 110, align: 'r', cell: (x) => (x.kid ? td(x.log ? x.pct + '%' : num(x.cum)) : td(x.it.target == null ? x.it.r.done + '%' : num(x.it.r.done))) },
        { h: 'Hoàn thành', w: 110, align: 'r', cell: (x) => (x.kid ? td(x.log ? x.pct + '%' : pctTxt(x.cum, x.it.target == null ? p.qty : x.it.target)) : td(x.it.r.pct + '%')) },
        { h: 'Kế hoạch đến hôm nay', w: 130, align: 'r', cell: (x) => (x.kid ? '' : td(x.it.exp + '%')) },
        { h: 'Trạng thái', w: 150, align: 'c', cell: (x) => (x.kid ? '' : badge(...x.it.st)) },
      ] });

    /* Bảng 2 — Chất lượng theo hạng mục: dòng cha = hạng mục (đạt, lỗi, tỷ lệ đạt, IPQC), dòng con = lỗi IPQC theo loại trong khoảng ngày. */
    const R2 = rangeOf(p.code, 'qual');
    const tOf = (c) => D9.types.find((e) => e[0] === c);
    const qualRows = list.map((it) => {
      const u = D9.rows.filter((r) => r.item === it.key && !r.log && r.t >= R2.a && r.t <= R2.b), ok = sum(u, 'ok'), ng = sum(u, 'ng'), by = {};
      u.forEach((r) => Object.keys(r.errs).forEach((c) => { by[c] = (by[c] || 0) + r.errs[c]; }));
      const known = Object.values(by).reduce((a, n) => a + n, 0);
      if (ng > known) by['CHUA-PL'] = ng - known;
      return { key: it.key, it, has: u.length > 0, ok, ng,
        children: Object.keys(by).sort((a, b) => by[b] - by[a]).map((c) => ({ key: `${it.key}.${c}`, kid: 1, c, n: by[c], ok, ng })) };
    });
    const ngAll = sum(qualRows, 'ng'), okAll = sum(qualRows, 'ok');
    const open2 = openOf(p, 'qual', D9.act ? [D9.act] : []);
    const sum2 = `${R2.on ? 'Trong kỳ' : 'Toàn bộ dự án'}: ${num(okAll)} đạt · ${num(ngAll)} lỗi IPQC · tỷ lệ đạt ${pctTxt(okAll, okAll + ngAll)}`;
    const qual = window.UI.vTreeTable({ id: 'btp-qual-' + p.code, expanded: open2, empty: 'Chưa có hạng mục', rows: qualRows, onToggle: toggle(open2),
      columns: [
        { h: 'Hạng mục / loại lỗi', w: 320, toggler: true, cell: (x) => (x.kid ? (tOf(x.c) ? NC(tOf(x.c)[1], x.c) : 'Lỗi chưa phân loại') : `<b>${esc(x.it.name)}</b>`) },
        { h: 'Công đoạn / trạm đo', w: 220, cell: (x) => (x.kid ? (tOf(x.c) ? k.clamp(tOf(x.c)[3]) : k.dash) : '') },
        { h: 'Số đạt', w: 100, align: 'r', cell: (x) => (x.kid ? '' : x.has ? td(num(x.ok)) : k.dash) },
        { h: 'Số lỗi', w: 90, align: 'r', cell: (x) => (x.kid ? td(num(x.n), 't-err') : x.has ? td(num(x.ng), x.ng ? 't-err' : '') : k.dash) },
        { h: 'Tỷ lệ đạt / tỷ lệ lỗi', w: 140, align: 'r', cell: (x) => (x.kid ? td(pctTxt(x.n, x.ok + x.ng, 2)) : x.has ? td(pctTxt(x.ok, x.ok + x.ng)) : k.dash) },
        { h: 'Tỷ trọng lỗi', w: 110, align: 'r', cell: (x) => (x.kid ? td(pctTxt(x.n, x.ng)) : x.has && ngAll ? td(pctTxt(x.ng, ngAll)) : k.dash) },
        { h: 'Kiểm soát chất lượng công đoạn (IPQC)', w: 240, cell: (x) => {
          if (x.kid) return '';
          const ip = ipqcOf(p, x.it.key), last = ip[0];
          return ip.length ? `<a class="link" data-btp-ipqc="${esc(p.code)}|${esc(x.it.key)}" title="Xem kết quả IPQC của hạng mục">${ip.length} lần kiểm tra</a><div class="faint">Gần nhất ${esc(dmy(last.at))} · ${num(last.ok)}/${num(last.n)} đạt</div>` : k.dash;
        } },
        { h: 'Kết quả IPQC gần nhất', w: 150, align: 'c', cell: (x) => { if (x.kid) return ''; const last = ipqcOf(p, x.it.key)[0]; return last ? (last.kq === 'DAT' ? badge('Đạt', 'success') : badge('Không đạt', 'error')) : k.dash; } },
      ] });

    /* Góp ý VHT Khối 2 (03/12) + 08/12: Kết quả sản xuất (ô chỉ số) → 2 bảng theo hạng mục → Tiến độ IQC. hoaidt10 09/12: bỏ Tiến độ vật tư linh kiện (VTLK). */
    const S = window.SxKq;
    return `<div data-sx-btp>${BTP_CSS}${S ? S.prodBlocks(p) : ''}
      <section class="vcard pad24" data-btp-prog><div class="vcard-h"><h3>Tiến độ sản lượng theo hạng mục</h3><span class="cap">${esc(KIND[p.model] || '')} · mở hạng mục để xem sản lượng từng ngày</span></div>${alerts}${note}${filterBar(p, 'prog', sum1)}${prog}</section>
      <section class="vcard pad24" data-btp-qual><div class="vcard-h"><h3>Chất lượng theo hạng mục (IPQC)</h3><span class="cap">Số đạt, số lỗi IPQC theo hạng mục · mở hạng mục để xem lỗi theo loại</span></div>${filterBar(p, 'qual', sum2)}${qual}</section>
      ${S ? S.iqcBlock(p) : ''}</div>`;
  }
  document.addEventListener('change', (e) => {
    const f = e.target.closest && e.target.closest('[data-btp-f]');
    if (!f) return;
    const [code, t, w] = f.dataset.btpF.split('|'), v = f.value.trim();
    if (v && !fromDmy(v)) return;
    fOf(code, t)[w] = v;
    /* Có lọc thì mở các hạng mục có số liệu trong khoảng để thấy ngay dòng ngày / loại lỗi. */
    const p = P().byCode(code);
    if (p) { const r = rangeOf(code, t), set = openOf(p, t, []); if (r.on && !r.bad) daily(p).rows.filter((x) => x.t >= r.a && x.t <= r.b).forEach((x) => set.add(x.item)); }
    rerender();
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-btp-fclear]');
    if (!b) return;
    const [code, t] = b.dataset.btpFclear.split('|');
    F[code + '|' + t] = { from: '', to: '' };
    rerender();
  });
  /* Kết quả IPQC của một hạng mục (bấm ô IPQC). */
  function ipqcDlg(code, key) {
    const k = K(), p = P().byCode(code), it = items(p).find((x) => x.key === key) || {};
    window.UI.vModal({ title: `Kết quả IPQC — ${it.name || key}`, size: 'xl', body: k.table([['Lần kiểm tra', 160], ['Công đoạn', 200], ['Số kiểm', 90, 'r'], ['Số đạt', 90, 'r'], ['Kết quả', 110, 'c'], ['Nội dung', 280], ['Phiếu bất thường', 140], ['Người kiểm', 160], ['Ngày', 110]], ipqcOf(p, key),
      (x) => `<td>${esc(x.code)}</td><td>${k.clamp(x.stage)}</td><td class="r num">${num(x.n)}</td><td class="r num">${num(x.ok)}</td><td class="c">${x.kq === 'DAT' ? badge('Đạt', 'success') : badge('Không đạt', 'error')}</td>
        <td>${x.note ? k.clamp(x.note) : k.dash}</td><td>${x.issue ? `<a class="link" data-go="sx/bat-thuong/${encodeURIComponent(x.issue)}" data-close title="Xem chi tiết phiếu bất thường">${esc(x.issue)}</a>` : k.dash}</td><td>${k.clamp(pName(x.who))}</td><td class="num">${esc(dmy(x.at))}</td>`),
    actions: '<button type="button" class="vbtn secondary" data-close>Đóng</button>' });
  }
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-btp-ipqc]'); if (b) { const [c, key] = b.dataset.btpIpqc.split('|'); ipqcDlg(c, key); } });

  /* ---------- SX-11 Cập nhật sản lượng ---------- */
  async function updateDlg(code, ck) {
    const { txt, dt, num: nf, ta, rad, req, opts } = window.EForms.b;
    const p = P().byCode(code), it = items(p).find((x) => x.key === ck), st = stations(p).find((s) => s.item === ck);
    const ms0 = it.target == null, left = ms0 ? null : it.target - it.r.done;
    const fromSt = st ? Math.max(0, st.ok - it.r.done) : 0;
    const comps = [txt(`**${it.name}** · ${ms0 ? `đã hoàn thành ${it.r.done}%` : `đã thực hiện ${num(it.r.done)} / ${num(it.target)} ${p.unitName}, còn ${num(left)}`}`),
      dt('ngay', 'Ngày', req({ layout: { columns: 8 } }))];
    if (ms0) comps.push(nf('qty', '% hoàn thành lũy kế', req({ validate: { required: true, min: it.r.done + 1, max: 100 }, layout: { columns: 8 } })));
    else {
      if (st) comps.push(rad('src', 'Nguồn số liệu', req({ values: opts([['TAY', 'Nhập tay'], ['TRAM', `Trạm đo ${st.code} (chênh lệch ${num(fromSt)})`]]) })));
      const viaSt = st ? { conditional: { hide: '=src = "TRAM"' } } : {};
      comps.push(nf('qty', `Số đạt (${p.unitName})`, Object.assign(req({ validate: { required: true, min: 1, max: left }, layout: { columns: 8 } }), viaSt)), nf('ng', 'Số lỗi', Object.assign({ validate: { min: 0 }, layout: { columns: 8 } }, viaSt)));
    }
    comps.push(ta('note', 'Ghi chú, sự cố'));
    const dk = `${code}|${ck}`;
    const r = await window.EFormRun.open({ title: 'Cập nhật sản lượng', schema: { id: 'sx-btp-cap-nhat', components: comps }, values: Object.assign({ ngay: dmy(D.sxToday), src: 'TAY', ng: 0 }, (U.drafts || {})[dk] || {}),
      check: (v) => { const d = fromDmy(v.ngay); if (!d) return 'Ngày phải đúng định dạng DD/MM/YYYY.'; if (d > D.sxToday) return 'Ngày cập nhật không được sau ngày hiện tại.'; return null; } });
    /* Lưu nháp: giữ nội dung đã nhập, mở lại hộp thoại của hạng mục thì điền lại. */
    if (r && r.draft) { U.drafts = Object.assign({}, U.drafts, { [dk]: r.values }); persist(); toast('<b>Thành công</b><br>Lưu nháp thành công!'); return; }
    if (!r || !r.submit) return;
    if (U.drafts) delete U.drafts[dk];
    const v = r.values, src = !ms0 && st && v.src === 'TRAM' ? 'TRAM' : 'TAY';
    const qty = src === 'TRAM' ? Math.min(left, fromSt) : Number(v.qty);
    (U.logs[code] = U.logs[code] || []).push([ck, fromDmy(v.ngay), qty, Number(v.ng) || 0, src, pid(), (v.note || '').trim()]);
    persist();
    P().log(code, 'Cập nhật sản lượng', `${it.name}: ${ms0 ? qty + '%' : '+' + num(qty) + ' ' + p.unitName}`);
    const after = items(p).find((x) => x.key === ck);
    toast(after.st[0] === 'Chậm tiến độ' || after.st[0] === 'Có nguy cơ chậm' ? `Đã cập nhật sản lượng. Hạng mục vẫn ${after.st[0].toLowerCase()} (${after.r.pct}% / kế hoạch ${after.exp}%).` : '<b>Thành công</b><br>Cập nhật sản lượng thành công!',
      after.st[0] === 'Chậm tiến độ' || after.st[0] === 'Có nguy cơ chậm' ? 'warn' : undefined);
    rerender();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-btp-up]');
    if (!b) return;
    const [c, k] = b.dataset.btpUp.split('|');
    updateDlg(c, k);
  });
  function reset() { U = { logs: {} }; persist(); }

  window.SxBtp = { progress, items, projectTab, logsOf, reset };
})();
