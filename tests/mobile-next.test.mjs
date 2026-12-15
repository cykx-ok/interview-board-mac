import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fixture, formField, noHorizontalOverflow, row, rowIds, saveEntry, savedState, setupBrowser } from './harness.mjs';

const withBoard = setupBrowser();

test('旧 JSON 恢复后允许补录准备项，放弃修改不改变原始记录',async()=>{
  const legacy=fixture();
  await withBoard({seed:fixture()},async(page,tap)=>{
    await withConfirmation(page,true,()=>page.evaluate(data=>importBackup(JSON.stringify(data)),legacy));
    const before=await savedState(page);
    await tap(page.locator('#tMain tr[data-id=morning] .toggle-row'));
    await tap(page.locator('#entryPrep summary'));
    assert.equal(await page.locator('#prepList :checked').count(),0);
    await tap(page.locator('#togglePrep'));
    await withConfirmation(page,false,()=>tap(page.locator('#cancelEntry')));
    assert.equal(await page.locator('#prepList :checked').count(),6);
    await withConfirmation(page,true,()=>tap(page.locator('#cancelEntry')));
    assert.deepEqual((await savedState(page)).rows,before.rows);
    await page.reload();
    assert.deepEqual((await savedState(page)).rows,before.rows);
  });
});

test('复制面试保留岗位快照，但隔离上一场的会场、清单和复盘',async()=>{
  const seed=fixture();
  Object.assign(seed.rows.find(item=>item.id==='morning'),{
    position:'移动开发',requirements:'交互优化',channel:'现场',venue:'旧地址',questions:'旧问题',
    prep:'确认时间',strength:'案例',gap:'卡点',improve:'练习'
  });
  await withBoard({seed},async(page,tap)=>{
    await tap(page.locator('#tMain tr[data-id=morning] .row-menu-btn'));
    await tap(page.locator('[data-act=dup]'));
    assert.equal(await formField(page,'position').inputValue(),'移动开发');
    assert.equal(await formField(page,'requirements').inputValue(),'交互优化');
    for(const key of ['channel','venue','questions','strength','gap','improve']){
      assert.equal(await formField(page,key).inputValue(),'',key);
    }
    assert.equal(await page.locator('#prepList :checked').count(),0);
    await formField(page,'time').fill('16:00');
    await saveEntry(page,tap);
    const records=(await savedState(page)).rows.filter(item=>item.position==='移动开发');
    assert.equal(records.length,2);
    assert.equal(records.find(item=>item.id==='morning').prep,'确认时间');
    assert.equal(records.find(item=>item.id!=='morning').prep,'');
  });
});

test('准备与复盘：小屏保存、重载、检索和 CSV 往返',async()=>{
  await withBoard({seed:fixture(),viewport:{width:320,height:740}},async(page,tap)=>{
    await tap(page.locator('#tMain tr[data-id=morning] .toggle-row'));
    await tap(page.locator('#entryPrep summary'));
    const values={position:'架构师',channel:'视频',venue:'会议 019',requirements:'存储,\n计算',questions:'团队规模？'};
    for(const [key,value] of Object.entries(values)) await formField(page,key).fill(value);
    for(const box of await page.locator('#prepList input').all()) await box.check();
    assert.match(await page.locator('#prepCount').innerText(),/准备就绪/);
    await noHorizontalOverflow(page,320,['#entryForm','#entryPrep']);
    await tap(page.locator('#entryReview summary'));
    await formField(page,'improve').fill('补充压测指标');
    await saveEntry(page,tap);
    await page.reload();
    await tap(page.locator('#btnSearchM'));
    await page.locator('#q').fill('压测指标');
    assert.deepEqual(await rowIds(page),['morning']);
    const csv=await page.evaluate(()=>toCSV());
    await withConfirmation(page,true,()=>page.evaluate(text=>importCSV(text),csv));
    const restored=(await savedState(page)).rows.find(item=>item.position==='架构师');
    for(const [key,value] of Object.entries(values)) assert.equal(restored[key],value);
    assert.equal(restored.prep.split('|').length,6);
    assert.equal(restored.improve,'补充压测指标');
  });
});

test('下一轮只复用岗位信息，不复用会场、清单和复盘',async()=>{
  const seed=fixture();
  Object.assign(seed.rows[0],{position:'研发',requirements:'存储',venue:'旧会场',prep:'确认时间',gap:'卡点'});
  await withBoard({seed},async page=>{
    await page.evaluate(()=>openEntry(state.rows.find(item=>item.position==='研发')));
    assert.equal(await formField(page,'position').inputValue(),'研发');
    assert.equal(await formField(page,'requirements').inputValue(),'存储');
    for(const key of ['venue','gap']) assert.equal(await formField(page,key).inputValue(),'');
    assert.equal(await page.locator('#prepList :checked').count(),0);
  });
});

test('跨年回到前台时自动刷新到期筛选，不写回原始日期',async()=>{
  const seed=fixture();
  seed.plan=[{id:'dec',co:'云帆',due:'2026-12-31'},{id:'jan',co:'星河',due:'2027-01-01'}];
  await withBoard({seed},async(page,tap)=>{
    await tap(page.locator('#tabbar [data-cat=plan]'));
    await tap(page.locator('[data-task=today]'));
    for (const [time,id] of [['2026-12-31T23:59:59Z','dec'],['2027-01-01T00:00:01Z','jan']]){
      await page.clock.setFixedTime(new Date(time));
      await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
      assert.equal(await page.locator('#tPlan tr[data-id]').getAttribute('data-id'),id);
    }
    await tap(page.locator('[data-task=late]'));
    assert.equal(await page.locator('#tPlan tr[data-id]').getAttribute('data-id'),'dec');
    assert.deepEqual((await savedState(page)).plan.map(task=>task.due),seed.plan.map(task=>task.due));
  });
});

test('期限优先：旧中文日期、无期限、无效日期与完成项稳定排序',async()=>{
  const seed=fixture();
  seed.plan=['','4月17日','2026/4/15','2026-02-29','2026-04-10'].map((due,index)=>({id:`item${index}`,co:'星河',due,done:index===4}));
  await withBoard({seed,viewport:{width:320,height:700}},async(page,tap)=>{
    await tap(page.locator('#tabbar [data-cat=plan]'));
    const ids=()=>page.locator('#tPlan tr[data-id]').evaluateAll(rows=>rows.map(item=>item.dataset.id));
    await tap(page.locator('#deadlineSort'));
    assert.deepEqual(await ids(),['item2','item1','item0','item3','item4']);
    await tap(page.locator('[data-task=week]'));
    assert.deepEqual(await ids(),['item2','item1']);
    await noHorizontalOverflow(page,320,['#taskCount','#deadlineSort','#taskTools']);
    await tap(page.locator('#deadlineSort'));
    assert.deepEqual(await ids(),['item1','item2']);
    assert.deepEqual((await savedState(page)).plan.map(item=>item.due),seed.plan.map(item=>item.due));
  });
});

test('期限预览：闰日、日历无效值、快捷选择与清空',async()=>{
  await withBoard({seed:fixture()},async(page,tap)=>{
    await tap(page.locator('#tabbar [data-cat=plan]'));
    await tap(page.locator('#btnAddPlan'));
    const input=formField(page,'taskDue');
    for(const [raw,expected] of [['2028-02-29','2028-02-29'],['2026-02-29','仅作为文字'],['4月15日','今天到期'],['4月14日','已逾期']]){
      await input.fill(raw);
      assert.ok((await page.locator('#dueHint').innerText()).includes(expected));
    }
    await tap(page.locator('#dueDates button').nth(1));
    assert.equal(await page.locator('#dueDates [aria-pressed=true]').innerText(),'明天截止');
    await tap(page.locator('#dueDates button').last());
    assert.equal(await page.locator('#dueHint').innerText(),'未设期限');
  });
});

test('桌面待办：完成后重开，刷新保留',async()=>{
  await withBoard({seed:fixture(),touch:false,viewport:{width:1320,height:860}},async(page,click)=>{
    await click(page.locator('[data-cat=plan]:visible').first());
    const button=page.locator('#tPlan .plan-done');
    await click(button);
    assert.equal((await savedState(page)).plan[0].done,true);
    await click(button);
    await page.reload();
    assert.equal((await savedState(page)).plan[0].done,false);
  });
});

test('跨年跟进三天，重复点跟进时沿用未完成的待办',async()=>{
  const seed=fixture();
  seed.rows.find(item=>item.id==='morning').d='2026-12-30';
  await withBoard({seed},async(page,tap)=>{
    for(const attempt of [1,2]){
      await tap(page.locator('#tMain tr[data-id=morning] .row-menu-btn'));
      await tap(page.locator('#pop [data-act=follow]'));
      assert.equal(await formField(page,'taskDue').inputValue(),attempt===1?'2027-01-02':'2027-01-04');
      await formField(page,'taskDue').fill('2027-01-04');
      await saveEntry(page,tap);
      assert.equal((await savedState(page)).plan.filter(task=>task.interviewId==='morning').length,1);
    }
  });
});

test('面试联系人可编辑、按邮箱搜索并通过 CSV 往返保留',async ()=>{
  await withBoard({seed:fixture()},async(page,tap)=>{
    await tap(page.locator('#tMain tr[data-id=morning] .toggle-row'));
    await tap(page.locator('#entryContact summary'));
    const values={contact:'林知夏',contactEmail:'lin@example.com',contactPhone:'+86 138 0000 0000',jobUrl:'https://jobs.example.com/product'};
    for(const [name,value] of Object.entries(values)) await formField(page,name).fill(value);
    await saveEntry(page,tap);
    const record=(await savedState(page)).rows.find(item=>item.id==='morning');
    for(const [name,value] of Object.entries(values)) assert.equal(record[name],value);
    await tap(page.locator('#btnSearchM'));
    await page.locator('#q').fill('lin@example.com');
    assert.deepEqual(await rowIds(page),['morning']);
    const csv=await page.evaluate(()=>toCSV());
    assert.match(csv,/联系人,联系人邮箱,联系人电话,职位链接/);
    assert.match(csv,/林知夏,lin@example\.com/);
    assert.match(csv,/jobs\.example\.com\/product/);
    await withConfirmation(page,true,()=>page.evaluate(text=>importCSV(text),csv));
    const imported=(await savedState(page)).rows.find(item=>item.contact===values.contact);
    for(const [name,value] of Object.entries(values)) assert.equal(imported[name],value);
    await withConfirmation(page,true,()=>page.evaluate(()=>importCSV('日期,公司\n2026-04-18,旧公司')));
    assert.equal((await savedState(page)).rows[0].contact,'');
  });
});

test('从行菜单一键生成跟进待办并关联面试、联系人和建议期限',async()=>{
  const seed=fixture();
  seed.rows.find(item=>item.id==='morning').contact='林知夏';
  await withBoard({seed},async(page,tap)=>{
    await tap(page.locator('#tMain tr[data-id=morning] .row-menu-btn'));
    await tap(page.locator('#pop [data-act=follow]'));
    assert.equal(await formField(page,'company').inputValue(),'珊瑚研究所');
    assert.match(await formField(page,'taskNote').inputValue(),/林知夏/);
    assert.equal(await formField(page,'taskDue').inputValue(),'2026-04-18');
    await saveEntry(page,tap);
    assert.equal((await savedState(page)).plan.find(item=>item.interviewId==='morning')?.interviewId,'morning');
    await tap(page.locator('#tabbar [data-cat=plan]'));
    assert.equal(await page.locator('#tPlan tr[data-id]').count(),2);
    await tap(page.locator('[data-task=week]'));
    assert.equal(await page.locator('#tPlan tr[data-id]').count(),2);
  });
});

test('面试复盘根据出结果的场次计算通过率，待反馈不计入分母',async()=>{
  const seed=fixture();
  seed.rows.push({...seed.rows[0],id:'offer',status:'谈薪'});
  await withBoard({seed},async page=>{
    const insight=page.locator('#insights');
    await insight.locator('summary').click();
    assert.equal(await insight.locator('summary span').innerText(),'已出结果 3 · 通过率 67%');
    assert.match(await page.locator('#breakdown small').innerText(),/不含待反馈/);
    assert.equal(await page.locator('#breakdown progress').count(),4);
  });
});

test('到期筛选排除已完成和无期限事项，未来七天只含今天至第六天后',async()=>{
  const seed=fixture();
  seed.plan=['14','15','21','22','15',''].map((day,index)=>({id:`due${index}`,co:'星河',due:day?`2026-04-${day}`:'',done:index===4}));
  await withBoard({seed},async(page,tap)=>{
    await tap(page.locator('#tabbar [data-cat=plan]'));
    for(const [scope,ids] of [['late',['due0']],['today',['due1']],['week',['due1','due2']]]){
      await tap(page.locator(`[data-task=${scope}]`));
      assert.deepEqual(await page.locator('#tPlan tr[data-id]').evaluateAll(rows=>rows.map(item=>item.dataset.id)),ids);
    }
  });
});

test('按公司与星期联合搜索，快捷范围可清空，筛选按钮显示命中数', async () => {
  await withBoard({seed:fixture()},async (page,tap)=>{
    await tap(page.locator('#btnSearchM'));
    await page.locator('#q').fill('海星 周三');
    assert.deepEqual(await rowIds(page),['afternoon']);
    await tap(page.locator('#qClear'));
    await tap(page.locator('#filterToggle'));
    await tap(page.locator('[data-period="7"]'));
    assert.equal(await page.locator('#fromFilter').inputValue(),'2026-04-09');
    assert.match(await page.locator('#applyFilters').textContent(),/3 场/);
    await tap(page.locator('[data-period="month"]'));
    assert.equal(await page.locator('#toFilter').inputValue(),'2026-04-30');
    await tap(page.locator('[data-period="all"]'));
    assert.equal(await page.locator('#fromFilter').inputValue(),'');
  });
});

test('录入提示重叠、首尾相接不冲突、逆序时间有提示', async () => {
  const seed=fixture();
  seed.rows[0].t='13:00-14:00';
  await withBoard({seed},async (page,tap)=>{
    await tap(page.locator('#btnAdd'));
    await tap(page.locator('#quickDates button').nth(1));
    const hint=page.locator('#scheduleHint');
    await formField(page,'time').fill('13:30-15:00');
    assert.match(await hint.innerText(),/鲸鱼实验室/);
    await formField(page,'time').fill('14:00');
    assert.equal(await hint.textContent(),'');
    await formField(page,'time').fill('14:00-13:00');
    assert.match(await hint.innerText(),/核对时间/);
  });
});

test('待办搜索、完成进度、恢复全部及快捷期限',async ()=>{
  const seed=fixture();
  seed.plan.push({...seed.plan[0],id:'finished',co:'青山',done:true});
  await withBoard({seed},async (page,tap)=>{
    await tap(page.locator('#tabbar [data-cat=plan]'));
    assert.equal(await page.locator('#taskTools progress').evaluate(element=>element.position),0.5);
    await tap(page.locator('[data-task=done]'));
    assert.equal(await page.locator('#tPlan tr[data-id]').getAttribute('data-id'),'finished');
    await page.locator('#taskTools input').fill('水母');
    await tap(page.locator('#tPlan .empty button'));
    assert.equal(await page.locator('#tPlan tr[data-id]').count(),2);
    await tap(page.locator('#btnAddPlan'));
    await tap(page.locator('#dueDates button').nth(1));
    assert.equal(await formField(page,'taskDue').inputValue(),'2026-04-16');
    await tap(page.locator('#dueDates button').last());
    assert.equal(await formField(page,'taskDue').inputValue(),'');
  });
});

test('未来七天含今天和第七天，不含昨天及第八天；快捷日期与手动输入同步', async () => {
  const seed = fixture();
  seed.rows.push({ ...seed.rows[0], id:'last', d:'2026-04-21' }, { ...seed.rows[0], id:'outside', d:'2026-04-22' });
  await withBoard({ seed }, async (page, tap) => {
    const week = page.locator('[data-follow="week"]');
    await tap(week);
    assert.deepEqual((await rowIds(page)).sort(), ['afternoon','last','late','morning']);
    await tap(week);
    assert.equal((await rowIds(page)).length, 6);
    await tap(page.locator('#btnAdd'));
    await tap(page.locator('#quickDates button').last());
    assert.equal(await formField(page,'date').inputValue(), '2026-04-17');
    await formField(page,'date').fill('2026-04-16');
    assert.equal(await page.locator('#quickDates [aria-pressed=true]').textContent(), '明天');
  });
});

async function withConfirmation(page, accept, action) {
  const confirmation = page.waitForEvent('dialog', { timeout: 5000 }).then(async dialog => {
    await (accept ? dialog.accept() : dialog.dismiss());
    assert.equal(dialog.type(), 'confirm');
  });
  const [result] = await Promise.all([action(), confirmation]);
  return result;
}

test('恢复备份清除旧待办条件，取消和撤销保留原筛选',async()=>{
  const backup=fixture();
  backup.plan[0].co='新公司';
  await withBoard({seed:fixture()},async(page,tap)=>{
    const query=page.locator('#taskTools input');
    const tab=page.locator('#tabbar [data-cat=plan]');
    await tap(tab);
    await query.fill('水母');
    await tap(page.locator('[data-task=week]'));
    await tap(page.locator('#deadlineSort'));
    const restore=()=>page.evaluate(text=>importBackup(text),JSON.stringify(backup));
    await withConfirmation(page,false,restore);
    assert.equal(await query.inputValue(),'水母');
    await withConfirmation(page,true,restore);
    assert.equal(await query.inputValue(),'');
    assert.equal(await page.locator('[data-task=all]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#deadlineSort').getAttribute('aria-pressed'),'false');
    await tap(page.locator('#toast button'));
    await tap(tab);
    assert.equal(await query.inputValue(),'水母');
    assert.equal(await page.locator('[data-task=week]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#deadlineSort').getAttribute('aria-pressed'),'true');
  });
});

test('Android 首次离线启动为空；可主动加载示例并撤销', async () => {
  await withBoard({ init: () => { window.caiyu = {}; } }, async (page, tap) => {
    assert.equal(await savedState(page), null);
    assert.deepEqual(await rowIds(page), []);
    await page.locator('#emptyAction').waitFor();
    const demo = page.locator('#emptyDemo');
    await withConfirmation(page, false, () => tap(demo));
    assert.deepEqual(await rowIds(page), []);
    await withConfirmation(page, true, () => tap(demo));
    assert.ok((await rowIds(page)).length > 0);
    await tap(page.locator('#toast button'));
    assert.deepEqual(await rowIds(page), []);
    await page.reload();
    await demo.waitFor();
    assert.deepEqual((await savedState(page)).rows, []);
  });
});

test('触摸公司打开完整编辑表单；保存和撤销均保留 ID', async () => {
  const seed = fixture();
  await withBoard({ seed, viewport: { width: 320, height: 568 } }, async (page, tap) => {
    const target = row(page, 'morning').locator('.toggle-row');
    await tap(target);
    await page.locator('#entryTitle').waitFor();
    const updates = { note: '已复盘：同步与缓存', content: '第一题\n第二题', algo: '双指针' };
    for (const [name, value] of Object.entries(updates)) {
      assert.equal(await formField(page, name).inputValue(), seed.rows.find(record => record.id === 'morning')[name]);
      await formField(page, name).fill(value);
    }
    assert.equal(await formField(page, 'company').inputValue(), '珊瑚研究所');
    assert.equal(await formField(page, 'date').inputValue(), '2026-04-15');
    await noHorizontalOverflow(page, 320, ['#entryForm', '#entryForm [name=note]', '#entryForm [type=submit]']);
    await saveEntry(page, tap);
    await page.locator('#composer').waitFor({ state: 'hidden' });
    const assertFields = async expected => {
      const rows = (await savedState(page)).rows;
      assert.equal(rows.length, seed.rows.length);
      const record = rows.find(item => item.id === 'morning');
      for (const [name, value] of Object.entries(expected)) assert.equal(record?.[name], value, name);
    };
    await assertFields(updates);
    await tap(page.locator('#toast button'));
    await assertFields({ note: 'RANK signal', content: '系统设计\n本地索引', algo: '二分搜索' });
    await tap(target);
    for (const [name, value] of Object.entries(updates)) await formField(page, name).fill(value);
    await saveEntry(page, tap);
    await page.reload();
    await assertFields(updates);
    await tap(target);
    assert.equal(await formField(page, 'note').inputValue(), updates.note);
  });
});

test('手机可见菜单：无需长按，删除并撤销可恢复同一条记录', async () => {
  await withBoard({ seed: fixture() }, async (page, tap) => {
    const record = row(page, 'morning');
    const menu = record.locator('.row-menu-btn');
    const opacity = await menu.evaluate(button => getComputedStyle(button).opacity);
    assert.ok(Number(opacity) > 0, '菜单不能依赖 hover 才可见');
    await tap(menu);
    await tap(page.locator('#pop.show [data-act="del"]'));
    assert.ok(!(await rowIds(page)).includes('morning'));
    await tap(page.locator('#toast button'));
    assert.deepEqual(await rowIds(page), ['old', 'morning', 'afternoon', 'late']);
  });
});

test('Android 返回：先关闭覆盖层；脏表单拒绝则保持、确认才丢弃', { timeout: 45_000 }, async () => {
  await withBoard({ seed: fixture() }, async (page, tap) => {
    assert.equal(await page.evaluate(() => typeof window.caiyuHandleBack), 'function');
    const back = () => page.evaluate(() => window.caiyuHandleBack());
    await tap(page.locator('#btnSearchM'));
    await page.locator('#q').fill('珊瑚');
    await tap(page.locator('#filterToggle'));
    await back();
    await page.locator('#filters').waitFor({ state: 'hidden' });
    assert.equal(await page.locator('#q').inputValue(), '珊瑚');
    await back();
    await page.locator('#searchBox').waitFor({ state: 'hidden' });
    assert.equal(await page.locator('#q').inputValue(), '');

    await tap(page.locator('#btnSettingsM'));
    await page.locator('#drawer.show').waitFor();
    await back();
    await page.locator('#drawer.show').waitFor({ state: 'hidden' });
    await tap(row(page, 'morning').locator('.st'));
    await page.locator('#pop.show').waitFor();
    await back();
    await page.locator('#pop.show').waitFor({ state: 'hidden' });

    await tap(page.locator('#btnAdd'));
    await back();
    await page.locator('#composer').waitFor({ state: 'hidden' });
    await tap(row(page, 'morning').locator('.toggle-row'));
    await formField(page, 'note').fill('未保存的临时备注');
    assert.equal(await withConfirmation(page, false, back), true);
    await page.locator('#composer').waitFor();
    assert.equal(await formField(page, 'note').inputValue(), '未保存的临时备注');
    assert.equal(await withConfirmation(page, true, back), true);
    await page.locator('#composer').waitFor({ state: 'hidden' });
    assert.equal((await savedState(page)).rows.find(record => record.id === 'morning').note, 'RANK signal');
    assert.equal(await back(), false, '顶层无可关闭界面时应允许系统返回');
  });
});

test('Android 导出：caiyu.saveFile 接收文件名、MIME 和完整 JSON', async () => {
  await withBoard({ seed: fixture(), init: () => {
    window.testExports = [];
    window.caiyu = { saveFile: (...args) => { window.testExports.push(args); } };
  } }, async (page, tap) => {
    await tap(page.locator('#btnSettingsM'));
    await tap(page.locator('#btnExportJson'));
    const calls = await page.evaluate(() => window.testExports);
    assert.equal(calls.length, 1);
    const [name, mime, content] = calls[0];
    assert.match(name, /\.json$/i);
    assert.equal(mime.split(';')[0], 'application/json');
    const exported = JSON.parse(content);
    assert.equal(exported.rows.length, 4);
    assert.equal(exported.rows.find(record => record.id === 'morning').note, 'RANK signal');
    assert.equal(exported.plan[0].id, 'task');
  });
});

test('JSON 往返：真实下载、取消替换、恢复数据和设置，刷新后仍在', async () => {
  const seed = fixture({ theme: 'light', companyBg: 'bold' });
  seed.groups = { '珊瑚研究所||平台': { color: '#83edda', dash: true } };
  seed.plan[0].done = true;
  await withBoard({ seed }, async (page, tap) => {
    await tap(page.locator('#btnSettingsM'));
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), tap(page.locator('#btnExportJson'))]);
    assert.match(download.suggestedFilename(), /\.json$/i);
    const bytes = await readFile(await download.path());
    const backup = JSON.parse(bytes.toString('utf8'));
    assert.equal(backup.rows.length, seed.rows.length);
    assert.equal(backup.plan[0].id, 'task');
    assert.deepEqual(backup.groups, seed.groups);
    await withConfirmation(page, true, () => tap(page.locator('#btnEmpty')));
    assert.deepEqual(await rowIds(page), []);
    const restore = async (payload, accept) => {
      await tap(page.locator('#btnSettingsM'));
      const [chooser] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5000 }), tap(page.locator('#btnRestoreJson'))]);
      const choose = () => chooser.setFiles({ name: 'backup.json', mimeType: 'application/json', buffer: payload });
      if (accept === undefined) await choose();
      else await withConfirmation(page, accept, choose);
    };

    await restore(Buffer.from('{ broken'), undefined);
    await page.locator('#toast.show').filter({ hasText: /不是有效|无效|格式/ }).waitFor();
    assert.deepEqual(await rowIds(page), []);
    await tap(page.locator('#btnCloseSet'));
    await restore(bytes, false);
    assert.deepEqual(await rowIds(page), []);
    await tap(page.locator('#btnCloseSet'));
    await restore(bytes, true);
    await row(page, 'morning').waitFor();
    await page.reload();
    assert.deepEqual(await rowIds(page), ['old', 'morning', 'afternoon', 'late']);
    const restored = await savedState(page);
    for (const key of ['rows', 'plan', 'settings', 'groups']) assert.deepEqual(restored[key], backup[key], key);
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
  });
});

test('手机待办：取消不新增，编辑保留 ID，完成重排可撤销并能跨刷新保存', async () => {
  await withBoard({ seed: fixture() }, async (page, tap) => {
    const planningTab = page.locator('#tabbar [data-cat=plan]');
    const add = page.locator('#btnAddPlan');
    const planRows = page.locator('#tPlan tbody tr[data-id]');
    const order = () => planRows.evaluateAll(rows => rows.map(item => item.dataset.id));
    const summary = () => page.locator('#summary').innerText();
    const submit = () => saveEntry(page, tap);
    await tap(planningTab);
    const before = await savedState(page);
    await tap(add);
    await formField(page, 'company').fill('未保存的待办');
    assert.deepEqual(await savedState(page), before);
    await withConfirmation(page, true, () => tap(page.locator('#cancelEntry')));
    assert.deepEqual(await order(), ['task']);
    assert.deepEqual(await savedState(page), before);

    await tap(add);
    const fields = { company: '章鱼设计', department: '平台开发', taskType: '跟进',
      taskDate: '4月15日', taskDue: '4月20日', taskNote: '联系招聘方确认安排' };
    for (const [name, value] of Object.entries(fields)) await formField(page, name).fill(value);
    await submit();
    const added = (await savedState(page)).plan.find(task => task.co === fields.company);
    assert.ok(added?.id);
    assert.deepEqual(await order(), ['task', added.id]);
    assert.match(await summary(), /2 项待办/);

    const edit = planRows.filter({ hasText: fields.company }).locator('.plan-edit');
    await tap(edit);
    for (const [name, value] of Object.entries(fields)) assert.equal(await formField(page, name).inputValue(), value);
    await formField(page, 'taskNote').fill('已收到安排');
    await submit();
    assert.deepEqual(await order(), ['task', added.id]);
    assert.equal((await savedState(page)).plan.find(task => task.id === added.id).expect, '已收到安排');

    const originalCompletion = page.locator('#tPlan tr[data-id=task] .plan-done');
    await tap(originalCompletion);
    assert.equal(await originalCompletion.getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await order(), [added.id, 'task']);
    assert.match(await summary(), /1 项待办 · 1 项已完成/);
    await tap(page.locator('#toast button'));
    assert.equal(await originalCompletion.getAttribute('aria-pressed'), 'false');
    assert.deepEqual(await order(), ['task', added.id]);
    await tap(originalCompletion);
    await page.reload();
    await tap(planningTab);
    assert.deepEqual(await order(), [added.id, 'task']);
    assert.equal(await originalCompletion.getAttribute('aria-pressed'), 'true');
    assert.match(await edit.innerText(), /已收到安排/);
  });
});
