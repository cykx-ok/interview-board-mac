import test from 'node:test';
import assert from 'node:assert/strict';
import { setupBrowser, fixture } from './harness.mjs';

const withBoard = setupBrowser();

const appsFixture = (settings = {}) => {
  const base = fixture({ motion: 'full', ...settings });
  base.apps = [
    { id: 'a1', co: '海星科技', position: '后端开发', stage: 'offer', salary: '48', base: '30k × 16', bonus: '6', stock: '10', city: '北京', intent: 5, channel: '内推', resume: 'A · 后端', appliedAt: '2026-04-01' },
    { id: 'a2', co: '珊瑚研究所', position: '平台研发', stage: 'offer', salary: '41', base: '26k × 15', bonus: '4', stock: '6', city: '上海', intent: 4, channel: '官网', resume: 'B · 平台', appliedAt: '2026-04-02' },
    { id: 'a3', co: '水母工作室', position: '全栈', stage: 'offer', salary: '36', base: '24k × 15', bonus: '3', stock: '3', city: '深圳', intent: 3, channel: '内推', resume: 'A · 后端', appliedAt: '2026-04-03' },
  ];
  base.rows.forEach((row, index) => { row.appId = index === 1 || index === 2 ? 'a1' : index === 3 ? 'a2' : ''; });
  return base;
};

test('弹层关闭：先播退场动画再隐藏，动画结束清理 closing 类', async () => {
  await withBoard({ viewport: { width: 1280, height: 860 }, touch: false, reducedMotion: 'no-preference', seed: appsFixture() }, async (page, activate) => {
    await activate(page.locator('#stats [data-cat="kanban"]'));
    await activate(page.locator('.kb-bar .btn', { hasText: '导出分享卡片' }));
    await page.locator('#panelShare:not([hidden])').waitFor();
    await activate(page.locator('#panelShare [data-close-panel]'));
    const during = await page.evaluate(() => {
      const panel = document.getElementById('panelShare');
      const card = panel.querySelector('.panel-card');
      return { hidden: panel.hidden, closing: panel.classList.contains('closing'), anim: getComputedStyle(card).animationName };
    });
    assert.equal(during.hidden, false, '关闭瞬间不应立刻消失');
    assert.equal(during.closing, true, '关闭时应带 closing 退场类');
    assert.notEqual(during.anim, 'none', '关闭时应播放退场动画');
    await page.locator('#panelShare').waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => document.getElementById('panelShare').classList.contains('closing')), false, '隐藏后应清理 closing');
  });
});

test('动效关闭时：弹层立即隐藏，看板移动不产生 JS 动画', async () => {
  await withBoard({ viewport: { width: 1280, height: 860 }, touch: false, reducedMotion: 'no-preference', seed: appsFixture({ motion: 'off' }) }, async (page, activate) => {
    await activate(page.locator('#stats [data-cat="kanban"]'));
    await activate(page.locator('.kb-bar .btn', { hasText: '导出分享卡片' }));
    await page.locator('#panelShare:not([hidden])').waitFor();
    await activate(page.locator('#panelShare [data-close-panel]'));
    const state = await page.evaluate(() => { const panel = document.getElementById('panelShare'); return { hidden: panel.hidden, closing: panel.classList.contains('closing') }; });
    assert.equal(state.hidden, true, '动效关闭时应立即隐藏');
    assert.equal(state.closing, false);
    const card = page.locator('.kb-card[data-id="a1"]').first();
    await activate(card.locator('footer button', { hasText: '移动' }));
    await activate(page.locator('.popover .item[data-app-stage="interview"]'));
    const anim = await page.evaluate(() => document.querySelector('.kb-card[data-id="a1"]').getAnimations().length);
    assert.equal(anim, 0, '动效关闭时看板卡片不应有 FLIP 动画');
  });
});

test('看板跨列移动：卡片 FLIP 动画 + 目标列计数弹跳', async () => {
  await withBoard({ viewport: { width: 1280, height: 860 }, touch: false, reducedMotion: 'no-preference', seed: appsFixture() }, async (page, activate) => {
    await activate(page.locator('#stats [data-cat="kanban"]'));
    const card = page.locator('.kb-card[data-id="a1"]').first();
    await activate(card.locator('footer button', { hasText: '移动' }));
    await activate(page.locator('.popover .item[data-app-stage="interview"]'));
    const moved = await page.evaluate(() => {
      const el = document.querySelector('.kb-card[data-id="a1"]');
      const count = document.querySelector('.kb-col[data-stage="interview"] .kb-col-hd b');
      return {
        inInterview: !!(el && el.closest('.kb-col[data-stage="interview"]')),
        anims: el ? el.getAnimations().length : 0,
        count: count ? count.textContent.trim() : '',
        countAnims: count ? count.getAnimations().length : 0,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    assert.equal(moved.inInterview, true, '卡片应移动到面试中列');
    assert.ok(moved.anims >= 1, '卡片应播放 FLIP 位移动画');
    assert.equal(moved.count, '1');
    assert.ok(moved.countAnims >= 1, '目标列计数应弹跳');
    assert.ok(moved.overflow <= 1, '移动后不应横向溢出');
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => document.querySelector('.kb-card[data-id="a1"]').getAnimations().length), 0, 'FLIP 动画结束后不应残留');
  });
});

test('分段控件回弹与手机表单关闭动画', async () => {
  await withBoard({ viewport: { width: 1280, height: 860 }, touch: false, reducedMotion: 'no-preference', seed: fixture({ layout: 'minimal', motion: 'full' }) }, async (page, activate) => {
    await activate(page.locator('#segLayout button[data-v="overview"]'));
    const pop = await page.evaluate(() => {
      const btn = document.querySelector('#segLayout button[data-v="overview"]');
      return { on: btn.classList.contains('on'), pop: btn.classList.contains('seg-pop'), anim: getComputedStyle(btn).animationName };
    });
    assert.equal(pop.on, true);
    assert.equal(pop.pop, true, '点击后应加 seg-pop 回弹');
    assert.notEqual(pop.anim, 'none');
    await page.waitForTimeout(320);
    assert.equal(await page.evaluate(() => document.querySelector('#segLayout button[data-v="overview"]').classList.contains('seg-pop')), false, '回弹结束应移除类');
  });
  await withBoard({ viewport: { width: 390, height: 844 }, touch: true, reducedMotion: 'no-preference', seed: fixture() }, async (page, activate) => {
    await activate(page.locator('#btnAdd'));
    await page.locator('#composer:not([hidden])').waitFor();
    await activate(page.locator('#cancelEntry'));
    const during = await page.evaluate(() => { const c = document.getElementById('composer'); return { hidden: c.hidden, closing: c.classList.contains('closing'), anim: getComputedStyle(document.getElementById('entryForm')).animationName }; });
    assert.equal(during.hidden, false, '手机表单关闭时应先播退场动画');
    assert.equal(during.closing, true);
    assert.notEqual(during.anim, 'none');
    await page.locator('#composer').waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => document.getElementById('composer').classList.contains('closing')), false);
  });
});
