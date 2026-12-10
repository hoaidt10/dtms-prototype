/* Phân hệ Quản lý sản xuất — Kết quả sản xuất & giao hàng theo dự án (góp ý VHT Khối 2, 03/12/2026).
   Khối dùng chung cho tab Tiến độ và chất lượng (sx-btp.js) và Nghiệm thu sản phẩm (OQC) (sx-nghiem-thu.js):
   - Tab Tiến độ và chất lượng: ô chỉ số kết quả sản xuất (sản lượng, lỗi IPQC trong ngày / lũy kế — chi tiết theo ngày, theo loại lỗi ở 2 bảng theo hạng mục của sx-btp.js);
     tiến độ IQC theo lô hàng về; tiến độ vật tư linh kiện (VTLK) theo hợp đồng mua sắm: đã giao / dự kiến giao / bị chậm (góp ý 08/12: chuyển từ tab Nghiệm thu).
   - Tab Nghiệm thu sản phẩm (OQC): nhập kho thành phẩm về VHT theo lô giao hàng của hợp đồng sản xuất (với đối tác sản xuất / VMC); xuất hàng so với kế hoạch giao hàng thành phẩm.
   Nguồn số liệu sản xuất, đo kiểm, IQC theo khối: Khối 1 = VMMS; Khối 2, 3 = MES của đối tác sản xuất (kết nối MES làm sau — GIẢ LẬP, coi như MES có đủ dữ liệu).
   Nhập / xuất kho: hệ thống Quản lý kho; hợp đồng mua sắm, lịch giao: ĐTMS. Dữ liệu mẫu hư cấu, chỉ xem. */
(function () {
  const D = window.D;
  const { esc, badge } = window.UI;
  const K = () => window.Thau.kit;
  const NC = (n, c, o) => window.SxChung.nameCode(n, c, o);
  const rerender = () => window.App.render();
  const DAY = 86400000;
  const ms = (iso) => Date.parse(String(iso).slice(0, 10) + 'T00:00:00');
  const dmy = (s) => { if (!s) return ''; const [y, m, d] = String(s).slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
  const num = (n) => Number(n || 0).toLocaleString('vi-VN');
  const pct = (a, b, d) => (b ? (a / b * 100).toFixed(d == null ? 1 : d).replace('.', ',') + '%' : '-');
  const today = () => D.sxToday;
  const lateDays = (due) => Math.max(0, Math.round((ms(today()) - ms(due)) / DAY));

  /* ---------- Nguồn dữ liệu theo khối ---------- */
  const isMes = (p) => p.khoi !== 'K1';
  const facName = (p) => (p.factory ? (window.Catalog.rows('sx-don-vi').find((r) => r.code === p.factory) || {}).name || p.factory : '');
  const srcText = (p) => (isMes(p) ? `MES đối tác${facName(p) ? ' — ' + facName(p) : ''}` : 'VMMS');

  /* ---------- Dữ liệu mẫu ----------
     day: [ngày, kế hoạch ngày, số đạt, số lỗi] — 7 ngày gần nhất; lũy kế trước cửa sổ = tổng − cộng 7 ngày (khớp nhật ký sản lượng / trạm đo).
     err: [mã lỗi, mô tả, loại kiểm IPQC|OQC, công đoạn / trạm, trong ngày, lũy kế]; cộng "trong ngày" = số lỗi ngày cuối, cộng lũy kế = tổng lỗi.
     iqc: [lô IQC, hợp đồng mua sắm, mã vật tư, ngày về, SL về, đã kiểm, đạt, không đạt, ghi chú].
     lots: hợp đồng sản xuất → [lô giao, SL theo HĐ, hạn giao, SL đã nhập kho, ngày nhập, phiếu nhập kho, biên bản nghiệm thu, ghi chú].
     ship: [đợt giao, đơn vị nhận, ngày kế hoạch, SL kế hoạch, SL đã xuất, phiếu xuất kho, ngày xuất].
     vtlk: hợp đồng mua sắm → [mã vật tư, SL theo HĐ, đã giao, dự kiến giao (SL), ngày dự kiến / hạn giao]. Phần chưa giao quá hạn = bị chậm. */
  const DATA = {
    'DA-SX-2026-001': {
      total: { ok: 22, ng: 14 },
      day: [['2026-11-10', 1, 1, 1], ['2026-11-11', 1, 1, 0], ['2026-11-12', 1, 0, 2], ['2026-11-13', 1, 1, 0], ['2026-11-14', 1, 1, 1], ['2026-11-15', 0, 0, 0], ['2026-11-16', 1, 1, 1]],
      err: [['RF-01', 'Công suất phát thấp hơn chỉ tiêu', 'IPQC', 'Đo kiểm sản phẩm hoàn chỉnh', 1, 8], ['CON-03', 'Đầu nối MIL-38999 lỏng chân tiếp xúc', 'IPQC', 'Lắp ráp, tích hợp', 0, 3],
        ['ANT-02', 'Hệ số sóng đứng (VSWR) anten vượt ngưỡng', 'IPQC', 'Đồng điều chỉnh', 0, 2], ['LBL-01', 'Thiếu nhãn sê-ri trên vỏ', 'OQC', 'Kiểm tra xuất xưởng', 0, 1]],
      iqc: [['IQC-2026-0712', 'HĐ-2026-0019', 'FPGA-XC7K325', '2026-08-10', 34, 34, 34, 0, ''], ['IQC-2026-0713', 'HĐ-2026-0019', 'RF-PA-25W', '2026-08-10', 52, 52, 52, 0, ''],
        ['IQC-2026-0901', 'HĐ-2026-0019', 'RF-PA-25W', '2026-11-14', 28, 28, 0, 0, 'Tạm dừng — thiếu CO (BT-2026-004)'], ['IQC-2026-0915', 'HĐ-2026-0047', 'PSU-28V-200W', '2026-11-15', 20, 8, 8, 0, '']],
      lots: [{ hd: 'HĐ-2026-0019', name: 'Hợp đồng tổng thầu VT-25 đợt 1 với VMC', partner: 'Công ty Mua sắm Sản xuất Viettel (VMC)', rows: [
        ['Lô 1', 12, '2026-11-15', 0, '', '', '', 'Đang nghiệm thu (NT-2026-005)'], ['Lô 2', 14, '2026-11-30', 0, '', '', '', ''], ['Lô 3', 14, '2026-12-10', 0, '', '', '', '']] }],
      ship: [['Đợt 1', 'Đơn vị sử dụng thuộc Bộ Quốc phòng', '2026-11-30', 12, 0, '', ''], ['Đợt 2', 'Đơn vị sử dụng thuộc Bộ Quốc phòng', '2026-12-15', 28, 0, '', '']],
      vtlk: [{ hd: 'HĐ-2026-0019', name: 'Hợp đồng tổng thầu VT-25 đợt 1 với VMC (vật tư leadtime dài)', ncc: 'Công ty Mua sắm Sản xuất Viettel (VMC)', rows: [
        ['FPGA-XC7K325', 34, 34, 0, '2026-08-10'], ['RF-PA-25W', 80, 80, 0, '2026-08-10']] },
        { hd: 'HĐ-2026-0047', name: 'Hợp đồng mua nguồn, pin VT-25', ncc: 'Công ty Cổ phần Thiết bị điện tử Sao Mai', rows: [
          ['PSU-28V-200W', 40, 20, 20, '2026-11-25'], ['BAT-LI-12V', 40, 0, 40, '2026-11-10']] }],
    },
    'DA-SX-2026-003': {
      total: { ok: 92000, ng: 831 },
      day: [['2026-11-10', 1200, 1180, 11], ['2026-11-11', 1200, 0, 0], ['2026-11-12', 1200, 0, 0], ['2026-11-13', 1200, 1150, 9], ['2026-11-14', 1200, 1210, 12], ['2026-11-15', 1200, 1190, 10], ['2026-11-16', 1200, 1050, 8]],
      err: [['SMT-01', 'Thiếu thiếc chân chip MT7981', 'IPQC', 'Gia công bo mạch (SMT) — AOI', 3, 312], ['SMT-02', 'Lệch vị trí linh kiện', 'IPQC', 'Gia công bo mạch (SMT) — AOI', 2, 168],
        ['FCT-01', 'Không phát Wi-Fi băng 5 GHz', 'IPQC', 'Kiểm tra chức năng (FCT)', 1, 121], ['FCT-02', 'Công suất phát thấp', 'IPQC', 'Kiểm tra chức năng (FCT)', 1, 96],
        ['OQC-01', 'Trầy xước vỏ', 'OQC', 'Kiểm tra xuất xưởng', 0, 84], ['OQC-02', 'Thiếu adapter trong hộp', 'OQC', 'Kiểm tra xuất xưởng', 1, 50]],
      iqc: [['IQC-2026-0455', 'HĐ-2026-0024', 'SOC-MT7981', '2026-05-18', 105000, 105000, 105000, 0, ''], ['IQC-2026-0456', 'HĐ-2026-0024', 'DDR4-512M', '2026-05-18', 98000, 98000, 98000, 0, ''],
        ['IQC-2026-0470', 'HĐ-2026-0024', 'ADAPTER-12V', '2026-05-26', 120000, 120000, 119640, 360, 'Đạt có điều kiện — 0,3% lỗi vỏ'],
        ['IQC-2026-1102', 'HĐ-2026-0024', 'PCB-WM6', '2026-11-12', 30000, 18000, 17950, 50, ''], ['IQC-2026-1110', 'HĐ-2026-0024', 'CASE-WM6', '2026-11-15', 30000, 0, 0, 0, '']],
      lots: [{ hd: 'HĐ-2026-0024', name: 'Hợp đồng gia công WM-6 với Nhà máy lắp ráp Hải Phòng', partner: 'Nhà máy lắp ráp thiết bị viễn thông Hải Phòng', rows: [
        ['Lô 1', 20000, '2026-06-20', 20000, '2026-06-20', 'PNK-2026-0402', '41/BB-NT', ''], ['Lô 2', 20000, '2026-07-25', 20000, '2026-07-25', 'PNK-2026-0455', '52/BB-NT', ''],
        ['Lô 3', 20000, '2026-08-30', 20000, '2026-08-29', 'PNK-2026-0508', '63/BB-NT', ''], ['Lô 4', 20000, '2026-10-05', 20000, '2026-10-03', 'PNK-2026-0561', '74/BB-NT', ''],
        ['Lô 5', 20000, '2026-11-10', 0, '', '', '', 'Đã sản xuất 12.500 — dừng 2 ngày bảo trì lò hàn'], ['Lô 6', 20000, '2026-11-30', 0, '', '', '', '']] }],
      ship: [['Đợt 1', 'Viettel Lào (khách hàng thị trường)', '2026-07-15', 40000, 40000, 'PXK-2026-0611', '2026-07-28'], ['Đợt 2', 'Viettel Lào (khách hàng thị trường)', '2026-10-15', 40000, 40000, 'PXK-2026-0874', '2026-10-12'],
        ['Đợt 3', 'Viettel Lào (khách hàng thị trường)', '2026-12-10', 40000, 0, '', '']],
      vtlk: [{ hd: 'HĐ-2026-0024', name: 'Hợp đồng gia công WM-6 với Nhà máy lắp ráp Hải Phòng (vật tư VHT mua trực tiếp)', ncc: 'Nhà máy lắp ráp thiết bị viễn thông Hải Phòng', rows: [
        ['SOC-MT7981', 105000, 105000, 0, '2026-05-18'], ['DDR4-512M', 98000, 98000, 0, '2026-05-18'], ['ADAPTER-12V', 120000, 120000, 0, '2026-05-26'],
        ['PCB-WM6', 120000, 90000, 30000, '2026-11-25'], ['CASE-WM6', 120000, 90000, 30000, '2026-11-05']] }],
    },
    'DA-SX-2026-005': {
      total: { ok: 30000, ng: 246 },
      day: [['2026-11-10', 600, 600, 5], ['2026-11-11', 600, 600, 6], ['2026-11-12', 500, 500, 4], ['2026-11-13', 400, 400, 3], ['2026-11-14', 300, 300, 2], ['2026-11-15', 0, 0, 0], ['2026-11-16', 0, 0, 0]],
      err: [['SMT-01', 'Thiếu thiếc chân chip MT7981', 'IPQC', 'Gia công bo mạch (SMT) — AOI', 0, 92], ['FCT-01', 'Không phát Wi-Fi băng 5 GHz', 'IPQC', 'Kiểm tra chức năng (FCT)', 0, 71],
        ['OQC-01', 'Trầy xước vỏ', 'OQC', 'Kiểm tra xuất xưởng', 0, 83]],
      iqc: [['IQC-2026-0391', 'HĐ-2026-0021', 'SOC-MT7981', '2026-03-20', 30000, 30000, 30000, 0, ''], ['IQC-2026-0392', 'HĐ-2026-0021', 'PCB-WM6', '2026-03-22', 30000, 30000, 29980, 20, '']],
      lots: [{ hd: 'HĐ-2026-0021', name: 'Hợp đồng gia công WM-6 thị trường Campuchia', partner: 'Nhà máy lắp ráp thiết bị viễn thông Hải Phòng', rows: [
        ['Lô 1', 10000, '2026-07-31', 10000, '2026-07-30', 'PNK-2026-0470', '58/BB-NT', ''], ['Lô 2', 10000, '2026-09-30', 10000, '2026-09-28', 'PNK-2026-0540', '70/BB-NT', ''],
        ['Lô 3', 10000, '2026-11-20', 10000, '2026-11-16', 'PNK-2026-0612', '', 'Chờ biên bản nghiệm thu']] }],
      ship: [['Đợt 1', 'Viettel Campuchia (khách hàng thị trường)', '2026-10-10', 15000, 15000, 'PXK-2026-0850', '2026-10-09'], ['Đợt 2', 'Viettel Campuchia (khách hàng thị trường)', '2026-11-25', 15000, 9000, 'PXK-2026-0921', '2026-11-14']],
      vtlk: [{ hd: 'HĐ-2026-0021', name: 'Hợp đồng gia công WM-6 thị trường Campuchia', ncc: 'Nhà máy lắp ráp thiết bị viễn thông Hải Phòng', rows: [
        ['SOC-MT7981', 30000, 30000, 0, '2026-03-20'], ['PCB-WM6', 30000, 30000, 0, '2026-03-22']] }],
    },
  };
  const dataOf = (p) => DATA[p.code] || null;
  const MAT = { 'PCB-WM6': 'Bo mạch in WM-6', 'CASE-WM6': 'Vỏ nhựa WM-6', 'ADAPTER-12V': 'Bộ đổi nguồn 12V', 'BAT-LI-12V': 'Pin Li-ion 12V', 'PSU-28V-200W': 'Bộ nguồn 28V 200W' };
  const matName = (c) => (Object.values(D.sxMbom || {}).flat().find((m) => m.code === c) || {}).name || MAT[c] || c;

  /* ---------- Khung hiển thị ---------- */
  const tiles = (l) => `<div class="kq-tiles${l.length === 3 ? ' n3' : ''}">${l.map(([t, n, d, c]) => `<div class="kq-tile"><span class="t">${esc(t)}</span><span class="n num ${c || ''}">${n}</span>${d ? `<span class="d">${d}</span>` : ''}</div>`).join('')}</div>`;
  const bar = (v) => `<div class="kq-bar" title="${esc(String(v).replace('.', ','))}%"><i style="width:${Math.min(100, v)}%"></i></div>`;
  const card = (title, cap, body, attr) => `<section class="vcard pad24" ${attr || ''}><div class="vcard-h"><h3>${esc(title)}</h3>${cap ? `<span class="cap">${cap}</span>` : ''}</div>${body}</section>`;
  const empty = (t) => `<p class="faint">${esc(t)}</p>`;
  const CSS = `<style data-kq-css>
    .kq-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:16px} .kq-tiles.n3{grid-template-columns:repeat(3,minmax(0,1fr))}
    .kq-sum{margin-top:12px;font-size:13px} .kq-tile{border:1px solid var(--n200,#E4E7EC);border-radius:10px;padding:12px 16px;background:#fff;display:flex;flex-direction:column;gap:2px}
    .kq-tile .t{font-size:13px;color:var(--n500,#667085)} .kq-tile .n{font-size:22px;font-weight:600;line-height:30px} .kq-tile .d{font-size:12px;color:var(--n500,#667085)}
    .kq-bar{height:6px;border-radius:3px;background:var(--n200,#E4E7EC);overflow:hidden;margin-top:6px} .kq-bar i{display:block;height:100%;background:#E5002D}
    .kq-sub{font-weight:600;margin:20px 0 8px} .kq-src{display:inline-block;padding:0 8px;border-radius:12px;font-size:12px;line-height:20px;background:#EEF3FF;color:#2E5BDB;margin-left:8px;font-weight:500}
    @media (max-width:1150px){.kq-tiles,.kq-tiles.n3{grid-template-columns:repeat(2,minmax(0,1fr))}}</style>`;
  const srcTag = (p) => `<span class="kq-src">Nguồn: ${esc(srcText(p))}</span>`;

  /* ---------- Tab Tiến độ và chất lượng: Kết quả sản xuất + Tổng hợp lỗi + Tiến độ IQC ---------- */
  /* Góp ý 08/12: khối Kết quả sản xuất chỉ còn ô chỉ số của cả dự án. Sản lượng theo ngày và lỗi IPQC theo loại xem trong 2 bảng theo hạng mục (sx-btp.js),
     lọc được theo khoảng ngày; tổng các hạng mục khớp các ô dưới đây. Lỗi = lỗi đo kiểm IPQC trong sản xuất (OQC ở tab Nghiệm thu sản phẩm (OQC)). */
  function prodBlocks(p) {
    const d = dataOf(p);
    if (!d) return CSS + card('Kết quả sản xuất', srcTag(p), empty('Chưa có số liệu sản xuất: số liệu đồng bộ khi dự án bắt đầu sản xuất.'), 'data-kq-prod');
    /* hoaidt10 09/12: chỉ số lũy kế đến hiện tại — Sản lượng (số lượng, % tổng dự án), Lỗi IQC (lô vật tư không đạt / đã kiểm), Lỗi IPQC (lỗi / đạt + lỗi); bỏ các ô trong ngày. */
    const cumPct = d.total.ok / p.qty * 100;
    const iqcChk = d.iqc.reduce((a, r) => a + r[5], 0), iqcNg = d.iqc.reduce((a, r) => a + r[7], 0);
    const t = tiles([
      ['Sản lượng lũy kế đến hiện tại', `${num(d.total.ok)} <small class="faint" style="font-size:13px;font-weight:400">/ ${num(p.qty)} ${esc(p.unitName)}</small>`, `${pct(d.total.ok, p.qty)} tổng dự án${bar(cumPct)}`],
      ['Lỗi IQC lũy kế đến hiện tại', num(iqcNg), `Tỷ lệ lỗi ${pct(iqcNg, iqcChk)} · ${num(iqcChk)} đơn vị vật tư đã kiểm`, iqcNg ? 't-err' : ''],
      ['Lỗi IPQC lũy kế đến hiện tại', num(d.total.ng), `Tỷ lệ lỗi ${pct(d.total.ng, d.total.ok + d.total.ng)}`, d.total.ng ? 't-err' : ''],
    ]);
    return CSS + card('Kết quả sản xuất', `Lũy kế đến ngày ${dmy(today())}${srcTag(p)}`, t, 'data-kq-prod');
  }
  const iqcSt = (r) => (r[8] && /Tạm dừng/.test(r[8]) ? ['Tạm dừng', 'error'] : r[5] === 0 ? ['Chờ IQC', 'default'] : r[5] < r[4] ? ['Đang kiểm', 'info'] : r[7] ? ['Đạt có điều kiện', 'warning'] : ['Hoàn thành', 'success']);
  function iqcBlock(p) {
    const k = K(), d = dataOf(p);
    if (!d || !d.iqc.length) return card('Tiến độ IQC', srcTag(p), empty('Chưa có lô vật tư về chờ kiểm tra đầu vào.'), 'data-kq-iqc');
    const l = d.iqc.slice().sort((a, b) => (a[3] < b[3] ? 1 : -1)).map((r) => ({ r, st: iqcSt(r) }));
    const sum = (i) => d.iqc.reduce((a, r) => a + r[i], 0);
    const t = tiles([
      ['Lô hàng về', num(l.length), `${num(sum(4))} đơn vị vật tư`],
      ['Đã kiểm xong', num(l.filter((x) => ['Hoàn thành', 'Đạt có điều kiện'].includes(x.st[0])).length), `${pct(sum(5), sum(4))} số lượng đã kiểm`],
      ['Đang kiểm / chờ IQC', num(l.filter((x) => ['Đang kiểm', 'Chờ IQC'].includes(x.st[0])).length), `${num(sum(4) - sum(5))} đơn vị chưa kiểm`],
      ['Không đạt / tạm dừng', num(l.filter((x) => x.st[0] === 'Tạm dừng').length + d.iqc.filter((r) => r[7]).length), `${num(sum(7))} đơn vị không đạt`, sum(7) || l.some((x) => x.st[0] === 'Tạm dừng') ? 't-err' : ''],
    ]);
    const tb = window.SxChung.table([['Lô IQC', 130], ['Vật tư', 200], ['Hợp đồng mua sắm', 120], ['Ngày về', 100], ['SL về', 90, 'r'], ['Đã kiểm', 90, 'r'], ['Đạt', 90, 'r'], ['Không đạt', 90, 'r'], ['Tiến độ kiểm', 100, 'r'], ['Trạng thái', 150, 'c']], l,
      ({ r, st }) => `<td>${esc(r[0])}</td><td>${NC(matName(r[2]), r[2])}</td><td>${esc(r[1])}</td><td class="num">${esc(dmy(r[3]))}</td><td class="r num">${num(r[4])}</td><td class="r num">${num(r[5])}</td>
        <td class="r num">${num(r[6])}</td><td class="r num${r[7] ? ' t-err' : ''}">${num(r[7])}</td><td class="r num">${pct(r[5], r[4], 0)}</td><td class="c">${badge(...st)}${r[8] ? `<div class="faint" style="font-size:12px">${esc(r[8])}</div>` : ''}</td>`, null, 'kq-iqc:' + p.code);
    return card('Tiến độ IQC', `Kiểm tra vật tư đầu vào theo lô hàng về${srcTag(p)}`, t + tb, 'data-kq-iqc');
  }

  /* ---------- Tab Nghiệm thu sản phẩm (OQC): Nhập kho theo lô / hợp đồng SX + Xuất hàng ---------- */
  const lotSt = (r) => (r[3] >= r[1] ? ['Đã nhập kho', 'success'] : r[3] > 0 ? ['Nhập một phần', 'info'] : today() > r[2] ? ['Chậm giao', 'error'] : ['Chưa đến hạn', 'default']);
  const shipSt = (r) => (r[4] >= r[3] ? ['Đã xuất đủ', 'success'] : today() > r[2] ? ['Chậm giao', 'error'] : r[4] > 0 ? ['Đang xuất', 'info'] : ['Chưa đến hạn', 'default']);
  const V = { open: {} };
  function ntBlocks(p) {
    const k = K(), d = dataOf(p);
    if (!d) return CSS + card('Nhập kho, xuất hàng và vật tư linh kiện', '', empty('Chưa có số liệu nhập kho, xuất hàng: số liệu đồng bộ khi dự án có hợp đồng sản xuất, lô giao hàng.'), 'data-kq-nt');
    const lots = d.lots.flatMap((h) => h.rows.map((r) => ({ h, r, st: lotSt(r) })));
    const stocked = lots.reduce((a, x) => a + x.r[3], 0), shipped = d.ship.reduce((a, r) => a + r[4], 0), shipPlan = d.ship.reduce((a, r) => a + r[3], 0);
    const shipDue = d.ship.filter((r) => r[2] <= today()).reduce((a, r) => a + r[3], 0);
    const t = tiles([
      ['Đã nhập kho về VHT', `${num(stocked)} <small class="faint" style="font-size:13px;font-weight:400">/ ${num(p.qty)}</small>`, `${pct(stocked, p.qty)} tổng dự án${bar(stocked / p.qty * 100)}`],
      ['Lô giao chậm', num(lots.filter((x) => x.st[0] === 'Chậm giao').length), `${num(lots.filter((x) => x.st[0] === 'Đã nhập kho').length)} / ${num(lots.length)} lô đã nhập kho`, lots.some((x) => x.st[0] === 'Chậm giao') ? 't-err' : ''],
      ['Đã xuất hàng', `${num(shipped)} <small class="faint" style="font-size:13px;font-weight:400">/ ${num(shipPlan)}</small>`, `Kế hoạch đến hôm nay ${num(shipDue)}${bar(shipPlan ? shipped / shipPlan * 100 : 0)}`, shipped < shipDue ? 't-err' : ''],
    ]);
    /* 1. Nhập kho theo lô giao hàng, gom theo hợp đồng sản xuất. */
    const lotRows = d.lots.map((h) => {
      const rs = h.rows.map((r) => ({ h, r, st: lotSt(r) })), q = rs.reduce((a, x) => a + x.r[1], 0), s = rs.reduce((a, x) => a + x.r[3], 0);
      return { key: h.hd, h, q, s, children: rs.map((x, i) => Object.assign({ key: `${h.hd}.${i}` }, x)) };
    });
    const openL = V.open['l:' + p.code] || (V.open['l:' + p.code] = new Set(lotRows.map((r) => r.key)));
    const lotTb = window.UI.vTreeTable({ id: 'kq-lot-' + p.code, expanded: openL, empty: 'Chưa có hợp đồng sản xuất', rows: lotRows,
      onToggle: (key) => { if (openL.has(key)) openL.delete(key); else openL.add(key); rerender(); },
      columns: [
        { h: 'Hợp đồng sản xuất / lô giao hàng', w: 300, toggler: true, cell: (x) => (x.children ? `<b>${NC(x.h.name, x.h.hd)}</b><div class="faint">${esc(x.h.partner)}</div>` : esc(x.r[0])) },
        { h: 'SL theo hợp đồng', w: 120, align: 'r', cell: (x) => `<span class="num">${num(x.children ? x.q : x.r[1])}</span>` },
        { h: 'Hạn giao', w: 100, cell: (x) => (x.children ? k.dash : `<span class="num">${esc(dmy(x.r[2]))}</span>`) },
        { h: 'Đã nhập kho', w: 110, align: 'r', cell: (x) => `<span class="num">${num(x.children ? x.s : x.r[3])}</span>` },
        { h: 'Còn lại', w: 100, align: 'r', cell: (x) => { const v = x.children ? x.q - x.s : x.r[1] - x.r[3]; return `<span class="num${v && !x.children && x.st[0] === 'Chậm giao' ? ' t-err' : ''}">${num(v)}</span>`; } },
        { h: 'Ngày nhập', w: 100, cell: (x) => (x.children || !x.r[4] ? k.dash : `<span class="num">${esc(dmy(x.r[4]))}</span>`) },
        { h: 'Phiếu nhập kho / biên bản', w: 160, cell: (x) => (x.children ? k.dash : x.r[5] ? `${esc(x.r[5])}${x.r[6] ? `<div class="faint">BB ${esc(x.r[6])}</div>` : ''}` : k.dash) },
        { h: 'Trạng thái', w: 150, align: 'c', cell: (x) => (x.children ? `<span class="num">${pct(x.s, x.q, 0)}</span>` : `${badge(...x.st)}${x.st[0] === 'Chậm giao' ? `<div class="faint" style="font-size:12px">Chậm ${lateDays(x.r[2])} ngày</div>` : ''}${x.r[7] ? `<div class="faint" style="font-size:12px">${esc(x.r[7])}</div>` : ''}`) },
      ] });
    /* 2. Xuất hàng / kế hoạch giao hàng thành phẩm. */
    const shipTb = window.SxChung.table([['Đợt giao', 80], ['Đơn vị nhận', 220], ['Ngày kế hoạch', 110], ['SL kế hoạch', 100, 'r'], ['SL đã xuất', 100, 'r'], ['Còn lại', 90, 'r'], ['Phiếu xuất kho', 140], ['Ngày xuất', 100], ['Trạng thái', 140, 'c']], d.ship,
      (r) => { const st = shipSt(r); return `<td>${esc(r[0])}</td><td>${k.clamp(r[1])}</td><td class="num">${esc(dmy(r[2]))}</td><td class="r num">${num(r[3])}</td><td class="r num">${num(r[4])}</td>
        <td class="r num${st[0] === 'Chậm giao' ? ' t-err' : ''}">${num(r[3] - r[4])}</td><td>${r[5] ? esc(r[5]) : k.dash}</td><td class="num">${r[6] ? esc(dmy(r[6])) : k.dash}</td><td class="c">${badge(...st)}</td>`; },
      `<tfoot><tr><td></td><td colspan="3"><b>Tổng cộng</b></td><td class="r num"><b>${num(shipPlan)}</b></td><td class="r num"><b>${num(shipped)}</b></td><td class="r num"><b>${num(shipPlan - shipped)}</b></td><td colspan="3"></td></tr></tfoot>`, 'kq-ship:' + p.code);
    return CSS + `<section class="vcard pad24" data-kq-nt><div class="vcard-h"><h3>Tổng hợp nhập kho, xuất hàng</h3><span class="cap">Ngày ${dmy(today())}</span></div>${t}</section>`
      + card('Kết quả nhập kho về VHT theo lô giao hàng', 'Theo từng hợp đồng sản xuất với đối tác sản xuất / VMC · Nguồn: Quản lý kho (phiếu nhập kho)', lotTb, 'data-kq-lot')
      + card('Xuất hàng / kế hoạch giao hàng thành phẩm', 'Nguồn: Quản lý kho (phiếu xuất kho)', shipTb, 'data-kq-ship');
  }

  /* ---------- Tiến độ VTLK theo hợp đồng mua sắm (góp ý 08/12: chuyển từ tab Nghiệm thu sản phẩm; hoaidt10 10/12: hiện ở tab con Tiến độ VTLK của tab Đầu tư mua sắm) ---------- */
  function vtlkBlock(p) {
    const k = K(), d = dataOf(p);
    const cap = 'Theo từng hợp đồng mua sắm của dự án · Nguồn: ĐTMS (lịch giao), Quản lý kho (hàng về)';
    if (!d || !d.vtlk.length) return CSS + card('Tiến độ vật tư linh kiện (VTLK)', cap, empty('Chưa có hợp đồng mua sắm vật tư linh kiện của dự án.'), 'data-kq-vtlk');
    const vt = d.vtlk.flatMap((h) => h.rows.map((r) => ({ h, r, late: r[3] && today() > r[4] ? r[3] : 0 })));
    const lateHd = d.vtlk.filter((h) => vt.some((x) => x.h === h && x.late)).length;
    const t = tiles([
      ['Hợp đồng mua sắm', num(d.vtlk.length), `${num(vt.length)} mặt hàng vật tư linh kiện`],
      ['Mặt hàng đã giao đủ', `${num(vt.filter((x) => x.r[2] >= x.r[1]).length)} <small class="faint" style="font-size:13px;font-weight:400">/ ${num(vt.length)}</small>`, `${num(vt.filter((x) => x.r[2] < x.r[1] && !x.late).length)} mặt hàng đang giao`],
      ['Hợp đồng có VTLK chậm', `${num(lateHd)} <small class="faint" style="font-size:13px;font-weight:400">/ ${num(d.vtlk.length)}</small>`, `${num(vt.filter((x) => x.late).length)} mặt hàng bị chậm`, lateHd ? 't-err' : ''],
    ]);
    const vtRows = d.vtlk.map((h) => {
      const rs = vt.filter((x) => x.h === h);
      return { key: h.hd, h, n: rs.length, full: rs.filter((x) => x.r[2] >= x.r[1]).length, exp: rs.filter((x) => x.r[3] && !x.late).length, late: rs.filter((x) => x.late).length,
        children: rs.map((x, i) => Object.assign({ key: `${h.hd}.${i}` }, x)) };
    });
    const openV = V.open['v:' + p.code] || (V.open['v:' + p.code] = new Set(vtRows.map((r) => r.key)));
    const vtSt = (x) => (x.r[2] >= x.r[1] ? ['Đã giao đủ', 'success'] : x.late ? ['Bị chậm', 'error'] : ['Đang giao', 'info']);
    const vtTb = window.UI.vTreeTable({ id: 'kq-vt-' + p.code, expanded: openV, empty: 'Chưa có hợp đồng mua sắm', rows: vtRows,
      onToggle: (key) => { if (openV.has(key)) openV.delete(key); else openV.add(key); rerender(); },
      columns: [
        { h: 'Hợp đồng mua sắm / vật tư', w: 300, toggler: true, cell: (x) => (x.children ? `<b>${NC(x.h.name, x.h.hd)}</b><div class="faint">${esc(x.h.ncc)}</div>` : NC(matName(x.r[0]), x.r[0])) },
        { h: 'SL theo hợp đồng', w: 120, align: 'r', cell: (x) => (x.children ? `<span class="faint">${x.n} mặt hàng</span>` : `<span class="num">${num(x.r[1])}</span>`) },
        { h: 'Đã giao', w: 100, align: 'r', cell: (x) => (x.children ? `<span class="num">${x.full}/${x.n}</span>` : `<span class="num">${num(x.r[2])}</span>`) },
        { h: 'Dự kiến giao', w: 100, align: 'r', cell: (x) => (x.children ? `<span class="num">${x.exp}</span>` : x.r[3] && !x.late ? `<span class="num">${num(x.r[3])}</span>` : k.dash) },
        { h: 'Ngày dự kiến / hạn giao', w: 130, cell: (x) => (x.children || x.r[2] >= x.r[1] ? k.dash : `<span class="num${x.late ? ' t-err' : ''}">${esc(dmy(x.r[4]))}</span>`) },
        { h: 'Bị chậm', w: 90, align: 'r', cell: (x) => (x.children ? `<span class="num${x.late ? ' t-err' : ''}">${x.late}</span>` : x.late ? `<span class="num t-err">${num(x.late)}</span>` : k.dash) },
        { h: 'Số ngày chậm', w: 100, align: 'r', cell: (x) => (!x.children && x.late ? `<span class="num t-err">${lateDays(x.r[4])}</span>` : k.dash) },
        { h: 'Trạng thái', w: 140, align: 'c', cell: (x) => (x.children ? (x.late ? badge('Có vật tư chậm', 'error') : x.full === x.n ? badge('Đã giao đủ', 'success') : badge('Đang giao', 'info')) : badge(...vtSt(x))) },
      ] });
    return CSS + card('Tiến độ vật tư linh kiện (VTLK)', cap, t + vtTb, 'data-kq-vtlk'); // CSS: tab con Tiến độ VTLK mở độc lập với tab Tiến độ và chất lượng
  }

  /* ---------- hoaidt10 10/12: tab Nghiệm thu sản phẩm (OQC) — bảng 2 "Kết quả nhập kho về VHT theo lô giao hàng" gộp nhập kho theo lô + xuất hàng / kế hoạch giao hàng thành phẩm ----------
     Cây Hợp đồng sản xuất → Lô giao hàng. Đợt xuất hàng phân vào lô theo thứ tự nhập trước – xuất trước (lô theo hạn giao, đợt theo ngày kế hoạch): một lô có thể thuộc nhiều đợt.
     Tồn kho VHT = đã nhập kho − đã xuất. Trạng thái: Đã giao khách hàng | Chậm xuất hàng | Chậm giao (về kho) | Nhập một phần | Đã nhập kho, chờ xuất | Chưa đến hạn. */
  function stockShip(p) {
    const k = K(), d = dataOf(p), cap = 'Theo hợp đồng sản xuất với đối tác sản xuất / VMC · Nguồn: Quản lý kho (phiếu nhập kho, phiếu xuất kho)';
    if (!d) return CSS + card('Kết quả nhập kho về VHT theo lô giao hàng', cap, empty('Chưa có số liệu nhập kho, xuất hàng: số liệu đồng bộ khi dự án có hợp đồng sản xuất, lô giao hàng.'), 'data-kq-lot');
    const seg = d.ship.slice().sort((a, b) => (a[2] < b[2] ? -1 : 1)).map((r) => ({ r, plan: r[3], done: r[4] }));
    const lots = d.lots.flatMap((h) => h.rows.map((r) => ({ h, r }))).sort((a, b) => (a.r[2] < b.r[2] ? -1 : 1));
    lots.forEach((x) => {
      let need = x.r[1]; x.sh = []; x.out = 0;
      seg.forEach((s) => { if (need <= 0 || s.plan <= 0) return; const t = Math.min(need, s.plan), dn = Math.min(t, s.done); s.plan -= t; s.done -= dn; need -= t; x.out += dn; x.sh.push({ r: s.r, q: t, dn }); });
      const lateOut = x.sh.some((s) => s.dn < s.q && today() > s.r[2]);
      x.st = x.out >= x.r[1] ? ['Đã giao khách hàng', 'success'] : lateOut ? ['Chậm xuất hàng', 'error'] : x.r[3] >= x.r[1] ? ['Đã nhập kho, chờ xuất', 'info'] : lotSt(x.r);
    });
    const rows = d.lots.map((h) => { const rs = lots.filter((x) => x.h === h).sort((a, b) => (a.r[0] < b.r[0] ? -1 : 1)); const sum = (f) => rs.reduce((a, x) => a + f(x), 0);
      return { key: h.hd, h, q: sum((x) => x.r[1]), s: sum((x) => x.r[3]), o: sum((x) => x.out), children: rs.map((x, i) => Object.assign({ key: `${h.hd}.${i}` }, x)) }; });
    const open = V.open['ls:' + p.code] || (V.open['ls:' + p.code] = new Set(rows.map((r) => r.key)));
    const shCell = (x, f) => (x.sh.length ? x.sh.map(f).join('') : k.dash);
    const tb = window.UI.vTreeTable({ id: 'kq-ls-' + p.code, expanded: open, empty: 'Chưa có hợp đồng sản xuất', rows,
      onToggle: (key) => { if (open.has(key)) open.delete(key); else open.add(key); rerender(); },
      columns: [
        { h: 'Hợp đồng sản xuất / lô giao hàng', w: 280, toggler: true, cell: (x) => (x.children ? `<b>${NC(x.h.name, x.h.hd)}</b><div class="faint">${esc(x.h.partner)}</div>` : esc(x.r[0])) },
        { h: 'SL theo hợp đồng', w: 140, align: 'r', cell: (x) => `<span class="num">${num(x.children ? x.q : x.r[1])}</span>` },
        { h: 'Hạn giao về kho', w: 130, cell: (x) => (x.children ? k.dash : `<span class="num">${esc(dmy(x.r[2]))}</span>`) },
        { h: 'Đã nhập kho', w: 100, align: 'r', cell: (x) => `<span class="num">${num(x.children ? x.s : x.r[3])}</span>` },
        { h: 'Ngày nhập / phiếu nhập kho', w: 210, cell: (x) => (x.children || !x.r[4] ? k.dash : `<span class="num">${esc(dmy(x.r[4]))}</span><div class="faint">${esc(x.r[5])}${x.r[6] ? ` · BB ${esc(x.r[6])}` : ''}</div>`) },
        { h: 'Đợt xuất hàng / đơn vị nhận', w: 230, cell: (x) => (x.children ? k.dash : shCell(x, (s) => `<div>${esc(s.r[0])} · ${num(s.q)}<div class="faint">${esc(s.r[1])}</div></div>`)) },
        { h: 'Ngày kế hoạch xuất', w: 150, cell: (x) => (x.children ? k.dash : shCell(x, (s) => `<div class="num${s.dn < s.q && today() > s.r[2] ? ' t-err' : ''}">${esc(dmy(s.r[2]))}</div>`)) },
        { h: 'Đã xuất', w: 90, align: 'r', cell: (x) => `<span class="num">${num(x.children ? x.o : x.out)}</span>` },
        { h: 'Phiếu xuất kho / ngày xuất', w: 210, cell: (x) => (x.children ? k.dash : shCell(x, (s) => (s.dn && s.r[5] ? `<div>${esc(s.r[5])}<span class="faint"> · ${esc(dmy(s.r[6]))}</span></div>` : '')) || k.dash) },
        { h: 'Tồn kho VHT', w: 100, align: 'r', cell: (x) => `<span class="num">${num(x.children ? x.s - x.o : Math.max(0, x.r[3] - x.out))}</span>` },
        { h: 'Trạng thái', w: 170, align: 'c', cell: (x) => (x.children ? `<span class="num">Nhập ${pct(x.s, x.q, 0)} · xuất ${pct(x.o, x.q, 0)}</span>` : `${badge(...x.st)}${x.st[0] === 'Chậm giao' ? `<div class="faint" style="font-size:12px">Chậm ${lateDays(x.r[2])} ngày</div>` : ''}${x.r[7] ? `<div class="faint" style="font-size:12px">${esc(x.r[7])}</div>` : ''}`) },
      ] });
    const tot = rows.reduce((a, r) => [a[0] + r.q, a[1] + r.s, a[2] + r.o], [0, 0, 0]);
    const sumLine = `<div class="kq-sum faint">Tổng: theo hợp đồng <b class="num">${num(tot[0])}</b> · đã nhập kho <b class="num">${num(tot[1])}</b> · đã xuất <b class="num">${num(tot[2])}</b> · tồn kho VHT <b class="num">${num(tot[1] - tot[2])}</b></div>`;
    return CSS + card('Kết quả nhập kho về VHT theo lô giao hàng', cap, tb + sumLine, 'data-kq-lot data-kq-ship');
  }
  window.SxKq = { isMes, srcText, dataOf, prodBlocks, iqcBlock, vtlkBlock, ntBlocks, stockShip, matName };
})();
