/* Phân hệ Quản lý sản xuất — phần dùng chung (T71 S12, D-124; SX-ULNL "Xóa, Import, Export", "Tích hợp ký số MySign").
   - importDlg: Nhập Excel theo khuôn vht-import-dialog + bảng Kết quả nhập dữ liệu (như Nhập nhà cung cấp, Nhập công việc S9): file mẫu, kiểm lỗi từng dòng, chỉ ghi khi Xác nhận nhập.
   - mySign: hộp thoại Ký số MySign (khuôn vht-modal như SCR-21 Trình ký) — GIẢ LẬP P-258: thật = service ký số gọi MySign (Viettel-CA), người ký xác nhận trên ứng dụng điện thoại,
     hệ thống hỏi trạng thái đến khi có kết quả rồi đóng dấu chữ ký vào tệp PDF.
   Xuất Excel dùng chung nằm ở khuôn danh sách Thau.kit.listPage (tham số exp). */
(function () {
  const D = window.D, Flow = window.Flow;
  const { esc, icon, badge, toast, vModal } = window.UI;
  const pid = () => Flow.state.persona;
  const pName = (id) => { const p = D.personas.find((x) => x.id === id); return p ? p.name : ''; };
  const nowStamp = () => `${D.sxToday} ${new Date().toTimeString().slice(0, 5)}`;

  /* ---------- Nhập Excel ----------
     o = { entity (vd 'dự án sản xuất'), tpl (tên file mẫu), file (tên file giả lập chọn), cols [[nhãn, rộng]], rows() → [{ cells: [chuỗi], errs: [chuỗi], data }], commit(dòng hợp lệ) → số bản ghi, done(n) }. */
  function importDlg(o) {
    let file = null;
    const pick = () => {
      const m = vModal({ title: 'Nhập dữ liệu', size: 'w780', body: `<div class="imp" data-sx-imp-pick>
          <div class="imp-banner"><span class="imp-bl">${icon('file')}File mẫu nhập ${esc(o.entity)}</span>
            <button type="button" class="imp-tpl" data-imp-tpl>${icon('download')}Tải file mẫu</button></div>
          <button type="button" class="imp-zone" data-imp-zone><span class="imp-glyph">${icon('upload')}</span>
            <span class="imp-hint">${file ? esc(file) : 'Kéo thả file vào đây hoặc bấm để chọn'}</span>
            <span class="imp-sub">${file ? '14,2 KB' : 'Hỗ trợ định dạng .xlsx, .csv (tối đa 10MB)'}</span></button></div>`,
      actions: `<button class="vbtn secondary" data-close>Hủy</button><button class="vbtn primary" id="imp-go" ${file ? '' : 'disabled'}>Nhập dữ liệu</button>` });
      m.el.querySelector('[data-imp-tpl]').onclick = () => toast(`<b>Thành công</b><br>Đã tải file ${esc(o.tpl)}`);
      m.el.querySelector('[data-imp-zone]').onclick = () => { file = o.file; m.close(); pick(); };
      m.el.querySelector('#imp-go').onclick = () => { m.close(); result(); };
    };
    const result = () => {
      const res = o.rows(), ok = res.filter((r) => !r.errs.length), cell = (v) => (v != null && v !== '' ? esc(v) : '<span class="dash">-</span>');
      const body = res.map((r, i) => `<tr><td class="ord">${i + 1}</td><td class="c">${r.errs.length ? badge('Lỗi', 'error') : badge('Hợp lệ', 'success')}</td>
          <td>${r.errs.length ? `<span class="imp-err">${esc(r.errs.join(' '))}</span>` : '<span class="dash">-</span>'}</td>${r.cells.map((c) => `<td>${cell(c)}</td>`).join('')}</tr>`).join('');
      const m = vModal({ title: 'Kết quả nhập dữ liệu', size: 'xl', body: `<div class="imp-res" data-sx-imp>
          <div class="imp-top"><span class="imp-sum">${ok.length}/${res.length} dòng hợp lệ</span><button type="button" class="vbtn primary" data-imp-again>${icon('upload')} Nhập file mới</button></div>
          <div class="vtable-vp"><table class="vtable cat"><thead><tr><th class="ord">STT</th><th class="c" style="min-width:110px">Kết quả</th><th style="min-width:260px">Nội dung lỗi</th>
            ${o.cols.map(([h, w]) => `<th style="min-width:${w}px">${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${body}</tbody></table></div></div>`,
      actions: `<button class="vbtn secondary" data-close>Hủy</button><button class="vbtn primary" id="imp-ok" ${ok.length ? '' : 'disabled'}>Xác nhận nhập</button>` });
      m.el.querySelector('[data-imp-again]').onclick = () => { file = null; m.close(); pick(); };
      m.el.querySelector('#imp-ok').onclick = () => {
        const n = o.commit(ok);
        m.close();
        toast(`<b>Thành công</b><br>Nhập dữ liệu thành công (${n} ${o.unit || 'bản ghi'})`);
        if (o.done) o.done(n);
        window.App.render();
      };
    };
    pick();
  }

  /* ---------- Ký số MySign (GIẢ LẬP P-258) ----------
     o = { doc (tên tài liệu ký), reason (lý do ký) } → Promise { cert, serial, at, who } hoặc null khi huỷ.
     Bước 1: chọn chứng thư số + xác nhận; bước 2: chờ người ký xác nhận trên ứng dụng MySign (hệ thống hỏi trạng thái), xong thì trả kết quả. */
  const CERT = (id) => ({ serial: `54 03 ${String(id).length.toString(16).padStart(2, '0').toUpperCase()} 7A 1C ${(pName(id).length * 7).toString(16).toUpperCase().padStart(2, '0')} E2 91`, ca: 'Viettel-CA', to: '31/12/2027' });
  function mySign(o) {
    return new Promise((resolve) => {
      const who = pid(), c = CERT(who);
      let done = false;
      const end = (v) => { if (!done) { done = true; resolve(v); } };
      const m = vModal({ title: 'Ký số', size: 'md', body: `<div data-mysign>
          <div class="ginfo c2">
            <div class="span2"><div class="k">Tài liệu ký</div><div class="v">${esc(o.doc)}</div></div>
            <div class=""><div class="k">Người ký</div><div class="v">${esc(pName(who))}</div></div>
            <div class=""><div class="k">Hình thức ký</div><div class="v">Ký số MySign</div></div>
            <div class="span2"><div class="k">Chứng thư số</div><div class="v">${esc(`${pName(who)} — ${c.ca}, số sê-ri ${c.serial}, hiệu lực đến ${c.to}`)}</div></div>
            <div class="span2"><div class="k">Lý do ký</div><div class="v">${esc(o.reason || 'Phê duyệt')}</div></div></div>
          <p class="cap" data-mysign-st>Hệ thống gửi yêu cầu ký đến ứng dụng MySign trên điện thoại của bạn. Mở ứng dụng và xác nhận để hoàn tất.</p></div>`,
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-mysign-ok>Ký số</button>' });
      m.el.addEventListener('click', (e) => { if (e.target === m.el || e.target.closest('[data-close]')) end(null); });
      new MutationObserver((_, ob) => { if (!m.el.isConnected) { ob.disconnect(); end(null); } }).observe(document.body, { childList: true });
      const ok = m.el.querySelector('[data-mysign-ok]');
      ok.onclick = () => {
        ok.disabled = true; ok.textContent = 'Đang chờ xác nhận…';
        m.el.querySelector('[data-mysign-st]').innerHTML = `${icon('info')} Đã gửi yêu cầu ký đến ứng dụng MySign. Đang chờ bạn xác nhận trên điện thoại (tối đa 120 giây)…`;
        /* Hỏi trạng thái yêu cầu ký (GIẢ LẬP: người ký xác nhận sau khoảng 1 giây). */
        setTimeout(() => { if (done) return; const r = { cert: `${c.ca} · ${c.serial}`, at: nowStamp(), who }; done = true; m.close(); toast('<b>Thành công</b><br>Ký số thành công!'); resolve(r); }, 900);
      };
    });
  }
  /* Nhãn "Đã ký số" cho tài liệu / bước đã ký. */
  const signedBadge = (s) => `<span class="sx-signed" title="${esc(`${pName(s.who)} · ${s.cert} · ${s.at}`)}">${badge('Đã ký số', 'success')}</span>`;

  /* Góp ý 26/11 mục 3: không hiện cột mã riêng — ô tên kèm mã (tên trên, là link nếu mở được chi tiết; mã dòng nhỏ bên dưới). Dùng chung mọi bảng của phân hệ. */
  /* Góp ý 26/11 mục 1: tooltip ở mọi chỗ điều hướng sang màn khác — theo đường dẫn đích (xem chi tiết dự án, nhiệm vụ, công việc, phiếu, vật tư…). */
  const TIPS = [
    [/^sx\/du-an\/create/, 'Lập dự án sản xuất'], [/\/edit$/, 'Chỉnh sửa'], [/^sx\/du-an\/[^/]+/, 'Xem chi tiết dự án'], [/^sx\/du-an$/, 'Xem danh sách dự án sản xuất'],
    [/^sx\/bat-thuong\/./, 'Xem chi tiết phiếu bất thường'], [/^sx\/bat-thuong$/, 'Xem danh sách phiếu bất thường'],
    [/^sx\/thay-doi\/./, 'Xem chi tiết yêu cầu thay đổi kỹ thuật'], [/^sx\/thay-doi$/, 'Xem danh sách thay đổi kỹ thuật'],
    [/^sx\/nghiem-thu\/./, 'Xem chi tiết đề nghị nghiệm thu'], [/^sx\/nghiem-thu$/, 'Xem danh sách nghiệm thu sản phẩm'],
    [/^sx\/mua-sam\/create/, 'Lập đề xuất mua sắm'], [/^sx\/mua-sam\/./, 'Xem chi tiết đề xuất mua sắm'], [/^sx\/mua-sam$/, 'Xem danh sách đề xuất mua sắm'],
    [/^sx\/nhu-cau/, 'Xem nhu cầu vật tư'], [/^sx\/chuyen-giao\/./, 'Xem chi tiết hồ sơ chuyển giao'], [/^sx\/chuyen-giao$/, 'Xem danh sách hồ sơ chuyển giao'],
    [/^sx\/san-pham/, 'Xem sản phẩm sẵn sàng sản xuất'], [/^sx\/pasxkd\/./, 'Xem chi tiết phương án sản xuất kinh doanh'], [/^sx\/pasxkd$/, 'Xem danh sách phương án sản xuất kinh doanh'],
    [/^sx\/cong-viec\/create\/CN\/cha\//, 'Thêm công việc con'], [/^sx\/cong-viec\/create/, 'Thêm mới'], [/^sx\/cong-viec\/NV-/, 'Xem chi tiết nhiệm vụ'],
    [/^sx\/cong-viec\/don-vi$/, 'Xem danh sách nhiệm vụ đơn vị'], [/^sx\/cong-viec\/./, 'Xem chi tiết công việc'], [/^sx\/viec-cua-toi$/, 'Xem việc của tôi'],
    [/^sx\/viec\/[^/]+\/xem\//, 'Xem việc đã xử lý'], [/^sx\/viec\//, 'Mở màn hình xử lý'], [/^sx\/bao-cao\//, 'Xem báo cáo'], [/^luong\//, 'Xem chi tiết đề xuất mua sắm trên ĐTMS'],
  ];
  const tipOf = (go) => (TIPS.find(([re]) => re.test(decodeURIComponent(String(go || '')))) || [0, 'Xem chi tiết'])[1];
  /* Gắn tooltip tự động cho link / nút chỉ có icon điều hướng (data-go) chưa có title ở các màn Sản xuất — bảng, ô, popup sinh động đều có. */
  /* Góp ý 30/11: link điều hướng ở màn Sản xuất chỉ hiện tooltip, không đổi con trỏ thành dấu "?" (assets/app.css dùng chung đặt .link { cursor: help }) —
     ghi đè trong phạm vi html.sx-on (bật khi route #/sx/…), không đụng CSS dùng chung / màn ĐTMS. */
  const st = document.createElement('style');
  st.textContent = 'html.sx-on .link, html.sx-on a[data-go], html.sx-on .vtable .used { cursor: pointer; }';
  document.head.appendChild(st);
  const sxOn = () => document.documentElement.classList.toggle('sx-on', location.hash.startsWith('#/sx/'));
  window.addEventListener('hashchange', sxOn); sxOn();
  const tipAll = (root) => { if (!location.hash.startsWith('#/sx/')) return; root.querySelectorAll('a[data-go]:not([title]), button[data-go]:not([title])').forEach((el) => { if (el.tagName === 'BUTTON' && el.textContent.trim()) return; el.title = tipOf(el.dataset.go); }); };
  let tipQueued = false;
  new MutationObserver(() => { if (tipQueued) return; tipQueued = true; Promise.resolve().then(() => { tipQueued = false; tipAll(document); }); }).observe(document.documentElement, { childList: true, subtree: true });
  /* hoaidt10 10/12: nút thao tác (Sửa, Xoá, Cập nhật… không có data-go riêng) trong dòng bấm được của danh sách (tr.click[data-go]) chỉ chạy thao tác của nút,
     không mở chi tiết theo dòng — tạm gỡ data-go của dòng trong lần bấm (bắt ở pha capture, trả lại sau khi các bộ xử lý chạy xong). */
  document.addEventListener('click', (e) => {
    if (!location.hash.startsWith('#/sx/') || !e.target.closest) return;
    const b = e.target.closest('.acts button, .acts label'); if (!b || b.closest('[data-go]') !== b.closest('tr.click[data-go]')) return;
    const tr = b.closest('tr.click[data-go]'); if (!tr) return;
    const go = tr.dataset.go; tr.removeAttribute('data-go'); setTimeout(() => { if (tr.isConnected) tr.dataset.go = go; }, 0);
  }, true);
  function nameCode(name, code, o) {
    const k = window.Thau.kit, opt = o || {}, label = name ? k.clamp(name) : esc(code || '');
    const head = opt.go ? `<a class="link" data-go="${opt.go}" title="${esc(opt.tip || tipOf(opt.go))}">${label}</a>` : label;
    return name && code ? `${head}<div class="faint">${esc(code)}</div>` : head || k.dash;
  }
  /* Dự án: tên dự án kèm mã (không link — điều hướng dự án ở màn Dự án sản xuất). */
  const projCell = (code) => { const p = code && window.SxDuAn && window.SxDuAn.byCode(code); return p ? nameCode(p.name, p.code) : code ? esc(code) : window.Thau.kit.dash; };
  /* Góp ý 30/11: nút thao tác trong bảng thống nhất là icon (tooltip + aria-label = tên thao tác), cột Thao tác ngay sau cột STT. */
  /* Icon riêng của bảng (20px, nét currentColor 1.5 như Sửa / Xoá): send = Gửi / Trình phê duyệt (icon rocket của UI vẽ nét trắng cho nền đỏ — chìm trên nền trắng), approve = Phê duyệt / Sử dụng (check của UI chỉ 12px). */
  const SVG2 = {
    send: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5 21 3Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    approve: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.5"/><path d="m8 12.3 2.7 2.7L16 9.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  SVG2.propose = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 3v5h5M12 11v6M9 14h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'; // Lập đề xuất (tài liệu +), góp ý 30/11
  const ib = (ic, label, attrs) => `<button type="button" class="vbtn icon ghost" aria-label="${esc(label)}" title="${esc(label)}" ${attrs || ''}>${SVG2[ic] || icon(ic)}</button>`;
  const upIcon = (label, attrs) => `<label class="vbtn icon ghost" aria-label="${esc(label)}" title="${esc(label)}">${icon('upload')}<input type="file" hidden ${attrs || ''}></label>`;
  const acts = (html) => `<td class="c"><div class="acts">${html || ''}</div></td>`;
  /* Góp ý 30/11: mọi bảng của phân hệ có phân trang như màn danh sách (bộ phân trang chung UI.pager, trạng thái trang ở kit.LST,
     sự kiện bấm do thau.js xử lý). Khoá trạng thái = route + tiêu đề cột (+ thứ tự xuất hiện trong cùng lần vẽ) — truyền id khi cần cố định.
     STT đánh tiếp theo trang. Không dùng cho bảng trong hộp thoại / bảng nhập liệu của form (đổi trang vẽ lại màn). */
  const seen = new Map(); let seenQ = false;
  function table(cols, rows, cell, foot, id) {
    const k = window.Thau.kit;
    if (!id) {
      const base = 'sxt:' + location.hash.split('?')[0] + '|' + cols.map((c) => c[0]).join('|'), n = (seen.get(base) || 0) + 1;
      seen.set(base, n); id = n > 1 ? base + '#' + n : base;
      if (!seenQ) { seenQ = true; Promise.resolve().then(() => { seen.clear(); seenQ = false; }); }
    }
    const L = k.LST[id] || (k.LST[id] = { page: 1, size: 10, psOpen: false });
    const pages = Math.max(1, Math.ceil(rows.length / L.size)); if (L.page > pages) L.page = pages;
    const off = (L.page - 1) * L.size;
    return k.table(cols, rows.slice(off, off + L.size), (r, i) => cell(r, off + i), foot).replace(/<td class="ord">(\d+)<\/td>/g, (m, n) => `<td class="ord">${Number(n) + off}</td>`)
      + window.UI.pager({ id, total: rows.length, page: L.page, size: L.size, open: L.psOpen });
  }
  window.SxChung = { importDlg, mySign, signedBadge, nameCode, projCell, tipOf, ib, upIcon, acts, table };
})();
