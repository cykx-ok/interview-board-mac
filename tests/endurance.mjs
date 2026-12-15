import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, setupBrowser, savedState, noHorizontalOverflow } from './harness.mjs';

const withBoard=setupBrowser();
const minutes=Number(process.env.CAIYU_MINUTES || 60);
assert.ok(Number.isFinite(minutes) && minutes>0);
test('离线连续切换、修改待办和刷新恢复',async()=>{
  const start=performance.now();
  const widths=[320,360,375,390,412,430,768,820];
  let rounds=0;
  const failures=[];
  while(performance.now()-start<minutes*60000){
    const width=widths[rounds%widths.length];
    const height=[740,844,915][rounds%3];
    const seed=fixture({theme:rounds%3?'dark':'light',layout:['minimal','overview','detail'][Math.floor(rounds/8)%3]});
    const count=[1,12,50,100][rounds%4];
    seed.plan=Array.from({length:count},(_,index)=>({...seed.plan[0],id:`task${index}`,co:`工作室${index}`,due:`2026-04-${14+index%11}`}));
    try{
      await withBoard({viewport:{width,height},seed},async(page,tap)=>{
        await noHorizontalOverflow(page,width,['#tMain','#insights']);
        await tap(page.locator('#tabbar [data-cat=plan]'));
        await noHorizontalOverflow(page,width,['#tPlan','#taskTools']);
        await tap(page.locator('[data-task=week]'));
        assert.equal(await page.locator('#tPlan tr[data-id]').count(),seed.plan.filter(task=>task.due>='2026-04-15' && task.due<='2026-04-21').length);
        await tap(page.locator('[data-task=all]'));
        await tap(page.locator('#tPlan tr[data-id=task0] .plan-done'));
        await page.reload();
        const restored=await savedState(page);
        assert.equal(restored.plan.length,count);
        assert.equal(restored.plan.find(task=>task.id==='task0').done,true);
        assert.equal(restored.rows.length,seed.rows.length);
      });
    }catch(error){
      failures.push({rounds,width,height,error:String(error)});
      console.error(failures.at(-1));
      if(failures.length>=3) break;
    }
    rounds++;
    console.log(new Date().toISOString(),rounds,width,height,count,failures.length);
  }
  console.log('Elapsed seconds:',Math.floor((performance.now()-start)/1000));
  assert.deepEqual(failures,[]);
});
