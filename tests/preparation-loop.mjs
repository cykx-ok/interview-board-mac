import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixture, noHorizontalOverflow, saveEntry, savedState, setupBrowser } from './harness.mjs';

const withBoard=setupBrowser();
const cycles=Number(process.env.CAIYU_CYCLES || 1);
assert.ok(Number.isSafeInteger(cycles) && cycles>0);
const widths=[320,355,356,375,390,412,430,768,820];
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
