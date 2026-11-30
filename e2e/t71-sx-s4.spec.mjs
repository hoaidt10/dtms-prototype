// @ts-check
// T71 S4 (D-121 Q6): SX-10 đề xuất mua sắm từ sản xuất — MBOM dự toán, tồn kho; tab Mua sắm & hợp đồng đọc ngược ĐTMS (API-02/03/04).
// Góp ý 30/11: đề xuất lập từ danh mục vật tư cần mua đã phê duyệt. Góp ý 27/11: một mã (mã ĐXMS), một tên; phải được Lãnh đạo Khối duyệt (SX-MS) thì mới gọi API-01 tạo ĐXMS trên ĐTMS; cột Trạng thái phê duyệt và Trạng thái gửi ĐTMS.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

test.describe.configure({ timeout: 120000 });
const BA = /SCR-|SX-\d\d\b|UC-|task 0|Prototype|minh hoạ|GIẢ LẬP/;
const as = async (page, pid, hash) => { await page.evaluate(([p, h]) => { Flow.setPersona(p); location.hash = h; App.render(); }, [pid, hash]); };
const pick = async (page, id, val) => { await page.locator(`[data-vsel="${id}"]`).click(); await page.locator(`.vsel-panel [data-opt="${val}"]`).click(); };

test('SX-10 danh sách: một mã ĐXMS một tên, Trạng thái gửi ĐTMS / Trạng thái phê duyệt; ĐXMS mở Chi tiết ĐTMS; tab Mua sắm & hợp đồng có hợp đồng, nhập kho', async ({ page }) => {
  await fresh(page, '#/sx/mua-sam');
  await as(page, 'sxpm', '#/sx/mua-sam');
  await expect(page.locator('.pg-title')).toContainText('Danh sách đề xuất mua sắm từ sản xuất');
  await expect(page.locator('.vtable thead')).toContainText('Trạng thái gửi ĐTMS');
  await expect(page.locator('.vtable thead')).toContainText('Trạng thái phê duyệt');
  await expect(page.locator('.vtable tbody tr')).toHaveCount(2);
  await expect(page.locator('main')).not.toContainText('ĐXSX');
  const ok = page.locator('.vtable tbody tr', { hasText: 'ĐXMS-2026-0058' });
  await expect(ok).toContainText('Đã gửi');
  await expect(ok).toContainText('Đã phê duyệt');
  await expect(ok.locator('[data-sxm-del], [data-go$="/edit"]')).toHaveCount(0); // đã vào quy trình phê duyệt ĐTMS
  const err = page.locator('.vtable tbody tr', { hasText: 'Chưa có mã ĐXMS' });
  await expect(err).toContainText('Gửi lỗi');
  await expect(err.locator('[data-sxm-resend]')).toHaveCount(1);
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  // ĐXMS mở thẳng Chi tiết đề xuất mua sắm của ĐTMS (nguồn Phân hệ Quản lý sản xuất).
  await ok.locator('a.link').first().click();
  await expect(page.locator('main')).toContainText('Phân hệ Quản lý sản xuất · DA-SX-2026-001');
  await as(page, 'sxk2', '#/sx/du-an/DA-SX-2026-003');
  await page.locator('[data-ttab="ms"]').click();
  await expect(page.locator('[data-sx-ms]')).toContainText('ĐXMS-2026-0066');
  await expect(page.locator('[data-sx-ms]')).toContainText('Trạng thái phê duyệt');
  await expect(page.locator('[data-sx-ms]')).toContainText('51.600.000.000');
  await expect(page.locator('[data-sx-ms]')).toContainText('PNK-2026-0561');
  expect(page.errors).toEqual([]);
});

test('Sản phẩm chưa qua cổng chuyển giao thì chưa lập được đề xuất', async ({ page }) => {
  await fresh(page, '#/sx/mua-sam');
  // (b) Q2: Thêm mới dự án chỉ chọn sản phẩm đã chuyển giao; dữ liệu chuyển đổi (dự án TS-08 lập trước khi có hệ thống) vẫn bị chặn ở đề xuất mua sắm.
  await page.evaluate(() => {
    localStorage.setItem('sx-proto-du-an', JSON.stringify({ created: [{ code: 'DA-SX-2026-005', name: 'Sản xuất TS-08', khoi: 'K1', basis: ['NV', 'QĐ 1/QĐ-VHT'], product: 'TS-08', version: 'v1.0_HW_Rev1',
      model: 'VHT_TU_SX', qty: 2, unitName: 'bộ', factory: null, pm: 'sxpm', start: '2026-12-01', end: '2027-09-30', status: 'PREPARING', perf: 0, cap: 1, baseline: '2026-11-10', creator: 'sxpm', created: '2026-11-01', docs: [], hist: [] }], edit: {}, docs: {}, hist: {} }));
    // Góp ý 30/11: đề xuất lập từ danh mục vật tư cần mua đã phê duyệt.
    localStorage.setItem('sx-proto-nc', JSON.stringify({ dm: [{ code: 'DMVT-2026-090', project: 'DA-SX-2026-005', title: 'Danh mục TS-08', lines: [['TS08-X', 2]], creator: 'sxpm', created: '2026-11-01', approved: '2026-11-02', approver: 'sxld' }] }));
  });
  await page.reload();
  await as(page, 'sxpm', '#/sx/mua-sam/create/dm/DMVT-2026-090');
  await expect(page.locator('#sxm-title')).toHaveValue('Mua sắm vật tư sản xuất TS-08 đợt 1 theo DMVT-2026-090');
  await page.locator('[data-sxm-form] button[type="submit"]').click();
  await expect(page.locator('.hd-alert.error')).toContainText('chưa có trong Kho sản phẩm sẵn sàng sản xuất');
  await expect(page).toHaveURL(/create\/dm\/DMVT-2026-090$/);
  expect(page.errors).toEqual([]);
});

test('Cảnh C: lập đề xuất từ danh mục vật tư cần mua đã duyệt, Gửi phê duyệt — chưa duyệt thì chưa tạo ĐXMS; Lãnh đạo Khối duyệt → tạo ĐXMS trên ĐTMS (một mã); từ chối thì sửa gửi lại; gửi lại đề xuất gửi lỗi; xoá nháp', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  // Không có danh mục đã duyệt → màn lập đề xuất báo cần lập danh mục trước.
  await as(page, 'sxpm', '#/sx/mua-sam/create/DA-SX-2026-001');
  await expect(page.locator('[data-sxm-lines]')).toContainText('Chưa có danh mục vật tư cần mua đã phê duyệt');
  await page.locator('[data-sxm-form] button[type="submit"]').click();
  await expect(page.locator('[data-sxm-form]')).toContainText('Bạn cần chọn Danh mục vật tư cần mua đã được phê duyệt.');
  // Danh mục mẫu DMVT-2026-001 (QĐ-12, đã duyệt) → Lập đề xuất mua sắm: dự án, vật tư, số lượng theo danh mục, không sửa.
  await as(page, 'sxpm', '#/sx/nhu-cau/dm/DMVT-2026-001');
  await page.locator('[data-go="sx/mua-sam/create/dm/DMVT-2026-001"]').first().click();
  await expect(page.locator('.pg-title')).toContainText('Lập đề xuất mua sắm');
  await expect(page.locator('#sxm-title')).toHaveValue('Mua sắm vật tư sản xuất QĐ-12 đợt 1 theo DMVT-2026-001');
  await expect(page.locator('[data-sxm-lines] tbody tr')).toHaveCount(2);
  await expect(page.locator('[data-sxm-qty="IR-DET-640"]')).toHaveValue('4');
  await expect(page.locator('[data-sxm-qty="IR-DET-640"]')).toBeDisabled();
  await expect(page.locator('[data-sxm-on="IR-DET-640"]')).toBeDisabled();
  // Lưu nháp → Xoá nháp → danh mục lại sẵn sàng lập đề xuất.
  await page.locator('#sxm-title').fill('Đề xuất nháp để xoá');
  await page.locator('[data-sxm-save]').click();
  const d = page.locator('.vtable tbody tr', { hasText: 'Đề xuất nháp để xoá' });
  await expect(d).toContainText('Nháp');
  await d.locator('[data-sxm-del]').click();
  await page.locator('#cf-ok').click();
  await expect(page.locator('.vtable tbody')).not.toContainText('Đề xuất nháp để xoá');
  // Lập lại, Gửi phê duyệt.
  await as(page, 'sxpm', '#/sx/mua-sam/create/dm/DMVT-2026-001');
  const n0 = await page.evaluate(() => Flow.dxmsAll().length);
  await page.locator('[data-sxm-form] button[type="submit"]').click();
  await page.locator('.vmodal [data-sxm-send-ok]').click();
  await expect(page).toHaveURL(/#\/sx\/mua-sam$/);
  const r = page.locator('.vtable tbody tr', { hasText: 'theo DMVT-2026-001' });
  await expect(r).toContainText('Chờ phê duyệt');
  await expect(r).toContainText('Chưa gửi');
  await expect(r).toContainText('Chưa có mã ĐXMS');
  expect(await page.evaluate(() => Flow.dxmsAll().length)).toBe(n0);
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  const ref = await page.evaluate(() => SxMs.all().find((x) => x.dm === 'DMVT-2026-001').ref);
  const task = async () => { const c = await page.evaluate((o) => SxFlow.cases(o, 'SX-MS').slice(-1)[0], ref); return `#/sx/viec/${encodeURIComponent(c.code)}/${c.tokens[0].id}`; };
  // Từ chối → sửa (ghi chú) → gửi lại.
  await as(page, 'sxld', await task());
  await expect(page.locator('[data-sxm-detail]')).toContainText('IR-DET-640');
  await page.locator('[data-sx-do="1"]').click();
  await page.locator('.vmodal [data-ef="ykNoiDung"]').fill('Bổ sung thời gian thực hiện.');
  await page.locator('.vmodal #ok').click();
  await as(page, 'sxpm', '#/sx/mua-sam');
  await expect(r).toContainText('Bị từ chối');
  expect(await page.evaluate(() => Flow.dxmsAll().length)).toBe(n0);
  await r.locator('[data-go$="/edit"]').click();
  await expect(page.locator('.hd-alert.error')).toContainText('Bổ sung thời gian thực hiện');
  await page.locator('#sxm-period').fill('01/2027 – 06/2027');
  await page.locator('[data-sxm-form] button[type="submit"]').click();
  await page.locator('.vmodal [data-sxm-send-ok]').click();
  await expect(r).toContainText('Chờ phê duyệt');
  // Duyệt → tạo ĐXMS trên ĐTMS.
  await as(page, 'sxld', await task());
  await page.locator('[data-sx-do="0"]').click();
  await page.locator('.vmodal #ok').click();
  await as(page, 'sxpm', '#/sx/mua-sam');
  const dx = await page.evaluate((o) => SxMs.byCode(o).code, ref);
  expect(dx).toMatch(/^ĐXMS-2026-\d{4}$/);
  expect(await page.evaluate(() => Flow.dxmsAll().length)).toBe(n0 + 1);
  expect(await page.evaluate((c) => { const x = Flow.findDxms(c); return [x.src, x.sxProject, x.unit]; }, dx)).toEqual(['SX', 'DA-SX-2026-002', 'Trung tâm Sản xuất']);
  await expect(r).toContainText(dx);
  await expect(r).toContainText('Đã phê duyệt');
  await expect(r).toContainText('Trên ĐTMS: Chưa khởi tạo');
  // Danh mục đã dùng: Đã lập đề xuất, không lập thêm.
  await as(page, 'sxpm', '#/sx/nhu-cau/dm/DMVT-2026-001');
  await expect(page.locator('.ginfo').first()).toContainText('Đã lập đề xuất');
  await expect(page.locator('[data-go="sx/mua-sam/create/dm/DMVT-2026-001"]')).toHaveCount(0);
  // Bên ĐTMS: nguồn Phân hệ Quản lý sản xuất.
  await as(page, 'admin', '#/luong/' + encodeURIComponent(dx));
  await expect(page.locator('main')).toContainText('Phân hệ Quản lý sản xuất · DA-SX-2026-002');
  // Gửi lại đề xuất đã duyệt nhưng gửi lỗi.
  await as(page, 'sxpm', '#/sx/mua-sam');
  const er = page.locator('.vtable tbody tr', { hasText: 'Mua sắm bổ sung đầu nối' });
  await er.locator('[data-sxm-resend]').click();
  await expect(er).toContainText(/ĐXMS-2026-\d{4}/);
  await expect(page.locator('.vtable tbody')).not.toContainText('Gửi lỗi');
  expect(page.errors).toEqual([]);
});
