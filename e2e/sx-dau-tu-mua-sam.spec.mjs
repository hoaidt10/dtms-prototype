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
  const ms = page.locator('[data-sx-ms]');
  await expect(page.locator('[data-ttab="ms"]')).toHaveText('Đầu tư mua sắm');
  await expect(ms.locator('thead')).toContainText(['STT', 'Thao tác', 'Trạng thái', 'Loại', 'Mã đề xuất / hồ sơ', 'Tên đề xuất mua sắm', 'Đề tài / nhiệm vụ', 'Giá trị đề xuất (đồng)', 'Người tạo', 'Ngày tạo'].join(''));
  await expect(ms.locator('tbody tr')).toHaveCount(7);
  await ms.locator('[data-sxi-type="TS"]').click();
  await expect(ms.locator('tbody tr')).toHaveCount(3);
  await ms.locator('[data-sxi-st="DONE"]').click();
  await expect(ms.locator('tbody tr')).toHaveCount(1);
  await expect(ms.locator('tbody tr')).toContainText('HS-KĐT-2026-0031');
  await ms.locator('tbody tr [data-sxi-view]').click();
  await expect(page.locator('.vmodal [data-sxi-view-form]')).toContainText('Đầu tư phòng đo kiểm tương thích điện từ (EMC)');
  await page.locator('.vmodal [data-close]').first().click();
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('[Lập đề xuất mua sắm]: Vật tư / Linh kiện → Lập đề xuất mua sắm; Tài sản cố định → Thêm mới hồ sơ phê duyệt KĐT; Huỷ về tab', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-001');
  await page.locator('[data-ttab="ms"]').click();
  await page.locator('[data-sxi-menu]').click();
  const pop = page.locator('[data-sxi-pop]');
  await expect(pop).toContainText('Vật tư / Linh kiện');
  await expect(pop).toContainText('Điều hướng sang màn "Lập đề xuất mua sắm"');
  await expect(pop).toContainText('Điều hướng sang màn "Thêm mới hồ sơ phê duyệt KĐT"');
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
