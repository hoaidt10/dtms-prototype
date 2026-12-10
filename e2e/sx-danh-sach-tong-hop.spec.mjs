// @ts-check
// hoaidt10 10/12: menu Đầu tư mua sắm (tổng hợp các dự án); Bất thường sản xuất bỏ Thao tác / Thêm mới; tìm kiếm nâng cao gọn ở
// Nhiệm vụ đơn vị, Việc của tôi, Phương án SXKD (thêm tìm kiếm, Xuất Excel), Dự án sản xuất.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

test.describe.configure({ timeout: 120000 });
const as = async (page, pid, hash) => { await page.evaluate(([p, h]) => { Flow.setPersona(p); location.hash = h; App.render(); }, [pid, hash]); };
const SHOT = process.env.SXSHOT;
const advLabels = (page) => page.locator('form.adv .vfield label');

test('Menu Đầu tư mua sắm: tổng hợp các dự án, cột Dự án, không thêm / sửa / xoá, tìm kiếm nâng cao, mã mở màn ĐTMS và quay lại', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'qt', '#/sx/dau-tu-mua-sam');
  await expect(page.locator('.sb-nav .nav.active')).toContainText('Đầu tư mua sắm');
  const pg = page.locator('[data-sxi-list]');
  await expect(pg.locator('thead')).toContainText(['STT', 'Thao tác', 'Trạng thái', 'Loại', 'Đề xuất mua sắm', 'Dự án', 'Đề tài / nhiệm vụ', 'Giá trị đề xuất (đồng)', 'Người tạo', 'Ngày tạo'].join(''));
  await expect(pg).not.toContainText('Thêm mới');
  await expect(pg).not.toContainText('Lập đề xuất mua sắm');
  await expect(pg.locator('[aria-label="Sửa"], [aria-label="Xoá"]')).toHaveCount(0);
  const n = await pg.locator('tbody tr').count();
  expect(n).toBeGreaterThan(7);
  await expect(pg.locator('tbody')).toContainText('DA-SX-2026-002');
  if (SHOT) await page.screenshot({ path: SHOT + '/inv.png', fullPage: true });
  await expect(pg.locator('.sxi-pill')).toHaveCount(0); // không có ô thống kê Loại / Trạng thái (góp ý 10/12)
  await page.getByRole('button', { name: 'Tìm kiếm nâng cao' }).click();
  await expect(advLabels(page)).toContainText(['Đề xuất mua sắm', 'Dự án', 'Loại', 'Trạng thái', 'Đề tài / nhiệm vụ', 'Giá trị đề xuất (đồng)', 'Người tạo']);
  await page.locator('[data-tf="sxinv:vmin"]').fill('10000000000');
  await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
  await expect(pg.locator("tbody tr")).toHaveCount(3);
  if (SHOT) await page.screenshot({ path: SHOT + '/inv-adv.png', fullPage: true });
  await page.locator('[data-tf="sxinv:vmin"]').fill('');
  await page.locator('[data-tf="sxinv:q"]').fill('ĐXMS-2026-0142');
  await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
  await expect(pg.locator('tbody tr')).toHaveCount(1);
  await pg.locator('a.sxi-code', { hasText: 'ĐXMS-2026-0142' }).click();
  await expect(page).toHaveURL(/#\/luong\//);
  await page.locator('.pg-head .vbtn.back').first().click();
  await expect(page).toHaveURL(/#\/sx\/dau-tu-mua-sam$/);
});

test('Bất thường sản xuất: không cột Thao tác, không Thêm mới; tìm kiếm nâng cao Phiếu bất thường, Sản phẩm, Đơn vị xử lý', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'qt', '#/sx/bat-thuong');
  const pg = page.locator('.pg').first();
  await expect(pg.locator('thead th').nth(1)).toHaveText('Trạng thái');
  await expect(pg.locator('thead')).not.toContainText('Thao tác');
  await expect(pg.locator('thead')).toContainText('Dự án');
  await expect(pg.locator('[data-sxbt-new]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Tìm kiếm nâng cao' }).click();
  const labs = await advLabels(page).allTextContents();
  expect(labs.slice(0, 3)).toEqual(['Phiếu bất thường', 'Dự án', 'Sản phẩm']);
  expect(labs).toContain('Đơn vị xử lý');
  expect(labs).not.toContain('Mã SP');
  expect(labs).not.toContain('Mã phiếu');
  if (SHOT) await page.screenshot({ path: SHOT + '/bt.png', fullPage: true });
});

test('Nhiệm vụ đơn vị: ô Nhiệm vụ, Chủ nhiệm, bỏ Nguồn; cột Dự án, Mức ưu tiên. Việc của tôi: ô Công việc, Phân loại, bỏ Người thực hiện', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'qt', '#/sx/cong-viec/don-vi');
  const pg = page.locator('.pg').first();
  await expect(pg.locator('thead')).toContainText('Nhiệm vụDự án');
  await expect(pg.locator('thead th').last()).toHaveText('Mức ưu tiên');
  await page.getByRole('button', { name: 'Tìm kiếm nâng cao' }).click();
  let labs = await advLabels(page).allTextContents();
  expect(labs[0]).toBe('Nhiệm vụ');
  expect(labs).toContain('Chủ nhiệm');
  expect(labs).not.toContain('Nguồn');
  expect(labs).not.toContain('Người đầu mối');
  await expect(page.locator('[data-tf="sxcv-DV:q"]')).toHaveAttribute('placeholder', 'Nhập tên hoặc mã nhiệm vụ');
  if (SHOT) await page.screenshot({ path: SHOT + '/nv.png', fullPage: true });
  await as(page, 'qt', '#/sx/viec-cua-toi');
  await page.getByRole('button', { name: 'Tìm kiếm nâng cao' }).click();
  labs = await advLabels(page).allTextContents();
  expect(labs[0]).toBe('Công việc');
  expect(labs).toContain('Phân loại');
  expect(labs).not.toContain('Người thực hiện');
});

test('Phương án SXKD: ô tìm kiếm, tìm kiếm nâng cao, Xuất Excel; Dự án sản xuất: tìm theo Dự án, Sản phẩm', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'qt', '#/sx/pasxkd');
  const pg = page.locator('[data-sx-pa-list]');
  await expect(pg.getByRole('button', { name: 'Xuất Excel' })).toBeVisible();
  await expect(pg.locator('.sxpa-kpis')).toBeVisible();
  const all = await pg.locator('tbody tr').count();
  await page.locator('[data-tkw="sxpa"]').fill('zzzz-khong-co');
  await page.locator('[data-tkw="sxpa"]').press('Enter');
  await expect(pg.locator('.vtable-empty')).toBeVisible();
  await page.locator('[data-tkw="sxpa"]').fill('');
  await page.locator('[data-tkw="sxpa"]').press('Enter');
  await expect(pg.locator('tbody tr')).toHaveCount(all);
  await page.getByRole('button', { name: 'Tìm kiếm nâng cao' }).click();
  await expect(advLabels(page)).toHaveText(['Phương án sản xuất kinh doanh', 'Sản phẩm', 'Điều kiện đầu vào', 'Trạng thái', 'Dự án sản xuất']);
  if (SHOT) await page.screenshot({ path: SHOT + '/pa.png', fullPage: true });
  const dl = page.waitForEvent('download');
  await pg.getByRole('button', { name: 'Xuất Excel' }).click();
  expect((await dl).suggestedFilename()).toContain('phuong an');
  await as(page, 'qt', '#/sx/du-an');
  await page.getByRole('button', { name: 'Tìm kiếm nâng cao' }).click();
  const labs = await advLabels(page).allTextContents();
  expect(labs.slice(0, 2)).toEqual(['Dự án', 'Sản phẩm']);
  await page.locator('[data-tf="sxda:q"]').fill('DA-SX-2026-001');
  await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
  await expect(page.locator('.pg tbody tr')).toHaveCount(1);
});

test('Thêm kế hoạch: Thuộc hạng mục chọn được mọi hạng mục của kế hoạch (bước lá, mục con, hạng mục đã thêm); hạng mục mới nằm dưới hạng mục đã chọn', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-002/ke-hoach');
  const plan = page.locator('[data-sx-plan]');
  const add = async (name, opt) => {
    await page.locator('[data-sxkh-add]').click();
    await expect(page.locator('.vmodal')).toContainText('Thuộc hạng mục');
    await page.locator('.vmodal [data-ef="khTen"]').fill(name);
    await page.locator('.vmodal [data-vsel="ef-khCha"]').click();
    const o = typeof opt === 'string' ? page.locator(`.vsel-panel [data-opt="${opt}"]`) : page.locator('.vsel-panel [data-opt]', { hasText: opt });
    await o.first().click();
    await page.locator('.vmodal [data-vsel="ef-khNguoi"]').click(); await page.locator('.vsel-panel [data-opt]').first().click();
    await page.locator('.vmodal [data-ef="khKt"]').fill('31/12/2026');
    await page.locator('.vmodal #ok').click();
  };
  // Danh sách Thuộc hạng mục có cả bước lá (bước 1) và mục con của bước 4.
  await page.locator('[data-sxkh-add]').click();
  await page.locator('.vmodal [data-vsel="ef-khCha"]').click();
  await expect(page.locator('.vsel-panel [data-opt="B1"]')).toHaveCount(1);
  await expect(page.locator('.vsel-panel [data-opt="B4.VT"]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  if (await page.locator('.vmodal').count()) await page.locator('.vmodal [data-close]').first().click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await add('Hạng mục con của bước 1', 'B1');
  const row = plan.locator('tr', { hasText: 'Hạng mục con của bước 1' });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Chưa phê duyệt');
  // Hạng mục vừa thêm cũng chọn được làm hạng mục cha.
  await add('Hạng mục cấp dưới nữa', /Hạng mục con của bước 1/);
  await expect(plan.locator('tr', { hasText: 'Hạng mục cấp dưới nữa' })).toHaveCount(1);
  if (SHOT) await page.screenshot({ path: SHOT + '/kh.png', fullPage: true });
  expect(page.errors).toEqual([]);
});

test('Tab Nghiệm thu sản phẩm (OQC): bảng 1 Nghiệm thu sản phẩm, bảng 2 Kết quả nhập kho về VHT theo lô giao hàng gộp xuất hàng', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'qt', '#/sx/du-an/DA-SX-2026-003');
  await page.locator('[data-ttab="nt"]').click();
  const nt = page.locator('[data-sx-nt]');
  await expect(nt.locator(':scope > section h3')).toHaveText(['Nghiệm thu sản phẩm', 'Kết quả nhập kho về VHT theo lô giao hàng']);
  await expect(nt).not.toContainText('Tổng hợp nhập kho, xuất hàng');
  await expect(nt).not.toContainText('Xuất hàng / kế hoạch giao hàng thành phẩm');
  const lot = nt.locator('[data-kq-lot]');
  await expect(lot.locator('thead')).toContainText('Đợt xuất hàng / đơn vị nhận');
  await expect(lot.locator('thead')).toContainText('Tồn kho VHT');
  await expect(lot.locator('tbody tr', { hasText: 'Lô 3' })).toContainText('PXK-2026-0874');
  await expect(lot).toContainText('Tổng: theo hợp đồng');
  expect(page.errors).toEqual([]);
});
