/* Phân hệ Quản lý sản xuất — tab Dữ liệu MES của Chi tiết dự án (góp ý VHT Khối 2, 03/12/2026).
   Dự án Khối 2, 3 sản xuất tại đối tác: hệ thống kết nối thẳng MES của đối tác để lấy kết quả sản xuất và kiểm thử trong dây chuyền
   (thay cho tab Dữ liệu VMMS của Khối 1). Kết nối MES làm sau — GIẢ LẬP: coi như MES có đủ lệnh sản xuất, sản lượng, kết quả đo kiểm IPQC / OQC, IQC.
   Chỉ xem; số liệu tổng hợp hiện ở tab Tiến độ và chất lượng (SxKq). Thời điểm đồng bộ lưu localStorage sx-proto-mes. */
(function () {
  const D = window.D;
  const { esc, badge, toast } = window.UI;
  const K = () => window.Thau.kit;
  const NC = (n, c, o) => window.SxChung.nameCode(n, c, o);
  const rerender = () => window.App.render();
  const dmy = (s) => { if (!s) return ''; const [d, t] = String(s).split(' '); const [y, m, dd] = d.split('-'); return `${dd}/${m}/${y}${t ? ' ' + t : ''}`; };
  const num = (n) => Number(n || 0).toLocaleString('vi-VN');
  const pct = (a, b) => (b ? (a / b * 100).toFixed(1).replace('.', ',') + '%' : '-');
  const nowStamp = () => `${D.sxToday} ${new Date().toTimeString().slice(0, 5)}`;

  const KEY = 'sx-proto-mes';
  let U = { at: {} };
  try { U = Object.assign(U, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* bỏ qua */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(U)); } catch (e) { /* bỏ qua */ } };
  const syncAt = (code) => U.at[code] || `${D.sxToday} 07:30`;

  /* Trạm đo kiểm trên MES đối tác: [mã trạm, tên trạm, loại kiểm, công đoạn, số kiểm (lũy kế), số đạt]. GIẢ LẬP. */
  const STATIONS = {
    'DA-SX-2026-003': [['HP-AOI-01', 'Kiểm tra quang học tự động (AOI) — dây chuyền SMT 1', 'IPQC', 'Gia công bo mạch (SMT)', 92480, 92000], ['HP-FCT-02', 'Kiểm tra chức năng cuối (FCT) — dây chuyền 2', 'IPQC', 'Kiểm tra chức năng', 92217, 92000],
      ['HP-OQC-01', 'Kiểm tra xuất xưởng (lấy mẫu AQL 0,65)', 'OQC', 'Kiểm tra xuất xưởng', 12600, 12466]],
    'DA-SX-2026-005': [['HP-AOI-01', 'Kiểm tra quang học tự động (AOI) — dây chuyền SMT 1', 'IPQC', 'Gia công bo mạch (SMT)', 30092, 30000], ['HP-FCT-02', 'Kiểm tra chức năng cuối (FCT) — dây chuyền 2', 'IPQC', 'Kiểm tra chức năng', 30071, 30000],
      ['HP-OQC-01', 'Kiểm tra xuất xưởng (lấy mẫu AQL 0,65)', 'OQC', 'Kiểm tra xuất xưởng', 4083, 4000]],
  };
  /* Lệnh sản xuất trên MES: [mã lệnh, lô / hạng mục, số lượng, đã hoàn thành, công đoạn hiện tại, trạng thái, bắt đầu, kết thúc]. */
  const ORDERS = {
    'DA-SX-2026-003': [['WO-HP-2611', 'Lô 5 — bộ phát WM-6', 20000, 12500, 'Kiểm tra chức năng (FCT)', ['Đang sản xuất', 'info'], '2026-10-20', '2026-11-10'],
      ['WO-HP-2615', 'Lô 6 — bộ phát WM-6', 20000, 0, '-', ['Chưa bắt đầu', 'default'], '2026-11-18', '2026-11-30']],
    'DA-SX-2026-005': [['WO-HP-2590', 'Lô 3 — bộ phát WM-6', 10000, 10000, 'Đóng gói', ['Hoàn thành', 'success'], '2026-10-01', '2026-11-14']],
  };
  const V = { part: {} };
  const PARTS = [['dv', 'Đơn vị sản xuất, kết nối MES'], ['lsx', 'Lệnh sản xuất'], ['sl', 'Sản lượng theo ngày'], ['dk', 'Kết quả đo kiểm (IPQC / OQC)'], ['iqc', 'Kiểm tra vật tư đầu vào (IQC)']];

  function projectTab(p) {
    const k = K(), part = V.part[p.code] || 'dv', d = window.SxKq.dataOf(p);
    const fac = p.factory ? window.Catalog.rows('sx-don-vi').find((r) => r.code === p.factory) : null;
    let body = '';
    if (part === 'dv') {
      body = fac ? `<div class="ginfo c3">${k.kv('Đơn vị sản xuất', NC(fac.name, fac.code), 'span2')}${k.kv('Loại đơn vị', esc(fac.kind === 'NOI_BO' ? 'Nội bộ Tập đoàn' : 'Đối tác ngoài'))}
          ${k.kv('Hệ thống MES', esc(`MES — ${fac.name}`), 'span2')}${k.kv('Trạng thái kết nối', badge('Giả lập', 'warning'))}
          ${k.kv('Dữ liệu nhận', 'Lệnh sản xuất, sản lượng theo ca / ngày, kết quả đo kiểm IPQC / OQC theo trạm, kết quả IQC', 'span2')}${k.kv('Chu kỳ đồng bộ', 'Hằng giờ; có nút Đồng bộ ngay')}</div>`
        : '<p class="faint">Dự án chưa chọn đơn vị sản xuất.</p>';
    } else if (part === 'lsx') {
      body = window.SxChung.table([['Lệnh sản xuất (lô / hạng mục)', 340], ['Số lượng', 110, 'r'], ['Đã hoàn thành', 120, 'r'], ['Công đoạn hiện tại', 200], ['Trạng thái', 140, 'c'], ['Bắt đầu', 120], ['Kết thúc', 120]], ORDERS[p.code] || [],
        (r) => `<td>${NC(r[1], r[0])}</td><td class="r num">${num(r[2])}</td><td class="r num">${num(r[3])}</td><td>${esc(r[4])}</td><td class="c">${badge(...r[5])}</td><td class="num">${esc(dmy(r[6]))}</td><td class="num">${esc(dmy(r[7]))}</td>`);
    } else if (part === 'sl') {
      body = window.SxChung.table([['Ngày', 130], ['Kế hoạch ngày', 140, 'r'], ['Số đạt', 130, 'r'], ['Số lỗi', 110, 'r'], ['Tỷ lệ lỗi', 110, 'r']], d ? d.day.slice().reverse() : [],
        (r) => `<td class="num">${esc(dmy(r[0]))}</td><td class="r num">${num(r[1])}</td><td class="r num">${num(r[2])}</td><td class="r num">${num(r[3])}</td><td class="r num">${pct(r[3], r[2] + r[3])}</td>`);
    } else if (part === 'dk') {
      body = window.SxChung.table([['Trạm đo kiểm', 380], ['Loại kiểm', 100, 'c'], ['Công đoạn', 200], ['Số kiểm (lũy kế)', 140, 'r'], ['Số đạt', 120, 'r'], ['Số lỗi', 100, 'r'], ['Tỷ lệ đạt', 110, 'r']], STATIONS[p.code] || [],
        (s) => `<td>${NC(s[1], s[0])}</td><td class="c">${badge(s[2], s[2] === 'OQC' ? 'info' : 'default')}</td><td>${esc(s[3])}</td><td class="r num">${num(s[4])}</td><td class="r num">${num(s[5])}</td><td class="r num">${num(s[4] - s[5])}</td><td class="r num">${pct(s[5], s[4])}</td>`);
    } else {
      body = window.SxChung.table([['Lô IQC', 140], ['Vật tư', 320], ['SL về', 120, 'r'], ['Đã kiểm', 110, 'r'], ['Không đạt', 110, 'r'], ['Ngày về', 120]], d ? d.iqc : [],
        (r) => `<td>${esc(r[0])}</td><td>${NC(window.SxKq.matName(r[2]), r[2])}</td><td class="r num">${num(r[4])}</td><td class="r num">${num(r[5])}</td><td class="r num">${num(r[7])}</td><td class="num">${esc(dmy(r[3]))}</td>`);
    }
    return `<section class="vcard pad24" data-mes="${esc(p.code)}">
      <div class="vcard-h"><h3>Dữ liệu MES</h3><div class="row"><span class="cap">Đồng bộ lần cuối ${esc(dmy(syncAt(p.code)))}</span>
        <button type="button" class="vbtn secondary" data-mes-sync="${esc(p.code)}">Đồng bộ ngay</button></div></div>
      <p class="cap" style="margin:-4px 0 12px">Dữ liệu chỉ xem, lấy từ MES của đối tác sản xuất${fac ? ` (${esc(fac.name)})` : ''}. Số liệu tổng hợp xem ở tab Tiến độ và chất lượng.</p>
      <nav class="mt-tabs" style="margin-bottom:16px" aria-label="Dữ liệu MES">${PARTS.map(([x, l]) => `<button type="button" class="mt-tab ${x === part ? 'on' : ''}" data-mes-part="${esc(p.code)}|${x}" ${x === part ? 'aria-current="page"' : ''}>${l}</button>`).join('')}</nav>
      <div data-mes-body="${part}">${body}</div></section>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-mes-part],[data-mes-sync]');
    if (!b) return;
    if (b.dataset.mesPart) { const [code, part] = b.dataset.mesPart.split('|'); V.part[code] = part; rerender(); return; }
    U.at[b.dataset.mesSync] = nowStamp(); persist();
    toast('<b>Thành công</b><br>Đồng bộ dữ liệu MES thành công');
    rerender();
  });
  function reset() { U = { at: {} }; persist(); }

  window.SxMes = { projectTab, reset };
})();
