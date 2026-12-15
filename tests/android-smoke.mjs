import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';

const serial = process.env.CAIYU_SERIAL;
assert.ok(serial?.startsWith('emulator-'), '指定专用测试模拟器：CAIYU_SERIAL=emulator-5554');
const packageId = 'com.kasa.caiyu.debug';
const activity = `${packageId}/com.kasa.caiyu.MainActivity`;
const adb = (...args) => execFileSync(process.env.ADB || 'adb', ['-s', serial, ...args], {
  timeout: 60_000, encoding: 'utf8',
}).trim();
const sleepTime = Number(process.env.CAIYU_SOAK_SECONDS || 0);
const checkBackup = process.env.CAIYU_BACKUP_ROUNDTRIP === '1';
const name = 'Caiyu QA ' + Date.now();

async function until(check, message, timeout = 30_000){
  const start = Date.now();
  while (Date.now() - start < timeout){
    try { if (await check()) return; } catch {}
    await wait(300);
  }
  throw new Error(message);
}

async function connect(){
  let target;
  let port;
  await until(async ()=>{
    const pid = adb('shell','pidof',packageId);
    if (!/^\d+$/.test(pid)) return false;
    if (port) adb('forward','--remove',`tcp:${port}`);
    port = adb('forward','tcp:0',`localabstract:webview_devtools_remote_${pid}`);
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`,{signal:AbortSignal.timeout(2000)})).json();
    target = pages.find(page=>page.url==='file:///android_asset/index.html');
    return !!target;
  },'Debug WebView 不可连接');
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{
    socket.addEventListener('open',resolve,{once:true});
    socket.addEventListener('error',reject,{once:true});
  });
  let sequence = 0;
  const pending = new Map();
  const errors = [];
  const dialogs = [];
  socket.addEventListener('message',({data})=>{
    const message = JSON.parse(data);
    if (message.method==='Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text);
    if (message.method==='Page.javascriptDialogOpening') dialogs.push(message.params);
    const command = pending.get(message.id);
    if (!command) return;
    pending.delete(message.id);
    clearTimeout(command.timer);
    if (message.error) command.reject(new Error(message.error.message));
    else command.resolve(message.result);
  });
  function send(method,params={}){
    return new Promise((resolve,reject)=>{
      const id = ++sequence;
      const timer = setTimeout(()=>{ pending.delete(id); reject(new Error(`CDP timed out: ${method}`)); },30_000);
      pending.set(id,{timer,resolve,reject});
      socket.send(JSON.stringify({id,method,params}));
    });
  }
  async function evaluate(expression){
    const result = await send('Runtime.evaluate',{expression,returnByValue:true});
    assert.ok(!result.exceptionDetails, result.exceptionDetails?.exception?.description);
    return result.result.value;
  }
  async function tap(selector,within){
    const point = await evaluate(`(()=>{
      const selector=${JSON.stringify(selector)};
      const root=${JSON.stringify(within || '')};
      const node=(root?document.querySelector(root):document).querySelector(selector);
      if(!node) throw new Error(selector);
      node.scrollIntoView({block:'nearest'});
      const r=node.getBoundingClientRect();
      const point={x:r.x+r.width/2,y:r.y+r.height/2};
      if(!node.contains(document.elementFromPoint(point.x,point.y))) throw new Error('Covered: '+selector);
      return point;
    })()`);
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
        await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        break;
      } catch (error) {
        if (attempt === 3) throw error;
        await wait(1200 * attempt);
      }
    }
    await wait(270);
  }
  await send('Runtime.enable');
  await send('Page.enable');
  await until(()=>evaluate(`document.readyState==='complete' && typeof state!=='undefined' && !!state`),'页面未完成初始化');
  return {evaluate,tap,send,errors,dialogs,close:()=>{ socket.close(); adb('forward','--remove',`tcp:${port}`); }};
}

const start = ()=>assert.match(adb('shell','am','start','-W','-n',activity),/Status: ok/);
const stored = `JSON.parse(localStorage.getItem(KEY))`;
const keyBack = ()=>adb('shell','input','keyevent','KEYCODE_BACK');
function taskIsForeground(){ return adb('shell','dumpsys','activity','activities').split('\n').some(line=>line.includes('topResumedActivity') && line.includes(packageId)); }
async function nativeButton(label){
  const dump = '/sdcard/caiyu-automation.xml';
  await until(()=>{
    adb('shell','uiautomator','dump',dump);
    const xml = adb('shell','cat',dump);
    const target = `text="${label.toLowerCase()}"`;
    const node = xml.split('<node').find(part=>part.toLowerCase().includes(target));
    const bounds = node?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);
    if (!bounds) return false;
    const [left,top,right,bottom] = bounds.slice(1).map(Number);
    adb('shell','input','tap',String(Math.round((left+right)/2)),String(Math.round((top+bottom)/2)));
    return true;
  },`未找到原生按钮：${label}`);
}

async function checkBackupRoundtrip(web, id){
  const filename = `Caiyu-QA-${Date.now()}.json`;
  const path = `/sdcard/Download/${filename}`;
  try {
    await web.evaluate(`caiyu.saveFile(${JSON.stringify(filename)}, 'application/json', JSON.stringify(state))`);
    await until(()=>adb('shell','dumpsys','activity','activities').includes('android.intent.action.CREATE_DOCUMENT'),'未打开备份保存器');
    await nativeButton('Save');
    await until(()=>taskIsForeground() && adb('shell','test','-s',path)==='', `备份未写入 Download：${filename}`);
    const backup = JSON.parse(adb('shell','cat',path));
    assert.equal(backup.rows.find(record=>record.id===id)?.note,'初始反馈');
    await web.evaluate(`state.rows.find(record=>record.id===${JSON.stringify(id)}).note='修改后的反馈'; render()`);
    await until(()=>web.evaluate(`${stored}.rows.find(record=>record.id===${JSON.stringify(id)}).note==='修改后的反馈'`),'更改未持久化');
    const dialogCount = web.dialogs.length;
    await web.tap('#btnRestoreJson');
    await until(()=>adb('shell','dumpsys','activity','activities').includes('android.intent.action.OPEN_DOCUMENT'),'未打开备份恢复选择器');
    await nativeButton(filename);
    await until(()=>web.dialogs.length>dialogCount,'没有显示恢复确认');
    await nativeButton('OK');
    await until(()=>web.evaluate(`${stored}.rows.find(record=>record.id===${JSON.stringify(id)}).note==='初始反馈'`),'备份未恢复或未持久化');
    console.log('PASS Android SAF：真实写入 JSON、原生选择备份、确认恢复并持久化');
  } finally { adb('shell','rm','-f',path); }
}

start();
let web = await connect();
let id;
let savedTheme;
try {
  const initial = await web.evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,rows:state.rows.length})');
  assert.equal(initial.scrollWidth,initial.width);
  await web.tap('#btnAdd');
  assert.equal(await web.evaluate('entryTitle.textContent'),'新增面试');
  await web.evaluate(`fields.company.value=${JSON.stringify(name)};fields.time.value='14:30-15:30';entryNotes.open=true;fields.note.value='初始反馈';entryForm.requestSubmit()`);
  id = await web.evaluate(`${stored}.rows.find(record=>record.co===${JSON.stringify(name)}).id`);
  assert.ok(id);
  const record = `#tMain tr[data-id="${id}"]`;
  await web.tap('.toggle-row',record);
  assert.equal(await web.evaluate('fields.time.value'),'14:30-15:30');
  await web.evaluate(`fields.note.value='应丢弃的修改'`);
  keyBack();
  await until(()=>web.dialogs.length===1,'Android 返回未弹出防丢失确认');
  await wait(1850);
  assert.ok(taskIsForeground(),'等待确认时不能退出 Activity');
  await nativeButton('CANCEL');
  assert.equal(await web.evaluate('composer.hidden'),false);
  await wait(600);
  keyBack();
  await until(()=>web.dialogs.length>=2,'第二次返回未弹出确认');
  await nativeButton('OK');
  await until(()=>web.evaluate('composer.hidden'),'确认放弃后，面试编辑没有关闭');
  assert.equal(await web.evaluate(`${stored}.rows.find(record=>record.id===${JSON.stringify(id)}).note`),'初始反馈');

  await web.tap('#btnThemeM');
  savedTheme = await web.evaluate(`${stored}.settings.theme`);
  await web.tap('#filterToggle');
  keyBack();
  await until(()=>web.evaluate('filters.hidden'),'Android 返回没有收起筛选');
  await web.tap('#btnSettingsM');
  await web.tap('#btnExportJson');
  await until(()=>adb('shell','dumpsys','activity','activities').includes('android.intent.action.CREATE_DOCUMENT'),'未打开系统文件保存器');
  keyBack();
  await until(taskIsForeground,'取消系统保存后未返回应用');
  if (checkBackup) {
    await checkBackupRoundtrip(web,id);
    await web.tap('#btnSettingsM');
  }
  keyBack();
  await until(()=>web.evaluate('!document.querySelector(".drawer.show")'),'返回未关闭设置');
  assert.deepEqual(web.errors,[]);
  console.log('PASS Android WebView：触摸录入、脏表单双向确认、系统返回、主题、原生文件保存器和取消');
} finally { web.close(); }

const deadline = Date.now() + sleepTime * 1000;
let cycles = 0;
do {
  if (cycles%4===0) adb('shell','am','force-stop',packageId);
  else adb('shell','input','keyevent','KEYCODE_HOME');
  start();
  web = await connect();
  try {
    assert.equal(await web.evaluate(`${stored}.rows.find(record=>record.id===${JSON.stringify(id)}).t`),'14:30-15:30');
    assert.equal(await web.evaluate(`${stored}.settings.theme`),savedTheme);
    for (const tab of ['plan','pending','pass','fail','']) await web.tap(`#tabbar [data-cat="${tab}"]`);
    assert.equal(await web.evaluate(`document.documentElement.scrollWidth`),await web.evaluate(`innerWidth`));
    assert.deepEqual(web.errors,[]);
  } finally { web.close(); }
  console.log(`PASS Android lifecycle #${++cycles} ${new Date().toISOString()}`);
  if (Date.now()<deadline) await wait(Math.min(30_000,deadline-Date.now()));
} while (Date.now()<deadline);

console.log(`Android lifecycle: ${cycles} cycles, target duration ${sleepTime}s`);
