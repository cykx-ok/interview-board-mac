import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixture, noHorizontalOverflow, saveEntry, savedState, setupBrowser } from './harness.mjs';

const withBoard=setupBrowser();
const cycles=Number(process.env.CAIYU_CYCLES || 1);
assert.ok(Number.isSafeInteger(cycles) && cycles>0);
const widths=[320,355,356,375,390,412,430,768,820];
test('同一会话连续编辑并回退到上次备份，其他场次和待办不改变',async()=>{
  const edits=Number(process.env.CAIYU_EDITS || 10);
  assert.ok(Number.isSafeInteger(edits) && edits>=5);
  await withBoard({seed:fixture()},async(page,tap)=>{
    const others=data=>data.rows.filter(item=>item.id!=='morning');
    const original=await page.evaluate(()=>({rows:state.rows,plan:state.plan}));
    let snapshot;
    for(let iteration=1;iteration<=edits;iteration++){
      await tap(page.locator('#tMain tr[data-id=morning] .toggle-row'));
      await tap(page.locator('#entryReview summary'));
      const note=`第 ${iteration} 次：指标、样本与结果\n补充同期对照`;
      await page.locator('#entryReview [name=improve]').fill(note);
      await saveEntry(page,tap);
      const current=await savedState(page);
      assert.equal(current.rows.find(item=>item.id==='morning').improve,note);
      assert.deepEqual(others(current),others(original));
      assert.deepEqual(current.plan,original.plan);
      if(iteration%5===1) snapshot=current;
      if(iteration%5!==0) continue;
      const confirmation=page.waitForEvent('dialog',{timeout:5000}).then(async dialog=>{
        await dialog.accept();
        assert.equal(dialog.type(),'confirm');
      });
      await Promise.all([confirmation,page.evaluate(data=>importBackup(JSON.stringify(data)),snapshot)]);
      await page.reload();
      const restored=await savedState(page);
      assert.deepEqual(restored.rows,snapshot.rows);
      assert.deepEqual(restored.plan,snapshot.plan);
      console.log('edits',iteration,'restores',iteration/5);
    }
  });
});

test('竖屏输入后旋转到短横屏，草稿、勾选和保存操作保持可用',async()=>{
  for(const width of [320,375,390,412]){
    const height=width*2;
    await withBoard({seed:fixture(),viewport:{width,height}},async(page,tap)=>{
      await tap(page.locator('#tMain tr[data-id=morning] .toggle-row'));
      await tap(page.locator('#entryPrep summary'));
      const venue=page.locator('#entryPrep [name=venue]');
      await venue.fill('南楼 302');
      await tap(page.locator('#prepList label').last());
      await page.setViewportSize({width:height,height:width});
      await noHorizontalOverflow(page,height,['#entryForm','#entryPrep','#prepList']);
      assert.equal(await venue.inputValue(),'南楼 302');
      assert.equal(await page.locator('#prepList :checked').count(),1);
      await tap(page.locator('#entryReview summary'));
      await page.locator('#entryReview [name=improve]').fill('补充复盘数据');
      await saveEntry(page,tap);
      await page.setViewportSize({width,height});
      await page.reload();
      const record=(await savedState(page)).rows.find(item=>item.id==='morning');
      assert.equal(record.venue,'南楼 302');
      assert.equal(record.prep,'确认环境');
      assert.equal(record.improve,'补充复盘数据');
    });
  }
});

test('准备清单：跨断点、主题、布局和数据长度',async()=>{
  for(let index=0;index<cycles*widths.length;index++){
    const width=widths[index%widths.length];
    const theme=index%2?'light':'dark';
    const layout=['minimal','overview','detail'][Math.floor(index/widths.length)%3];
    const seed=fixture({theme,layout});
    const position=`远程研发 <角色> & ${'跨端'.repeat(10+index%100)}`;
    const record=seed.rows.find(item=>item.id==='morning');
    Object.assign(record,{position,prep:'读过岗位',gap:'如何评估改版？'});
    await withBoard({seed,viewport:{width,height:[640,740,844,915][index%4]}},async(page,tap)=>{
      await noHorizontalOverflow(page,width,['#tMain']);
      await tap(page.locator('#tMain tr[data-id=morning] .toggle-row'));
      assert.equal(await page.locator('#reviewCount').textContent(),'已记录 1/3');
      await tap(page.locator('#entryPrep summary'));
      await noHorizontalOverflow(page,width,['#entryPrep','#prepList','#togglePrep']);
      await tap(page.locator('#togglePrep'));
      assert.equal(await page.locator('#prepList :checked').count(),6);
      await tap(page.locator('#togglePrep'));
      assert.equal(await page.locator('#prepList :checked').count(),0);
      const selected=index%6;
      await tap(page.locator('#prepList label').nth(selected));
      const expected=await page.locator('#prepList input').nth(selected).inputValue();
      await saveEntry(page,tap);
      await page.reload();
      const updated=(await savedState(page)).rows.find(item=>item.id==='morning');
      assert.equal(updated.position,position);
      assert.equal(updated.prep,expected);
      await noHorizontalOverflow(page,width,['#tMain']);
    });
    console.log(new Date().toISOString(),index+1,width,theme,layout);
  }
});
