// @ts-check
// hoaidt10 09/12: bỏ menu Cung ứng vật tư; tab Đầu tư mua sắm của dự án theo Danh sách đề xuất mua sắm, [Lập đề xuất mua sắm] 2 lựa chọn
// (Vật tư / Linh kiện → Lập đề xuất mua sắm; Tài sản cố định → Thêm mới hồ sơ phê duyệt KĐT); tab Kế hoạch bước 4 theo trạng thái mua sắm, bỏ Tiến độ cung ứng.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

test.describe.configure({ timeout: 120000 });
const BA = /SCR-|UC-|task 0|Prototype|minh hoạ|GIẢ LẬP|giả lập|tượng trưng/;
const as = async (page, pid, hash) => { await page.evaluate(([p, h]) => { Flow.setPersona(p); location.hash = h; App.render(); }, [pid, hash]); };
const planRow = (page, name) => page.locator('[data-sx-plan] tbody tr').filter({ has: page.getByText(name, { exact: true }) });

test('Menu không còn Cung ứng vật tư; tab Đầu tư mua sắm có lọc Loại / Trạng thái và bảng đề xuất / hồ sơ', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-001');
  await expect(page.locator('.sb-nav')).not.toContainText('Cung ứng vật tư');
  await expect(page.locator('.sb-nav')).not.toContainText('Nhu cầu vật tư');
  await page.locator('[data-ttab="ms"]').click();
  await page.locator('[data-sxi-sub$="|dx"]').click();
  const ms = page.locator('[data-sxi-dx]');
  await expect(page.locator('[data-ttab="ms"]')).toHaveText('Đầu tư mua sắm');
  await expect(ms.locator('thead')).toContainText(['STT', 'Thao tác', 'Trạng thái', 'Loại', 'Mã đề xuất / hồ sơ', 'Tên đề xuất mua sắm', 'Đề tài / nhiệm vụ', 'Giá trị đề xuất (đồng)', 'Người tạo', 'Ngày tạo'].join(''));
  await expect(ms.locator('tbody tr')).toHaveCount(7);
  await ms.locator('[data-sxi-type="TS"]').click();
  await expect(ms.locator('tbody tr')).toHaveCount(3);
  await expect(ms.locator('[data-sxi-st="all"]')).toHaveCount(0); // góp ý 10/12: bỏ ô Tất cả của Trạng thái
  await ms.locator('[data-sxi-st="DONE"]').click();
  await expect(ms.locator('tbody tr')).toHaveCount(1);
  await ms.locator('[data-sxi-st="DONE"]').click(); // bấm lại để bỏ lọc
  await expect(ms.locator('tbody tr')).toHaveCount(3);
  await ms.locator('[data-sxi-st="DONE"]').click();
  await expect(ms.locator('tbody tr')).toContainText('HS-2026-0027-2');
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  // Bấm mã: Tài sản cố định → Chi tiết hồ sơ KĐT; Vật tư → Chi tiết đề xuất mua sắm (ĐTMS).
  await ms.locator('tbody a.link', { hasText: 'HS-2026-0027-2' }).click();
  await expect(page).toHaveURL(/#\/ho-so-kdt\/HS-2026-0027-2$/);
  await expect(page.locator('main')).toContainText('Chi tiết hồ sơ');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-002/ms');
  await page.locator('[data-sxi-sub$="|dx"]').click();
  await page.locator('[data-sxi-dx] tbody a.link', { hasText: 'ĐXMS-2026-0142' }).click();
  await expect(page).toHaveURL(/#\/luong\/(%C4%90|Đ)XMS-2026-0142$/);
  await expect(page.locator('main')).toContainText('Chi tiết đề xuất mua sắm');
  expect(page.errors).toEqual([]);
});

test('[Lập đề xuất mua sắm]: Vật tư / Linh kiện → Lập đề xuất mua sắm; Tài sản cố định → Thêm mới hồ sơ phê duyệt KĐT; Huỷ về tab', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-001');
  await page.locator('[data-ttab="ms"]').click();
  await page.locator('[data-sxi-sub$="|dx"]').click();
  await page.locator('[data-sxi-menu]').click();
  const pop = page.locator('[data-sxi-pop]');
  await expect(pop.locator('button')).toHaveText(['Vật tư / Linh kiện', 'Tài sản cố định']);
  await expect(pop).not.toContainText('Điều hướng');
  await pop.locator('[data-sxi-go$="/lap-dxms"]').click();
  await expect(page.locator('.pg-title')).toContainText('Lập đề xuất mua sắm');
  const f1 = page.locator('[data-sxi-form="dxms"]');
  await expect(f1).toContainText('Căn cứ và nội dung mua sắm — Bóc tách hạng mục');
  await expect(f1).toContainText('DA-SX-2026-001');
  await expect(f1).toContainText('Căn cứ pháp lý');
  await page.locator('main').getByRole('button', { name: 'Huỷ' }).click();
  await expect(page.locator('[data-ttab="ms"]')).toHaveClass(/on/);
  await page.locator('[data-sxi-menu]').click();
  await page.locator('[data-sxi-go$="/lap-kdt"]').click();
  await expect(page.locator('.pg-title')).toContainText('Thêm mới hồ sơ phê duyệt KĐT');
  const f2 = page.locator('[data-sxi-form="kdt"]');
  await expect(f2).toContainText('Căn cứ và nội dung KĐT — Bóc tách hạng mục');
  await expect(f2.locator('tbody tr')).toHaveCount(4); // 4 hạng mục tài sản cố định của dự án
  await expect(page.locator('.sb-nav .nav.active')).toContainText('Dự án sản xuất');
  expect(page.errors).toEqual([]);
});

test('Tab Kế hoạch: bước 4 có Đề xuất mua sắm vật tư và mục con tài sản cố định theo trạng thái mua sắm; Xem chi tiết mở tab Đầu tư mua sắm', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-001');
  await page.locator('[data-ttab="plan"]').click();
  const plan = page.locator('[data-sx-plan] tbody');
  await expect(plan).not.toContainText('Tiến độ cung ứng');
  await expect(planRow(page, 'Đề xuất mua sắm vật tư')).toContainText('Đã đề xuất');
  await expect(planRow(page, 'Đầu tư hệ thống đo kiểm RF tự động cho đài VT-25')).toContainText('Chưa bắt đầu'); // hồ sơ Dự thảo
  await expect(planRow(page, 'Đầu tư buồng thử môi trường nhiệt độ – độ ẩm')).toContainText('Chờ mua sắm');
  await expect(planRow(page, 'Đầu tư phòng đo kiểm tương thích điện từ (EMC)')).toContainText('Hoàn thành');
  await expect(planRow(page, 'Đầu tư bàn rung kiểm tra độ bền cơ học')).toContainText('Chưa bắt đầu');
  await planRow(page, 'Đầu tư buồng thử môi trường nhiệt độ – độ ẩm').locator('[data-sxda-tab="ms"]').click();
  await expect(page.locator('[data-sx-ms]')).toBeVisible();
  await page.locator('[data-ttab="plan"]').click();
  await planRow(page, 'Đề xuất mua sắm vật tư').locator('[data-sxda-tab="ms"]').click();
  await expect(page.locator('[data-sx-ms]')).toBeVisible();
  expect(page.errors).toEqual([]);
});

test('Mở Chi tiết đề xuất mua sắm / Chi tiết hồ sơ KĐT từ tab Đầu tư mua sắm: nút ← về lại tab Đầu tư mua sắm của dự án', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-001/ms');
  await page.locator('[data-sxi-sub$="|dx"]').click();
  const back = page.locator('main .pg-head .vbtn.back');
  // Vật tư → Chi tiết đề xuất mua sắm → ←
  await page.locator('[data-sxi-dx] tbody a.link', { hasText: 'ĐXMS-2026-0129' }).click();
  await expect(page.locator('main')).toContainText('Chi tiết đề xuất mua sắm');
  await back.click();
  await expect(page).toHaveURL(/#\/sx\/du-an\/DA-SX-2026-001\/ms$/);
  await expect(page.locator('[data-ttab="ms"]')).toHaveClass(/on/);
  // Tài sản cố định (icon Xem chi tiết) → Chi tiết hồ sơ KĐT → Xem BPMN → ← (về chi tiết hồ sơ) → ← (về tab dự án)
  await page.locator('[data-sxi-dx] tbody tr', { hasText: 'HS-2026-0039-2' }).locator('[data-sxi-open]').first().click();
  await expect(page.locator('main')).toContainText('Chi tiết hồ sơ');
  await page.locator('main').getByRole('button', { name: 'Xem BPMN' }).first().click();
  await expect(page).toHaveURL(/bpmn/);
  await back.click();
  await expect(page).toHaveURL(/#\/ho-so-kdt\/HS-2026-0039-2$/);
  await back.click();
  await expect(page).toHaveURL(/#\/sx\/du-an\/DA-SX-2026-001\/ms$/);
  await expect(page.locator('[data-sx-ms]')).toBeVisible();
  // Mở thẳng màn ĐTMS (không qua tab) thì ← giữ hành vi cũ của ĐTMS.
  await page.evaluate(() => { location.hash = '#/luong/ĐXMS-2026-0142'; });
  await expect(page.locator('main')).toContainText('Chi tiết đề xuất mua sắm');
  await back.click();
  await expect(page).not.toHaveURL(/#\/sx\//);
  expect(page.errors).toEqual([]);
});

test('Block Danh mục vật tư (eBOM): Sản phẩm → Module → Vật tư; chưa phê duyệt thì không lập được đề xuất mua sắm vật tư', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-001');
  await page.locator('[data-ttab="ms"]').click();
  const bom = page.locator('[data-sxi-bom]');
  await expect(bom.locator('h3')).toHaveText('Danh mục vật tư');
  await expect(bom).toContainText('Đã phê duyệt');
  await expect(bom.locator('tr.sxb-mod')).toHaveCount(3);
  await expect(bom.locator('thead')).toContainText(['Nguồn vốn', 'Loại chi phí', 'Khoản mục chi phí', 'ĐVT', 'Còn lại khả dụng', 'Số lượng đề xuất', 'Giá trị dự tính (đồng)', 'Đề xuất mua sắm'].join(''));
  await expect(bom.locator('tbody tr', { hasText: 'MMIC GaN 10 W' })).toContainText('ĐXMS-2026-0135');
  await expect(bom).toContainText('Tổng giá trị dự tính');
  if (process.env.SXSHOT) await page.screenshot({ path: process.env.SXSHOT + '/bom.png', fullPage: true });
  await page.locator('[data-sxi-sub$="|dx"]').click();
  await page.locator('[data-sxi-menu]').click();
  await expect(page.locator('[data-sxi-go$="/lap-dxms"]')).toHaveCount(1);
  // DA-002: danh mục chờ phê duyệt → Vật tư / Linh kiện bị khoá.
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-002');
  await page.locator('[data-ttab="ms"]').click();
  await page.locator('[data-sxi-sub$="|bom"]').click();
  await expect(bom).toContainText('Chờ phê duyệt');
  await page.locator('[data-sxi-sub$="|dx"]').click();
  await page.locator('[data-sxi-menu]').click();
  await expect(page.locator('[data-sxi-go$="/lap-dxms"]')).toHaveCount(0);
  await expect(page.locator('[data-sxi-pop] button[disabled]')).toContainText('Vật tư / Linh kiện');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-002/lap-dxms');
  await expect(page.locator('main')).toContainText('Danh mục vật tư chưa được phê duyệt');
  expect(page.errors).toEqual([]);
});

test('Tab Đầu tư mua sắm có tab con Tiến độ VTLK: đã giao / dự kiến giao / bị chậm theo từng hợp đồng mua sắm', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-001');
  await page.locator('[data-ttab="ms"]').click();
  await expect(page.locator('[data-sxi-sub$="|dx"]')).toHaveText('Danh sách đề xuất mua sắm');
  await page.locator('[data-sxi-sub$="|vtlk"]').click();
  const v = page.locator('[data-sxi-vtlk]');
  await expect(v.locator('[data-kq-vtlk]')).toBeVisible();
  await expect(v).toContainText('HĐ-2026-0019');
  await expect(page.locator('[data-sxi-bom]')).toHaveCount(0);
  if (process.env.SXSHOT) await page.screenshot({ path: process.env.SXSHOT + '/vtlk.png', fullPage: true });
  await page.locator('[data-sxi-sub$="|bom"]').click();
  await expect(page.locator('[data-sxi-bom]')).toBeVisible();
  expect(page.errors).toEqual([]);
});

test('Tab con Danh mục vật tư: Thêm mới, Phê duyệt (Giám đốc dự án); đã duyệt thì khoá nút và mở Lập đề xuất vật tư', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-002');
  await page.locator('[data-ttab="ms"]').click();
  await expect(page.locator('[data-sxi-sub]')).toHaveText(['Danh mục vật tư', 'Danh sách đề xuất mua sắm', 'Tiến độ VTLK']);
  const bom = page.locator('[data-sxi-bom]');
  await expect(bom).toContainText('Giám đốc dự án phê duyệt');
  await expect(bom).not.toContainText('VOffice');
  await bom.locator('[data-sxb-add]').click();
  await page.locator('#sxb-save').click();
  await expect(page.locator('.vmodal')).toContainText('Bạn cần nhập Module.');
  await page.locator('#sxb-mod').fill('Khối quang học');
  await page.locator('#sxb-code').fill('VT-199');
  await page.locator('#sxb-name').fill('Kính bảo vệ cửa sổ quang');
  await page.locator('#sxb-dvt').fill('cái');
  await page.locator('#sxb-qty').fill('3');
  await page.locator('#sxb-price').fill('1500000');
  await page.locator('#sxb-save').click();
  await expect(bom.locator('tbody tr', { hasText: 'Kính bảo vệ cửa sổ quang' })).toContainText('4.500.000');
  await bom.locator('[data-sxb-ok]').click();
  await page.locator('#cf-ok').click();
  await expect(bom).toContainText('Đã phê duyệt');
  await expect(bom.locator('[data-sxb-add]')).toBeDisabled();
  await expect(bom.locator('[data-sxb-ok]')).toBeDisabled();
  await page.locator('[data-sxi-sub$="|dx"]').click();
  await page.locator('[data-sxi-menu]').click();
  await expect(page.locator('[data-sxi-go$="/lap-dxms"]')).toHaveCount(1);
  expect(page.errors).toEqual([]);
});
