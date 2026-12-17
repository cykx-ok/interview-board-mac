import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setupBrowser, fixture, savedState, formField } from './harness.mjs';

const withBoard = setupBrowser();

const meetingFixture = () => {
  const base = fixture();
  base.rows.push({
    id: 'meet', co: '鲸鱼实验室', d: '2026-04-16', t: '09:00', rn: '2', status: '待面试',
    venue: '线上 · 飞书', meetPlatform: '飞书会议', meetCode: '123 456 789',
    meetUrl: 'https://vc.example.com/j/123456789', appId: '',
  });
  base.settings.layout = 'overview';
  return base;
};

test('下一场提醒默认关闭，不向原生外壳发送倒计时', async () => {
  await withBoard({ viewport: { width: 1280, height: 860 }, touch: false, seed: fixture(), init: () => {
    window.__next = [];
    window.caiyu = { setNext(json) { window.__next.push(JSON.parse(json)); } };
  } }, async page => {
    const first = await page.evaluate(() => window.__next[window.__next.length - 1]);
    assert.equal(first.when, 0, '默认关闭时不应发送倒计时时间');
    assert.equal(first.enabled, false, '默认关闭时应明确通知原生外壳隐藏菜单栏图标');
    assert.equal(await page.evaluate(() => state.settings.nextNotify), false);
    await page.locator('#btnSettings').click();
    await page.locator('#drawer.show').waitFor();
    const toggle = page.locator('#swNext');
    assert.equal(await toggle.getAttribute('aria-checked'), 'false', '下一场常驻倒计时默认关闭');
    await toggle.click();
    const on = await page.evaluate(() => window.__next[window.__next.length - 1]);
    assert.equal(on.enabled, true);
    assert.ok(on.when > 0, '打开后应发送下一场时间');
    await toggle.click();
    const off = await page.evaluate(() => window.__next[window.__next.length - 1]);
    assert.equal(off.when, 0);
    assert.equal(off.enabled, false);
  });
});

test('下一场倒计时与提醒开关会同步到原生外壳', async () => {
  await withBoard({ viewport: { width: 1280, height: 860 }, touch: false, seed: fixture({ nextNotify: true }), init: () => {
    window.__next = [];
    window.caiyu = { setNext(json) { window.__next.push(JSON.parse(json)); } };
    window.webkit = { messageHandlers: { next: { postMessage(p) { window.__next.push(p); } } } };
  } }, async page => {
    const payload = await page.evaluate(() => window.__next.find(item => item.when > 0));
    assert.ok(payload, '应把下一场信息发给原生外壳');
    assert.equal(payload.when, Date.parse('2026-04-16T13:00:00Z'));
    assert.match(payload.title, /明天|鲸鱼实验室|下一场/);
    assert.match(payload.text, /鲸鱼实验室/);
    assert.match(await page.locator('#agenda .next').innerText(), /1 天/);
    await page.locator('#btnSettings').click();
    await page.locator('#drawer.show').waitFor();
    const toggle = page.locator('#swNext');
    if ((await toggle.getAttribute('aria-checked')) === 'true') await toggle.click();
    const off = await page.evaluate(() => window.__next[window.__next.length - 1]);
    assert.equal(off.when, 0, '关闭提醒后应通知原生清除倒计时');
    assert.equal(off.enabled, false, '关闭提醒后应隐藏 Mac 菜单栏图标');
  });
});

test('会议信息展示与一键入会 / 复制会议号走原生桥', async () => {
  await withBoard({ viewport: { width: 1280, height: 860 }, touch: false, seed: meetingFixture(), init: () => {
    window.__copied = []; window.__opened = [];
    window.caiyu = { copyText(t) { window.__copied.push(t); }, openUrl(u) { window.__opened.push(u); }, setNext() {} };
  } }, async page => {
    const nextActions = page.locator('#agenda .next-actions');
    assert.match(await nextActions.innerText(), /一键入会/);
    await nextActions.locator('[data-meet="code"]').click();
    assert.deepEqual(await page.evaluate(() => window.__copied), ['123 456 789']);
    await nextActions.locator('[data-meet="join"]').click();
    assert.deepEqual(await page.evaluate(() => window.__opened), ['https://vc.example.com/j/123456789']);
    await page.locator('#tMain tbody tr[data-id="meet"] .toggle-row').click();
    const block = page.locator('#tMain tbody tr[data-id="meet"] .meet-block');
    assert.match(await block.innerText(), /会议号 123 456 789/);
  });
});

test('投递看板：添加投递、编辑、移动阶段并持久化', async () => {
  await withBoard({ viewport: { width: 1280, height: 860 }, touch: false, seed: fixture() }, async page => {
    await page.locator('#stats [data-cat="kanban"]').click();
    assert.equal(await page.locator('#kanban .kb-col').count(), 5);
    const before = await page.locator('#kanban .kb-card').count();
    await page.locator('#kbAdd').click();
    await formField(page, 'company').fill('新海科技');
    await formField(page, 'appPosition').fill('增长产品经理');
    await formField(page, 'appChannel').fill('内推');
    await formField(page, 'appResume').fill('A·产品版');
    await formField(page, 'appSalary').fill('42');
    await formField(page, 'appIntent').fill('5');
    await page.locator('#entryForm [type=submit]').click();
    assert.equal(await page.locator('#kanban .kb-card').count(), before + 1);
    let state = await savedState(page);
    const app = state.apps.find(item => item.co === '新海科技');
    assert.equal(app.stage, 'wish');
    assert.equal(app.salary, '42');
    assert.equal(app.channel, '内推');

    const card = page.locator('#kanban .kb-card', { hasText: '新海科技' });
    await card.locator('[data-kb-act="move"]').click();
    await page.locator('#pop [data-app-stage="interview"]').click();
    state = await savedState(page);
    assert.equal(state.apps.find(item => item.id === app.id).stage, 'interview');
    assert.equal(await page.locator('#kanban .kb-col[data-stage="interview"] .kb-card', { hasText: '新海科技' }).count(), 1);
    assert.match(await page.locator('#summary').innerText(), /面试中/);
  });
});

test('Offer 对比与渠道 / 简历转化面板', async () => {
  const seed = fixture();
  const apps = [
    { id: 'a1', co: '银河科技', dept: '平台', position: '后端', stage: 'offer', appliedAt: '2026-04-01', channel: '内推', resume: 'A·后端', city: '北京', salary: '45', base: '28k x 16', intent: 5 },
    { id: 'a2', co: '深海云', dept: '基础', position: '后端', stage: 'offer', appliedAt: '2026-04-02', channel: '官网', resume: 'B·基础', city: '上海', salary: '38', base: '25k x 15', intent: 4 },
    { id: 'a3', co: '潮汐网络', dept: '广告', position: '后端', stage: 'interview', appliedAt: '2026-04-03', channel: '内推', resume: 'A·后端', city: '北京', intent: 3 },
    { id: 'a4', co: '礁石数据', dept: '中台', position: '后端', stage: 'closed', appliedAt: '2026-04-04', channel: '官网', resume: 'A·后端', city: '深圳', intent: 2 },
  ];
  seed.apps = apps;
  seed.meta.appsV = 1;
  await withBoard({ viewport: { width: 1280, height: 860 }, touch: false, seed }, async page => {
    await page.locator('#stats [data-cat="kanban"]').click();
    await page.locator('#kbOffers').click();
    const rows = page.locator('#offerTable tbody tr');
    assert.equal(await rows.count(), 2);
    assert.match(await rows.first().innerText(), /银河科技/);
    assert.match(await rows.first().locator('td.best').innerText(), /45 万 · 最高/);
    await page.locator('#panelOffer [data-close-panel]').click();
    await page.locator('#kbFunnel').click();
    const funnel = await page.locator('#panelFunnel').innerText();
    assert.match(funnel, /内推/);
    assert.match(funnel, /官网/);
    assert.match(funnel, /A·后端/);
    assert.match(funnel, /B·基础/);
  });
});

test('公司进度时间轴展示投递与各轮面试', async () => {
  const seed = fixture();
  seed.rows.push({ id: 'r2', co: '鲸鱼实验室', d: '2026-04-18', t: '10:00', rn: '3', status: '待面试', appId: 'a1', content: '终面' });
  seed.apps = [{ id: 'a1', co: '鲸鱼实验室', dept: '平台', position: '后端', stage: 'interview', appliedAt: '2026-04-01', channel: '内推', resume: 'A·后端', salary: '40', intent: 5 }];
  seed.meta.appsV = 1;
  await withBoard({ viewport: { width: 1280, height: 860 }, touch: false, seed }, async page => {
    await page.locator('#stats [data-cat="kanban"]').click();
    await page.locator('#kanban .kb-card [data-kb-act="timeline"]').first().click();
    await page.locator('#panelTimeline').waitFor({ state: 'visible' });
    const text = await page.locator('#panelTimeline').innerText();
    assert.match(text, / whale|鲸鱼实验室/);
    assert.match(text, /投递/);
    assert.match(text, /第 2 轮|二面|一面|终面/);
  });
});

test('分享卡片导出 PNG 与 PDF', async () => {
  const seed = fixture();
  seed.apps = [{ id: 'a1', co: '银河科技', dept: '平台', position: '后端', stage: 'offer', appliedAt: '2026-04-01', channel: '内推', resume: 'A·后端', city: '北京', salary: '45', base: '28k x 16', intent: 5 }];
  seed.meta.appsV = 1;
  await withBoard({ viewport: { width: 1280, height: 860 }, touch: false, seed }, async page => {
    await page.locator('#stats [data-cat="kanban"]').click();
    await page.locator('#kbShare').click();
    await page.locator('#panelShare').waitFor({ state: 'visible' });
    const [png] = await Promise.all([
      page.waitForEvent('download', { timeout: 20000 }),
      page.locator('#sharePng').click(),
    ]);
    assert.match(png.suggestedFilename(), /\.png$/);
    await png.saveAs('/tmp/v112-test-share.png');
    const pngBytes = await readFile('/tmp/v112-test-share.png');
    assert.deepEqual([...pngBytes.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    assert.ok(pngBytes.length > 50000);
    const [pdf] = await Promise.all([
      page.waitForEvent('download', { timeout: 20000 }),
      page.locator('#sharePdf').click(),
    ]);
    assert.match(pdf.suggestedFilename(), /\.pdf$/);
    await pdf.saveAs('/tmp/v112-test-share.pdf');
    const pdfBytes = await readFile('/tmp/v112-test-share.pdf');
    assert.equal(pdfBytes.subarray(0, 5).toString(), '%PDF-');
    assert.ok(pdfBytes.length > 50000);
  });
});

test('手机列表左滑：露出操作并删除后可撤销', async () => {
  await withBoard({ viewport: { width: 390, height: 844 }, touch: true, seed: fixture() }, async page => {
    const tr = page.locator('#tMain tbody tr.phone-record[data-id="morning"]');
    await tr.waitFor();
    const before = await page.locator('#tMain tbody tr.phone-record').count();
    await page.evaluate(() => {
      const tr = document.querySelector('#tMain tbody tr.phone-record[data-id="morning"]');
      const cell = tr.querySelector('td');
      const send = (type, x, y) => {
        const event = new Event(type, { bubbles: true, cancelable: true });
        event.touches = type === 'touchend' ? [] : [{ clientX: x, clientY: y, identifier: 1 }];
        cell.dispatchEvent(event);
      };
      send('touchstart', 320, 200);
      send('touchmove', 260, 202);
      send('touchmove', 140, 203);
      send('touchend', 140, 203);
    });
    await page.locator('#swipePane.show').waitFor();
    assert.ok(await page.locator('#swipePane [data-swipe="del"]').isVisible());
    await page.locator('#swipePane [data-swipe="del"]').click();
    assert.equal(await page.locator('#tMain tbody tr.phone-record').count(), before - 1);
    const state = await savedState(page);
    assert.ok(!state.rows.some(row => row.id === 'morning'));
    await page.locator('#toast button').click();
    assert.ok((await savedState(page)).rows.some(row => row.id === 'morning'), '撤销后记录应恢复');
  });
});
