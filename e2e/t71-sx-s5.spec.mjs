// @ts-check
// T71 S5 (D-121): Bán thành phẩm & tiến độ — tab của dự án, SX-11 Cập nhật sản lượng (nhập tay / trạm đo VMMS), cảnh báo chậm / nguy cơ chậm; bước 9 kế hoạch đọc nhật ký.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

test.describe.configure({ timeout: 120000 });
const BA = /SCR-|SX-\d\d\b|UC-|task 0|Prototype|minh hoạ|GIẢ LẬP/;
const as = async (page, pid, hash) => { await page.evaluate(([p, h]) => { Flow.setPersona(p); location.hash = h; App.render(); }, [pid, hash]); };
const row = (page, text) => page.locator('[data-btp-prog]').locator('tbody tr', { hasText: text });
const ok = (page) => page.locator('.vmodal #ok').click();
const tab = async (page) => { await page.locator('[data-ttab="btp"]').click(); await expect(page.locator('[data-sx-btp]')).toBeVisible(); };

test('Gia công theo lô (DA-003, vai Nhà máy): lấy số từ trạm đo, nhập tay vượt còn lại bị chặn, lô xong cập nhật tab Kế hoạch & mốc', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxnm', '#/sx/du-an/DA-SX-2026-003');
  await tab(page);
  await expect(page.locator('[data-btp-prog] tbody tr')).toHaveCount(6);
  await expect(row(page, 'Lô 5')).toContainText('12.000');
  await expect(row(page, 'Lô 5')).toContainText('Chậm tiến độ');
  await expect(row(page, 'Lô 1').locator('[data-btp-up]')).toHaveCount(0); // lô đã xong
  await expect(page.locator('[data-btp-vmms]')).toContainText('HP-FCT-02');
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  // Trạm đo: lũy kế 12.500 − đã nhập 12.000 = 500.
  await row(page, 'Lô 5').locator('[data-btp-up]').click();
  await page.locator('.vmodal [data-ef-radio="src"]').nth(1).click();
  await expect(page.locator('.vmodal [data-ef="qty"]')).toHaveCount(0);
  await ok(page);
  await expect(row(page, 'Lô 5')).toContainText('12.500');
  await expect(page.locator('.toast').last()).toContainText('vẫn chậm tiến độ');
  // Nhập tay: vượt số còn lại (7.500) bị chặn; đúng thì lô hoàn thành.
  await row(page, 'Lô 5').locator('[data-btp-up]').click();
  await page.locator('.vmodal [data-ef="qty"]').fill('8000');
  await ok(page);
  await expect(page.locator('.vmodal .vfield.invalid')).toHaveCount(1);
  await page.locator('.vmodal [data-ef="qty"]').fill('7500');
  await page.locator('.vmodal [data-ef="note"]').fill('Hoàn thành lô 5');
  await ok(page);
  await expect(row(page, 'Lô 5')).toContainText('Hoàn thành');
  await expect(page.locator('[data-sx-btp]')).toContainText('Hoàn thành lô 5');
  await page.locator('[data-ttab="plan"]').click();
  await expect(page.locator('[data-sx-plan] tbody tr', { hasText: 'Lô 5' })).toContainText('100%');
  await expect(page.locator('[data-sx-plan] tbody tr', { hasText: 'Lô 5' })).toContainText('16/11/2026');
  await page.locator('[data-ttab="hist"]').click();
  await expect(page.locator('main .vtable tbody tr').first()).toContainText('Cập nhật sản lượng');
  expect(page.errors).toEqual([]);
});

test('DA-001: 2 bảng theo ngày, hạng mục xếp dọc (Module khuếch đại RF 25W, Module VT-25), 7 ngày / trang; Chất lượng theo hạng mục (IPQC); không còn Tiến độ VTLK', async ({ page }) => {
  // hoaidt10 09/12 (thay ca VMC theo mốc — bảng chỉ xem từ 08/12, không còn nút Cập nhật).
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxpm', '#/sx/du-an/DA-SX-2026-001');
  await tab(page);
  for (const sec of ['[data-btp-prog]', '[data-btp-qual]']) {
    const s = page.locator(sec);
    await expect(s.locator('thead')).toContainText('Hạng mục');
    await expect(s.locator('td.btp-day')).toHaveCount(7); // 7 ngày / trang, mỗi ngày một nhóm dòng
    await expect(s.locator('tbody tr')).toHaveCount(14); // 2 hạng mục / ngày
    await expect(s.locator('td.btp-day').first()).toHaveText('16/11/2026'); // mới nhất trước
    await expect(s.locator('tbody tr').nth(0)).toContainText('Module khuếch đại công suất RF 25W');
    await expect(s.locator('tbody tr').nth(1)).toContainText('Module VT-25 — Đài thu phát vô tuyến chiến thuật VT-25');
  }
  await expect(page.locator('[data-btp-qual] h3')).toHaveText('Chất lượng theo hạng mục (IPQC)');
  await expect(page.locator('[data-btp-prog] tbody tr').nth(1)).toContainText('22 (55,0%)'); // khớp Kết quả sản xuất (22 / 40 bộ)
  await page.locator('[data-btp-prog] .pgn[data-pg="2"]').click();
  await expect(page.locator('[data-btp-prog] tbody tr').first()).toContainText('09/11/2026');
  await expect(page.locator('[data-kq-vtlk]')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('Tự sản xuất (DA-002): chưa sản xuất thì không cập nhật; đang sản xuất thì Sub PM cập nhật bán thành phẩm, hết nguy cơ chậm', async ({ page }) => {
  await fresh(page, '#/sx/du-an');
  await as(page, 'sxsub', '#/sx/du-an/DA-SX-2026-002');
  await tab(page);
  await expect(page.locator('[data-sx-btp]')).toContainText('Dự án chưa bắt đầu sản xuất');
  await expect(page.locator('[data-btp-up]')).toHaveCount(0);
  await expect(page.locator('[data-sx-btp] .hd-alert.warning')).toContainText('nguy cơ chậm');
  await page.evaluate(() => SxDuAn.patch('DA-SX-2026-002', { status: 'IN_PRODUCTION' }));
  await as(page, 'sxsub', '#/sx/du-an/DA-SX-2026-002');
  await tab(page);
  await expect(page.locator('[data-btp-up]')).toHaveCount(5);
  await row(page, 'Khối nguồn').locator('[data-btp-up]').click();
  await page.locator('.vmodal [data-ef="qty"]').fill('11');
  await ok(page);
  await expect(row(page, 'Khối nguồn')).toContainText('Đang thực hiện');
  expect(await page.evaluate(() => SxBtp.items(SxDuAn.byCode('DA-SX-2026-002')).find((x) => x.key === 'BTP3').r.pct)).toBe(92);
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});
