import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixture, formField, noHorizontalOverflow, row, rowIds, saveEntry, savedState, setupBrowser } from './harness.mjs';

const withBoard = setupBrowser();
const chronological = ['old', 'morning', 'afternoon', 'late'];

async function shown(page, selector) {
  await page.locator(selector).waitFor({ state: 'visible' });
}

async function hidden(page, selector) {
  await page.locator(selector).waitFor({ state: 'hidden' });
}

async function useFilters(page, tap, run) {
  await tap(page.locator('#filterToggle'));
  await shown(page, '#filters');
  await run(page.locator('#filters'));
  await tap(page.locator('#applyFilters'));
  await hidden(page, '#filters');
}

test('首次离线启动：深海主题、可操作的手机导航、无需联网', async () => {
  await withBoard({}, async (page, tap) => {
    assert.equal(await savedState(page), null, '首次启动不应把示例写成用户数据');
    assert.ok((await rowIds(page)).length > 0, '非 Android 首启仍展示示例');
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    await hidden(page, '.rail');
    await shown(page, '#tabbar');
    await tap(page.locator('#btnAdd'));
    await shown(page, '#composer');
    assert.equal(await formField(page, 'date').inputValue(), '2026-04-15');
    assert.equal(await formField(page, 'company').inputValue(), '');
    await tap(page.locator('#cancelEntry'));
    await hidden(page, '#composer');
    assert.equal(await savedState(page), null, '取消不得写数据');
  });
});

test('手机新增、修改状态、撤销新增、刷新仍保留原 ID 和编辑结果', async () => {
  await withBoard({ seed: fixture() }, async (page, tap) => {
    await tap(page.locator('#btnAdd'));
    await saveEntry(page, tap);
    await shown(page, '#composer');
    assert.deepEqual(await rowIds(page), chronological, '缺少公司时不得新增');
    await formField(page, 'company').fill('海豚测试 & <研发>');
    await formField(page, 'date').fill('2026-04-15');
    await formField(page, 'time').fill('09:10');
    await formField(page, 'department').fill('基础架构');
    await saveEntry(page, tap);
    await hidden(page, '#composer');
    const created = (await savedState(page)).rows.find(record => record.co === '海豚测试 & <研发>');
    assert.ok(created?.id);
    assert.equal(created.dept, '基础架构');
    assert.deepEqual(await rowIds(page), ['old', 'morning', created.id, 'afternoon', 'late']);
    assert.equal(await row(page, created.id).locator('strong').textContent(), created.co);

    await tap(row(page, created.id).locator('.st'));
    await tap(page.locator('#pop.show [data-status="通过"]'));
    assert.match(await row(page, created.id).locator('.st').innerText(), /通过/);

    await tap(page.locator('#btnAdd'));
    await formField(page, 'company').fill('将撤销的新增');
    await saveEntry(page, tap);
    assert.equal((await savedState(page)).rows.length, 6);
    await tap(page.locator('#toast button'));
    assert.equal((await savedState(page)).rows.length, 5);
    await page.reload();
    assert.deepEqual(await rowIds(page), ['old', 'morning', created.id, 'afternoon', 'late']);
    assert.equal((await savedState(page)).rows.find(record => record.id === created.id).status, '通过');
    assert.match(await row(page, created.id).locator('.st').innerText(), /通过/);
  });
});

test('手机按日期与时间排序；日期含首尾；同组多选 OR、跨组 AND；搜索叠加', async () => {
  await withBoard({ seed: fixture() }, async (page, tap) => {
    assert.deepEqual(await rowIds(page), chronological);
    await tap(page.locator('#sortDate'));
    assert.deepEqual(await rowIds(page), [...chronological].reverse());
    await tap(page.locator('#sortDate'));
    assert.deepEqual(await rowIds(page), chronological);

    await useFilters(page, tap, async filters => {
      await filters.locator('#fromFilter').fill('2026-04-14');
      await filters.locator('#toFilter').fill('2026-04-15');
      assert.deepEqual(await rowIds(page), ['old', 'morning', 'afternoon']);
      await filters.locator('#fromFilter').fill('2026-04-15');
      assert.deepEqual(await rowIds(page), ['morning', 'afternoon']);
      await filters.locator('#toFilter').fill('2026-04-14');
      assert.equal(await filters.locator('#toFilter').inputValue(), '');
      assert.match(await page.locator('#toast').textContent(), /日期/);
      await filters.locator('#toFilter').fill('2026-04-15');
    });
    await tap(page.locator('#clearConditions'));
    assert.deepEqual(await rowIds(page), chronological);

    await useFilters(page, tap, async filters => {
      const star = filters.locator('#companyFilter [data-value="海星科技"]');
      const coral = filters.locator('#companyFilter [data-value="珊瑚研究所"]');
      await tap(star);
      assert.deepEqual(await rowIds(page), ['old', 'afternoon']);
      await tap(coral);
      assert.equal(await star.getAttribute('aria-pressed'), 'true');
      assert.equal(await coral.getAttribute('aria-pressed'), 'true');
      assert.deepEqual(await rowIds(page), ['old', 'morning', 'afternoon']);
      await tap(filters.locator('#roundFilter [data-value="1"]'));
      assert.deepEqual(await rowIds(page), ['old', 'morning']);
      await tap(filters.locator('#scopeFilter [data-value="fail"]'));
      assert.deepEqual(await rowIds(page), []);
      await tap(filters.locator('#scopeFilter [data-value="feedback"]'));
      assert.deepEqual(await rowIds(page), ['morning']);
    });
    assert.match(await page.locator('#filterSummary').textContent(), /海星科技/);
    await tap(page.locator('#btnSearchM'));
    await page.locator('#q').fill('rank SIGNAL');
    assert.deepEqual(await rowIds(page), ['morning']);
    await page.locator('#q').fill('鲸鱼');
    assert.deepEqual(await rowIds(page), []);
    await tap(page.locator('#clearConditions'));
    assert.equal(await page.locator('#q').inputValue(), '鲸鱼', '清除筛选不能清除搜索');
    assert.deepEqual(await rowIds(page), ['late']);
    await tap(page.locator('#qClear'));
    assert.deepEqual(await rowIds(page), chronological);
  });
});

test('手机分类、待办、统计口径和待反馈跟进保持一致', async () => {
  await withBoard({ seed: fixture() }, async (page, tap) => {
    assert.match(await page.locator('#summary').textContent(), /4 条记录 · 已面 3 场 · 3 家公司/);
    const tabs = page.locator('#tabbar');
    for (const [category, expected] of [['pending', ['late']], ['pass', ['old']], ['fail', ['afternoon']]]) {
      await tap(tabs.locator(`[data-cat="${category}"]`));
      assert.deepEqual(await rowIds(page), expected);
    }
    await tap(tabs.locator('[data-cat="plan"]'));
    await hidden(page, '#boardWrap');
    await shown(page, '#planCard');
    assert.match(await page.locator('#tPlan tbody').innerText(), /水母工作室/);
    await tap(tabs.locator('[data-cat=""]'));
    assert.deepEqual(await rowIds(page), chronological);
    assert.match(await page.locator('#agenda .next').textContent(), /鲸鱼实验室/);
    const feedback = page.locator('#agenda').getByRole('button', { name: /待反馈/ });
    await tap(feedback);
    assert.deepEqual(await rowIds(page), ['morning']);
    await tap(feedback);
    assert.deepEqual(await rowIds(page), chronological);
  });
});

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 820, height: 900 }]) {
  test(`${viewport.width}px：主界面、新增与筛选不横溢，主题刷新后保留`, async () => {
    const seed = fixture();
    seed.rows[0].co = '海'.repeat(50) + 'UnbrokenName'.repeat(12);
    await withBoard({ seed, viewport }, async (page, tap) => {
      await noHorizontalOverflow(page, viewport.width, ['.sec', '#boardWrap', '#tMain', '#tabbar', '#btnAdd']);
      await tap(page.locator('#btnAdd'));
      await noHorizontalOverflow(page, viewport.width, ['#entryForm', '#entryForm [type=submit]']);
      await tap(page.locator('#cancelEntry'));
      await useFilters(page, tap, async () => {
        await noHorizontalOverflow(page, viewport.width, ['#filters', '#fromFilter', '#toFilter', '#applyFilters']);
      });
      const before = await page.locator('body').evaluate(body => getComputedStyle(body).backgroundColor);
      await tap(page.locator('#btnThemeM'));
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
      assert.notEqual(await page.locator('body').evaluate(body => getComputedStyle(body).backgroundColor), before);
      await page.reload();
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
      await noHorizontalOverflow(page, viewport.width, ['.sec', '#tMain', '#tabbar']);
    });
  });
}

test('手机减弱动态：筛选面板可用且不播放进入动画', async () => {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    await withBoard({ reducedMotion, seed: fixture() }, async (page, tap) => {
      assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), reducedMotion === 'reduce');
      await useFilters(page, tap, async filters => {
        const animation = await filters.evaluate(element => getComputedStyle(element).animationName);
        assert.equal(animation === 'none', reducedMotion === 'reduce');
      });
    });
  }
});

test('桌面：侧栏与键盘不受影响，内联编辑、删除撤销后保留记录 ID', async () => {
  await withBoard({ seed: fixture({ layout: 'overview' }), touch: false, viewport: { width: 1000, height: 620 } }, async (page, click) => {
    await shown(page, '.rail');
    await hidden(page, '#tabbar');
    await noHorizontalOverflow(page, 1000, ['.rail', '.sec', '#tMain']);
    await page.keyboard.press('Control+f');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'q');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+n');
    await shown(page, '#composer');
    assert.equal(await page.evaluate(() => document.activeElement.name), 'company');
    await page.keyboard.press('Escape');
    await hidden(page, '#composer');

    const record = row(page, 'morning');
    await click(record.locator('.toggle-row'));
    assert.equal(await record.locator('.toggle-row').getAttribute('aria-expanded'), 'true');
    await click(record.locator('[data-field="co"]'));
    const editor = record.locator('[contenteditable]');
    await editor.fill('珊瑚研究所 · 已改名');
    await editor.press('Enter');
    assert.match(await record.locator('.toggle-row').innerText(), /已改名/);

    await click(record.locator('.row-menu-btn'));
    await click(page.locator('#pop.show [data-act="del"]'));
    assert.deepEqual(await rowIds(page), ['old', 'afternoon', 'late']);
    await click(page.locator('#toast button'));
    assert.deepEqual(await rowIds(page), chronological);
    await page.reload();
    assert.deepEqual(await rowIds(page), chronological);
    assert.match(await record.locator('.toggle-row').innerText(), /已改名/);
  });
});

test('桌面：macOS 桥契约（注入数据、保存、主题）和品牌减弱动态', async () => {
  const seed = fixture({ layout: 'overview' });
  const nativeSeed = fixture({ layout: 'overview' });
  nativeSeed.rows.find(record => record.id === 'morning').co = '原生注入的珊瑚研究所';
  await withBoard({ seed, touch: false, viewport: { width: 1240, height: 800 }, init: data => {
    window.__SEED_TEXT__ = JSON.stringify(data);
    window.testNativeCalls = { store: [], appearance: [] };
    Object.defineProperty(window, 'webkit', { value: { messageHandlers: {
      store: { postMessage: async text => { window.testNativeCalls.store.push(JSON.parse(text)); } },
      appearance: { postMessage: theme => { window.testNativeCalls.appearance.push(theme); } },
    } } });
  }, initData: nativeSeed }, async (page, click) => {
    assert.match(await row(page, 'morning').innerText(), /原生注入的/);
    await click(page.locator('#btnTheme'));
    const calls = await page.evaluate(() => window.testNativeCalls);
    assert.deepEqual(calls.appearance, ['dark', 'light']);
    assert.equal(calls.store.at(-1)?.settings.theme, 'light');
    assert.match(calls.store.at(-1)?.rows.find(record => record.id === 'morning').co, /原生注入的/);
    assert.equal((await savedState(page)).settings.theme, undefined, '原生桥存在时不应回写 Web 存储');
    const animations = () => page.locator('#fish,.ripples,.starlight use').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).animationName));
    assert.deepEqual(await animations(), ['none', 'none', 'none', 'none', 'none']);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    assert.deepEqual((await animations()).sort(), ['swim', 'tide', 'twinkle', 'twinkle', 'twinkle']);
  });
});
