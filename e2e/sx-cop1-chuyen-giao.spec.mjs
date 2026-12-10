// @ts-check
// hoaidt10 09/12: bỏ menu Chuyển giao từ nghiên cứu; Thêm mới dự án bỏ Số lượng / Đơn vị tính, thêm "Chuyển giao từ nghiên cứu" (dự án COP1 Hoàn thành nghiệm thu);
// tab Hồ sơ chuyển giao của dự án có 2 tab con [Hồ sơ chuyển giao] (tài liệu release theo phiên bản từ COP1) và [Sản phẩm sẵn sàng].
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

test.describe.configure({ timeout: 120000 });
const as = async (page, pid, hash) => { await page.evaluate(([p, h]) => { Flow.setPersona(p); location.hash = h; App.render(); }, [pid, hash]); };
const pick = async (page, id, val) => { await page.locator(`[data-vsel="${id}"]`).click(); await page.locator(`.vsel-panel [data-opt="${val}"]`).click(); };

test('Menu không còn Chuyển giao từ nghiên cứu', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'qt', '#/sx/du-an');
  await expect(page.locator('.sb-nav', { hasText: 'Chuyển giao từ nghiên cứu' })).toHaveCount(0);
  await expect(page.locator('.sb-nav [data-go="sx/san-pham"]')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('Thêm mới: chọn COP1 Hoàn thành → đồng bộ hồ sơ và sản phẩm sẵn sàng sang tab Hồ sơ chuyển giao', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxk2', '#/sx/du-an/create');
  await expect(page.locator('#sxf-qty')).toHaveCount(0);
  await expect(page.locator('[data-vsel="sxf-unit"]')).toHaveCount(0);
  // Chỉ dự án COP1 Hoàn thành của khối: không có ONT-X2 (đang thực hiện), không có dự án Khối 1.
  await page.locator('[data-vsel="sxf-cop1"]').click();
  await expect(page.locator('.vsel-panel [data-opt="DA-NC-2025-041"]')).toHaveCount(0);
  await expect(page.locator('.vsel-panel [data-opt="DA-NC-2025-018"]')).toHaveCount(0);
  await page.locator('.vsel-panel [data-opt="DA-NC-2025-030"]').click();
  await expect(page.locator('[data-vsel="sxf-product"]')).toContainText('gNB-M3');
  await expect(page.locator('[data-sxf-cop1-sync]')).toHaveCount(0);
  // Chọn PASXKD sản phẩm WM-6 → tự đổi sang dự án COP1 của WM-6.
  await pick(page, 'sxf-pakd', 'PAKD-2026-415');
  await expect(page.locator('[data-vsel="sxf-cop1"]')).toContainText('DA-NC-2024-045');
  await expect(page.locator('[data-vsel="sxf-product"]')).toContainText('WM-6');
  await pick(page, 'sxf-trial', 'N');
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/#\/sx\/du-an\/DA-SX-2026-\d{3}$/);
  await page.locator('[data-ttab="cg"]').click();
  const cg = page.locator('[data-sx-cg]');
  await expect(cg).toContainText('DA-NC-2024-045');
  await expect(cg).toContainText('Hoàn thành');
  // hoaidt10 10/12: bỏ cột Trạng thái; thêm Lý do thay đổi phiên bản, Ngày thay đổi; tệp tải xuống được.
  await expect(cg.locator('thead')).not.toContainText('Trạng thái');
  await expect(cg.locator('thead')).toContainText('Lịch sử phiên bảnLý do thay đổi phiên bảnNgày thay đổiTệp');
  await cg.locator('.vtable tbody tr').first().locator('button[data-dl]').click();
  await expect(page.locator('.toast-wrap')).toContainText('Đã tải xuống');
  await expect(cg).toContainText(/Đã đồng bộ \d+ hồ sơ và 1 sản phẩm ở trạng thái Hoàn thành nghiệm thu từ công đoạn Nghiên cứu/);
  await page.locator('[data-cg-sub$="|sp"]').click();
  await expect(cg).toContainText('Bộ phát Wi-Fi Mesh WM-6');
  await expect(cg).toContainText('Sẵn sàng sản xuất');
  await expect(cg).toContainText('Sản phẩm của dự án');
  expect(page.errors).toEqual([]);
});

test('Dự án mẫu: tab Hồ sơ chuyển giao suy dự án COP1 theo sản phẩm, VT-25 có 2 phiên bản', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-001');
  await page.locator('[data-ttab="cg"]').click();
  const cg = page.locator('[data-sx-cg]');
  await expect(cg).toContainText('DA-NC-2024-031');
  await page.locator('[data-cg-sub$="|sp"]').click();
  await expect(cg.locator('.vtable tbody tr')).toHaveCount(2);
  // hoaidt10 10/12: lịch sử phiên bản, lý do và ngày thay đổi của phiên bản.
  await expect(cg.locator('thead')).toContainText('Lịch sử phiên bảnLý do thay đổi phiên bảnNgày thay đổi');
  const v21 = cg.locator('.vtable tbody tr', { hasText: 'v2.1_HW_Rev3' });
  await expect(v21).toContainText('v2.0_HW_Rev2 (12/05/2025) → v2.1_HW_Rev3 (28/01/2026)');
  await expect(v21).toContainText('Thay linh kiện khuếch đại công suất ngừng sản xuất (EOL)');
  await expect(v21).toContainText('28/01/2026');
  expect(page.errors).toEqual([]);
});

test('Bắt buộc chọn Chuyển giao từ nghiên cứu', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxpm', '#/sx/du-an/create');
  await page.locator('button[type="submit"]').click();
  await expect(page.locator('.vfield.invalid', { hasText: 'Chuyển giao từ nghiên cứu' })).toHaveCount(1);
  expect(page.errors).toEqual([]);
});

test('Thêm mới: bỏ Căn cứ hình thành, Phiên bản; PASXKD không bắt buộc; 3 ô / dòng', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxk2', '#/sx/du-an/create');
  const form = page.locator('[data-sx-form] .grid3');
  await expect(page.locator('[data-vsel="sxf-basis"]')).toHaveCount(0);
  await expect(form).not.toContainText('Căn cứ hình thành');
  await expect(form.locator('.vfield', { hasText: /^Phiên bản/ })).toHaveCount(0);
  await expect(form.locator('.span2, .span3')).toHaveCount(1); // chỉ Mục tiêu
  await page.locator('#sxf-name').fill('Sản xuất trạm 5G không theo PASXKD');
  await pick(page, 'sxf-cop1', 'DA-NC-2025-030');
  await pick(page, 'sxf-model', 'VMC_TONG_THAU');
  await pick(page, 'sxf-trial', 'N');
  await pick(page, 'sxf-pm', 'sxk2');
  await page.locator('#sxf-start').fill('01/01/2027');
  await page.locator('#sxf-end').fill('30/06/2027');
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/#\/sx\/du-an\/DA-SX-2026-\d{3}$/);
  expect(page.errors).toEqual([]);
});

test('Ảnh tab Hồ sơ chuyển giao (SXSHOT)', async ({ page }) => {
  test.skip(!process.env.SXSHOT);
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-001');
  await page.locator('[data-ttab="cg"]').click();
  await page.screenshot({ path: process.env.SXSHOT + '/cg-hs.png', fullPage: true });
  await page.locator('[data-cg-sub$="|sp"]').click();
  await page.screenshot({ path: process.env.SXSHOT + '/cg-sp.png', fullPage: true });
});

test('Tab con Danh mục BOM: BOM đồng bộ từ công đoạn Nghiên cứu, cây Sản phẩm → Module → Linh kiện, chỉ xem', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-001');
  await page.locator('[data-ttab="cg"]').click();
  await page.locator('[data-cg-sub$="|bom"]').click();
  const bom = page.locator('[data-cg-bom]');
  await expect(bom).toContainText('BOM-VT25-HW');
  await expect(bom).toContainText('Rev2 (12/05/2025) → Rev3 (28/01/2026)');
  await expect(bom.locator('tr.cgb-l1')).toHaveCount(3);
  await expect(bom.locator('tbody tr', { hasText: 'CGHV27015S' })).toContainText('Thay đổi');
  await expect(bom.locator('button')).toHaveCount(0); // chỉ xem
  if (process.env.SXSHOT) await page.screenshot({ path: process.env.SXSHOT + '/cg-bom.png', fullPage: true });
  expect(page.errors).toEqual([]);
});
