import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { after, before } from 'node:test';
import { chromium, webkit } from 'playwright-core';

const defaultFile = fileURLToPath(new URL('../源码/index.html', import.meta.url));
const appFile = process.env.CAIYU_TEST_HTML ? resolve(process.env.CAIYU_TEST_HTML) : defaultFile;
const chromeOnMac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const storageKey = 'interview-board-v3';
const fixedNow = new Date('2026-04-15T10:00:00Z');

export function setupBrowser() {
  let browser;
  before(async () => {
    await access(appFile);
    const engineName = process.env.CAIYU_BROWSER ?? 'chromium';
    const engine = { chromium, webkit }[engineName];
    assert.ok(engine, `未知浏览器 ${engineName}；请选择 chromium 或 webkit`);
    const executablePath = process.env.CAIYU_BROWSER_PATH;
    try {
      browser = await engine.launch(executablePath ? { executablePath } : (
        engineName === 'chromium' && process.platform === 'darwin' && await access(chromeOnMac).then(() => true, () => false)
          ? { executablePath: chromeOnMac }
          : {}
      ));
    } catch (error) {
      throw new Error(`无法启动 ${engineName}；请查看 tests/README.md 的浏览器配置。`, { cause: error });
    }
    console.log(`${engineName} ${browser.version()} — ${appFile}`);
  });
  after(async () => { await browser?.close(); });

  return async function withBoard(options, run) {
    const { viewport = { width: 390, height: 844 }, touch = true,
      reducedMotion = 'reduce', seed, init, initData } = options;
    const emulateOffline = browser.browserType().name() !== 'webkit';
    const context = await browser.newContext({
      viewport, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1,
      locale: 'zh-CN', timezoneId: 'UTC', colorScheme: 'light', reducedMotion,
      offline: emulateOffline, serviceWorkers: 'block', acceptDownloads: true,
    });
    const network = [];
    const errors = [];
    const failures = [];
    try {
      await context.route(/^https?:/i, route => route.abort());
      context.on('request', request => {
        if (/^https?:/i.test(request.url())) network.push(request.url());
      });
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      page.setDefaultTimeout(12_000);
      page.setDefaultNavigationTimeout(8000);
      await page.clock.setFixedTime(fixedNow);
      if (seed) {
        await page.addInitScript(({ key, data }) => {
          if (!sessionStorage.getItem('board-test-fixture-initialized')) {
            localStorage.setItem(key, JSON.stringify(data));
            sessionStorage.setItem('board-test-fixture-initialized', '1');
          }
        }, { key: storageKey, data: seed });
      }
      if (init) await page.addInitScript(init, initData);
      await page.goto(pathToFileURL(appFile).href);
      await page.locator('#tMain tbody tr').first().waitFor({ state: 'attached' });
      if (emulateOffline) assert.equal(await page.evaluate(() => navigator.onLine), false, '必须在离线浏览器上下文运行');
      await run(page, touch ? (target => target.tap()) : (target => target.click()));
    } catch (error) {
      failures.push(error);
    } finally {
      await context.close();
    }
    if (network.length) failures.push(new Error(`页面不应尝试访问网络：${network.join(', ')}`));
    if (errors.length) failures.push(new Error(`页面抛出未捕获 JS 异常：${errors.join('; ')}`));
    if (failures.length === 1) throw failures[0];
    if (failures.length > 1) throw new AggregateError(failures, failures.map(error => error.message).join('\n'));
  };
}

export const row = (page, id) => page.locator(`#tMain tbody tr[data-id=${JSON.stringify(id)}]`);
export const rowIds = page => page.locator('#tMain tbody tr[data-id]').evaluateAll(rows => rows.map(item => item.dataset.id));
export const formField = (page, name) => page.locator(`#entryForm [name="${name}"]`);
export const savedState = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
export const saveEntry = (page, activate) => activate(page.locator('#entryForm [type=submit]'));

export function fixture(settings = {}) {
  return {
    meta: { styleV: 2 },
    settings: { layout: 'minimal', ...settings },
    rows: [
      { id: 'late', co: '鲸鱼实验室', d: '2026-04-16', t: '13:00', rn: '2', status: '待面试' },
      { id: 'afternoon', co: '海星科技', d: '2026-04-15', t: '18:30', rn: '2', status: '未通过' },
      { id: 'old', co: '海星科技', d: '2026-04-14', t: '09:00', rn: '1', status: '通过' },
      { id: 'morning', co: '珊瑚研究所', d: '2026-04-15', t: '08:15', rn: '1', status: '待反馈',
        dept: '平台', biz: '搜索', note: 'RANK signal', content: '系统设计\n本地索引', algo: '二分搜索' },
    ],
    plan: [{ id: 'task', co: '水母工作室', type: '笔试', due: '2026-04-17' }],
  };
}

export async function noHorizontalOverflow(page, width, selectors) {
  const sizing = await page.evaluate(targets => ({
    viewport: window.innerWidth,
    documentWidth: document.documentElement.scrollWidth,
    bodyWidth: document.body.scrollWidth,
    bounds: targets.map(selector => {
      const element = document.querySelector(selector);
      const bounds = element?.getBoundingClientRect();
      return { selector, left: bounds?.left, right: bounds?.right, width: bounds?.width };
    }),
  }), selectors);
  assert.equal(sizing.viewport, width);
  assert.ok(Math.max(sizing.documentWidth, sizing.bodyWidth) <= width + 1, JSON.stringify(sizing));
  for (const { selector, left, right, width: actualWidth } of sizing.bounds) {
    assert.ok(actualWidth > 0 && left >= -1 && right <= width + 1,
      `${selector} 超出 ${width}px 视口：left=${left}, right=${right}`);
  }
}
