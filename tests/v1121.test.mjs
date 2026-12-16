import test from 'node:test';
import assert from 'node:assert/strict';
import { setupBrowser, fixture, savedState } from './harness.mjs';

const withBoard = setupBrowser();

const appsFixture = () => {
  const base = fixture({ nextNotify: true });
  base.apps = [
    { id: 'a1', co: '海星科技', position: '后端开发', stage: 'offer', salary: '48', base: '30k × 16', bonus: '6', stock: '10', city: '北京', intent: 5, channel: '内推', resume: 'A · 后端', appliedAt: '2026-04-01' },
    { id: 'a2', co: '珊瑚研究所', position: '平台研发', stage: 'offer', salary: '41', base: '26k × 15', bonus: '4', stock: '6', city: '上海', intent: 4, channel: '官网', resume: 'B · 平台', appliedAt: '2026-04-02' },
    { id: 'a3', co: '水母工作室', position: '全栈', stage: 'offer', salary: '36', base: '24k × 15', bonus: '3', stock: '3', city: '深圳', intent: 3, channel: '内推', resume: 'A · 后端', appliedAt: '2026-04-03' },
  ];
  base.rows.forEach((row, index) => { row.appId = index === 1 || index === 2 ? 'a1' : index === 3 ? 'a2' : ''; });
  return base;
};

test('动效设置：标准 / 轻柔 / 关闭可切换、持久化并作用于根节点', async () => {
  await withBoard({ viewport: { width: 1280, height: 860 }, touch: false, seed: fixture() }, async (page, activate) => {
    assert.equal(await page.evaluate(() => document.documentElement.dataset.motion), 'full');
    await activate(page.locator('#btnSettings'));
    await page.locator('#drawer.show').waitFor();
    await activate(page.locator('#segMotion button[data-v="off"]'));
    assert.equal(await page.evaluate(() => document.documentElement.dataset.motion), 'off');
    assert.equal((await savedState(page)).settings.motion, 'off');
    await activate(page.locator('#segMotion button[data-v="soft"]'));
    assert.equal(await page.evaluate(() => document.documentElement.dataset.motion), 'soft');
    await page.reload();
    await page.locator('#tMain tbody tr').first().waitFor({ state: 'attached' });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.motion), 'soft', '刷新后应保留动效设置');
    await activate(page.locator('#btnSettings'));
    await page.locator('#drawer.show').waitFor();
    assert.equal(await page.locator('#segMotion button[data-v="soft"]').getAttribute('aria-pressed'), 'true');
    await activate(page.locator('#segMotion button[data-v="full"]'));
    assert.equal(await page.evaluate(() => document.documentElement.dataset.motion), 'full');
  });
});

test('公司进度时间轴按时间正序排列并显示「第 N 轮」', async () => {
  await withBoard({ viewport: { width: 1280, height: 860 }, touch: false, seed: appsFixture() }, async (page, activate) => {
    await activate(page.locator('#stats [data-cat="kanban"]'));
    const card = page.locator('.kb-card', { hasText: '海星科技' }).first();
    await activate(card.locator('footer button', { hasText: '时间轴' }));
    await page.locator('#panelTimeline:not([hidden])').waitFor();
    const items = await page.locator('#timelineBody .tl-list li').allInnerTexts();
    const r1 = items.findIndex(text => /第 1 轮/.test(text));
    const r2 = items.findIndex(text => /第 2 轮/.test(text));
    assert.ok(r1 >= 0 && r2 > r1, `应先一面再二面：${JSON.stringify(items)}`);
  });
});

test('手机 Offer 对比：卡片布局不挤压、不溢出，转化条为叠加比例', async () => {
  await withBoard({ viewport: { width: 390, height: 844 }, touch: true, seed: appsFixture() }, async (page, activate) => {
    await activate(page.locator('#tabbar .stat[data-cat="kanban"]'));
    await activate(page.locator('.kb-bar .btn', { hasText: 'Offer 对比' }));
    await page.locator('#panelOffer:not([hidden])').waitFor();
    const layout = await page.evaluate(() => {
      const table = document.getElementById('offerTable');
      const row = table.querySelector('tbody tr');
      const co = row.querySelector('.offer-co').getBoundingClientRect();
      const total = row.querySelector('.offer-total').getBoundingClientRect();
      const cells = [...row.querySelectorAll('td')].map(td => ({ sw: td.scrollWidth, cw: td.clientWidth }));
      return { display: getComputedStyle(row).display, coRight: co.right, totalLeft: total.left, tableRight: table.getBoundingClientRect().right, cells, docW: document.documentElement.scrollWidth };
    });
    assert.equal(layout.display, 'grid');
    assert.ok(layout.coRight <= layout.totalLeft + 1, `公司名与总包重叠：${JSON.stringify(layout)}`);
    assert.ok(layout.tableRight <= 391 && layout.docW <= 391, `Offer 卡片溢出视口：${JSON.stringify(layout)}`);
    assert.ok(layout.cells.every(c => c.sw <= c.cw + 1), `单元格内容被截断：${JSON.stringify(layout.cells)}`);
    await activate(page.locator('#panelOffer [data-close-panel]'));
    await activate(page.locator('.kb-bar .btn', { hasText: '渠道' }));
    await page.locator('#panelFunnel:not([hidden])').waitFor();
    const position = await page.evaluate(() => getComputedStyle(document.querySelector('.funnel-row .fbar i + i')).position);
    assert.equal(position, 'absolute', 'Offer 占比应叠在面试进度上而不是相加');
  });
});
