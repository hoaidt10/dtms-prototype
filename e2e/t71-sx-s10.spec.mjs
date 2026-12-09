// @ts-check
// T71 S10 (D-124): SX-17 Nhu cầu vật tư (MBOM × số lượng, tồn kho, còn thiếu, hạn đặt hàng; Thêm mới / Sửa / Xoá / Tạo từ MBOM) → Lập đề xuất mua sắm chọn sẵn;
// Góp ý 27/11: một mã ĐXMS; được duyệt (SX-MS) thì mới gọi API-01 tạo ĐXMS trên ĐTMS; danh sách Gói thầu, hợp đồng đọc ngược ĐTMS.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

test.describe.configure({ timeout: 120000 });
const BA = /SCR-|SX-\d\d\b|UC-|task 0|Prototype|minh hoạ|GIẢ LẬP/;
const as = async (page, pid, hash) => { await page.evaluate(([p, h]) => { Flow.setPersona(p); location.hash = h; App.render(); }, [pid, hash]); };
const row = (page, text) => page.locator('.vtable tbody tr', { hasText: text });
const ncRow = (page, project, mat) => page.locator('.vtable tbody tr', { hasText: project }).filter({ hasText: mat });
const openTask = async (page, pid, step) => {
  await as(page, pid, '#/sx/viec-cua-toi');
  await page.locator('[data-sx-tasks] tbody tr', { hasText: step }).first().click();
  await expect(page.locator('[data-sbar="process"]')).toContainText(step);
};

test('Nhu cầu vật tư: còn thiếu, hạn đặt hàng, trạng thái theo đề xuất; sửa, thêm mới, xoá, tạo từ MBOM', async ({ page }) => {
  await fresh(page, '#/sx/nhu-cau');
  await as(page, 'sxpm', '#/sx/nhu-cau');
  await expect(page.locator('.pg-title')).toContainText('Nhu cầu vật tư');
  // hoaidt10 09/12: bỏ menu Cung ứng vật tư — route #/sx/nhu-cau còn mở được nhưng không còn mục menu.
  await expect(page.locator('.sb-nav [data-go="sx/nhu-cau"]')).toHaveCount(0);
  // 30/11: một dòng / vật tư (không tự tách đợt); bảng MBOM đổi tên Định mức vật tư (MBOM).
  await expect(page.locator('[data-sxnc-cat] h3')).toHaveText('Định mức vật tư (MBOM)');
  const nr = (code) => page.locator('.vtable tbody tr', { has: page.locator(`[data-sxnc-view="${code}"]`) });
  await page.locator('[data-tkw]').fill('NCVT-001-0'); // các dòng 01…09 của DA-SX-2026-001 trên một trang
  await page.locator('[data-tkw]').press('Enter');
  // Pin VT-25 (NCVT-001-04): nhu cầu 2 × 40 = 80, tồn 30, thiếu 50; dự án VMC tổng thầu, leadtime 12 tuần → mặc định Đối tác mua ((b) Q7).
  await expect(nr('NCVT-001-04')).toContainText('80');
  await expect(nr('NCVT-001-04')).toContainText('50');
  await expect(nr('NCVT-001-04')).toContainText('Đối tác mua');
  await expect(nr('NCVT-001-04').locator('[data-sxnc-sel]')).toHaveCount(0);
  await expect(nr('NCVT-001-01')).toContainText('Đã đề xuất');
  await expect(nr('NCVT-001-01')).toContainText('ĐXMS-2026-0058');
  await expect(nr('NCVT-001-01').locator('[data-sxnc-sel], [data-sxnc-del]')).toHaveCount(0);
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  // Bấm dòng mở Xem chi tiết.
  await nr('NCVT-001-04').locator('td').nth(8).click();
  await expect(page.locator('.vmodal')).toContainText('Xem chi tiết nhu cầu vật tư');
  await page.locator('.vmodal [data-close]').first().click();
  // Sửa: số lượng và chuyển sang VHT mua trực tiếp → thiếu 60, ngày cần đã qua hạn đặt hàng.
  await nr('NCVT-001-04').locator('[data-sxnc-edit]').click();
  await page.locator('.vmodal [data-ef="ncQty"]').fill('90');
  await page.locator('.vmodal [data-vsel="ef-ncBuyer"]').click(); await page.locator('.vsel-panel [data-opt="VHT"]').click();
  await page.locator('.vmodal #ok').click();
  await expect(nr('NCVT-001-04')).toContainText('60');
  await expect(nr('NCVT-001-04')).toContainText('Trễ hạn đặt hàng');
  await expect(nr('NCVT-001-04').locator('[data-sxnc-sel]')).toHaveCount(1);
  // Khối 2: thêm mới dòng cho dự án chưa có nhu cầu, xoá; tạo từ MBOM thêm phần còn lại.
  await as(page, 'sxk2', '#/sx/nhu-cau');
  const cnt = () => page.evaluate(() => SxNc.all().length), n0 = await cnt();
  await page.locator('[data-sxnc-add]').click();
  await page.locator('.vmodal [data-vsel="ef-ncMat"]').click();
  await page.locator('.vsel-panel [data-opt^="DA-SX-2026-004|"]').first().click();
  await page.locator('.vmodal [data-ef="ncQty"]').fill('3000');
  await page.locator('.vmodal [data-ef="ncNeed"]').fill('01/02/2027');
  await page.locator('.vmodal #ok').click();
  expect(await cnt()).toBe(n0 + 1);
  await page.locator('[data-tkw]').fill('NCVT-004');
  await page.locator('[data-tkw]').press('Enter');
  await expect(page.locator('.vtable tbody tr', { has: page.locator('[data-sxnc-view="NCVT-004-01"]') })).toContainText('01/02/2027');
  await page.locator('.vtable tbody tr', { has: page.locator('[data-sxnc-view="NCVT-004-01"]') }).locator('[data-sxnc-del]').click();
  await page.locator('#cf-ok').click();
  await expect(page.locator('.vtable tbody tr', { has: page.locator('[data-sxnc-view="NCVT-004-01"]') })).toHaveCount(0);
  expect(await cnt()).toBe(n0);
  await page.locator('[data-sxnc-mbom]').click();
  await page.locator('.vmodal [data-vsel="ef-ncProject"]').click();
  await page.locator('.vsel-panel [data-opt="DA-SX-2026-004"]').click();
  await page.locator('.vmodal #ok').click();
  const added = await page.evaluate(() => SxNc.all().filter((r) => r.project === 'DA-SX-2026-004').length);
  expect(added).toBeGreaterThan(0);
  expect(page.errors).toEqual([]);
});

test('Nhu cầu vật tư → Lập danh mục vật tư cần mua (Nháp, sửa) → Gửi phê duyệt → Lãnh đạo Khối từ chối / duyệt → Lập đề xuất mua sắm từ danh mục đã duyệt', async ({ page }) => {
  await fresh(page, '#/sx/nhu-cau');
  await as(page, 'qt', '#/sx/nhu-cau');
  await expect(page.locator('[data-sxnc-dm]')).toContainText('Danh mục vật tư cần mua');
  // Chọn dòng VHT mua trực tiếp còn thiếu → Lập danh mục vật tư cần mua.
  const sel = page.locator('[data-sxnc-sel]').first();
  const nc = await sel.getAttribute('data-sxnc-sel');
  const mat = await page.evaluate((c) => SxNc.all().find((r) => r.code === c).mat, nc);
  await sel.check();
  await expect(page.locator('[data-sxnc-prop]')).toContainText('Lập danh mục vật tư cần mua');
  await page.locator('[data-sxnc-prop]').click();
  await expect(page).toHaveURL(/#\/sx\/nhu-cau\/dm\/DMVT-2026-\d{3}$/);
  const dm = decodeURIComponent(page.url().split('/').pop());
  await expect(page.locator('.ginfo').first()).toContainText('Nháp');
  await expect(page.locator('[data-sxdm-detail]')).toContainText(mat);
  // Chưa duyệt: không lập được đề xuất; nhu cầu chuyển Đang lập danh mục.
  await expect(page.locator(`[data-go="sx/mua-sam/create/dm/${dm}"]`)).toHaveCount(0);
  expect(await page.evaluate((c) => SxNc.dmApproved().some((x) => x.code === c), dm)).toBe(false);
  // Sửa số lượng.
  await page.locator(`[data-sxdm-edit="${dm}"]`).first().click();
  await page.locator(`.vmodal [data-dme-qty="${mat}"]`).fill('7');
  await page.locator('.vmodal #dme-ok').click();
  await expect(page.locator('[data-sxdm-detail] tbody')).toContainText('7');
  // Gửi phê duyệt → Từ chối (lý do) → sửa, gửi lại → Duyệt.
  const task = async () => { const c = await page.evaluate((o) => SxFlow.cases(o, 'SX-DMVT').slice(-1)[0], dm); return [c.tokens[0].who, `#/sx/viec/${encodeURIComponent(c.code)}/${c.tokens[0].id}`]; };
  await page.locator(`[data-sxdm-submit="${dm}"]`).first().click();
  await page.locator('.vmodal [data-dm-send-ok]').click();
  await expect(page.locator('.ginfo').first()).toContainText('Chờ phê duyệt');
  await as(page, 'qt', '#/sx/nhu-cau');
  await page.locator('[data-tkw]').fill(nc);
  await page.locator('[data-tkw]').press('Enter');
  await expect(page.locator('.vtable tbody tr', { has: page.locator(`[data-sxnc-view="${nc}"]`) })).toContainText('Danh mục chờ duyệt');
  let [who, h] = await task();
  await as(page, who, h);
  await expect(page.locator('[data-sxdm-detail]')).toContainText(mat);
  await page.locator('[data-sx-do="1"]').click();
  await page.locator('.vmodal [data-ef="ykNoiDung"]').fill('Giảm số lượng theo tồn kho mới.');
  await page.locator('.vmodal #ok').click();
  await as(page, 'qt', '#/sx/nhu-cau/dm/' + dm);
  await expect(page.locator('.ginfo').first()).toContainText('Bị từ chối');
  await expect(page.locator('.hd-alert.error')).toContainText('Giảm số lượng theo tồn kho mới');
  await page.locator(`[data-sxdm-submit="${dm}"]`).first().click();
  await page.locator('.vmodal [data-dm-send-ok]').click();
  [who, h] = await task();
  await as(page, who, h);
  await page.locator('[data-sx-do="0"]').click();
  await page.locator('.vmodal #ok').click();
  await as(page, 'qt', '#/sx/nhu-cau/dm/' + dm);
  await expect(page.locator('.ginfo').first()).toContainText('Đã phê duyệt');
  // Góp ý 30/11: đã duyệt chưa lập đề xuất → chỉ nút Lập đề xuất mua sắm đầu màn (không banner, không link ở ô Đề xuất mua sắm).
  await expect(page.locator(`[data-go="sx/mua-sam/create/dm/${dm}"]`)).toHaveCount(1);
  await expect(page.locator('[data-sxdm-ready]')).toHaveCount(0);
  // Đã duyệt → Lập đề xuất mua sắm từ danh mục.
  await page.locator(`[data-go="sx/mua-sam/create/dm/${dm}"]`).first().click();
  await expect(page.locator('.pg-title')).toContainText('Lập đề xuất mua sắm');
  await expect(page.locator(`[data-sxm-qty="${mat}"]`)).toHaveValue('7');
  await page.locator('[data-sxm-form] button[type="submit"]').click();
  await page.locator('.vmodal [data-sxm-send-ok]').click();
  await expect(page).toHaveURL(/#\/sx\/mua-sam$/);
  const ref = await page.evaluate((c) => SxMs.all().find((x) => x.dm === c).ref, dm);
  expect(await page.evaluate((o) => SxMs.byCode(o).code, ref)).toBe(''); // đề xuất chưa duyệt ở QLSX → chưa tạo ĐXMS
  await as(page, 'qt', '#/sx/nhu-cau');
  await page.locator('[data-tkw]').fill(nc);
  await page.locator('[data-tkw]').press('Enter');
  await expect(page.locator('.vtable tbody tr', { has: page.locator(`[data-sxnc-view="${nc}"]`) })).toContainText('Đang đề xuất');
  expect(page.errors).toEqual([]);
});

test('Gói thầu, hợp đồng: đọc ngược ĐTMS theo phạm vi vai, mở đề xuất nguồn', async ({ page }) => {
  await fresh(page, '#/sx/goi-thau-hd');
  await as(page, 'sxpm', '#/sx/goi-thau-hd');
  await expect(page.locator('.pg-title')).toContainText('Danh sách gói thầu, hợp đồng');
  await expect(page.locator('.vtable tbody tr.click')).toHaveCount(2);
  await expect(row(page, 'GT-2026-0008')).toContainText('Gói thầu');
  await expect(row(page, 'HĐ-2026-0019')).toContainText('14.650.000.000');
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  await row(page, 'HĐ-2026-0019').locator('a.link', { hasText: 'ĐXMS-2026-0058' }).click();
  await expect(page.locator('main')).toContainText('Mua sắm vật tư leadtime dài VT-25 đợt 1');
  await as(page, 'sxk2', '#/sx/goi-thau-hd');
  await expect(page.locator('.vtable tbody tr.click')).not.toHaveCount(0);
  await expect(page.locator('.vtable tbody')).not.toContainText('DA-SX-2026-001');
  expect(page.errors).toEqual([]);
});
