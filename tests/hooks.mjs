// Exercise the actual UI and both game loops without graphics, audio or network.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const events=[],nodes=new Map(),storage=new Map();
const noop=()=>{};
const listeners=new Map();
const listen=(name,fn)=>listeners.set(name,fn);
const stats=Object.fromEntries(['play','room','active','death','win','end']
  .map(name=>[name,(...args)=>events.push([name,...args])]));
const context=vm.createContext({
  structuredClone,matchMedia:()=>({matches:false}),performance:{now:()=>0},
  requestAnimationFrame:noop,window:{addEventListener:listen},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  document:{
    addEventListener:listen,documentElement:{},body:{classList:{toggle:noop}},
    querySelectorAll:()=>[],getElementById:id=>{
      if(!nodes.has(id))nodes.set(id,{style:{},setAttribute:noop,querySelectorAll:()=>[]});
      return nodes.get(id);
    }
  },
  drawWorld:noop,dust:noop,KPaint:{draw:noop},Instruments:{ids:[],showcase:noop},
  sound:new Proxy({},{get:()=>noop}),
  VesperStats:stats
});
const run=code=>vm.runInContext(code,context);
for(const file of ['world','route','kronox','k-ui','ui'])
  run(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'));
function check(code,...expected){
  run(code);
  assert.deepEqual(events.splice(0),expected,code);
}
run('function tick(n=1){while(n--)frame(last+10)}');
check("action('knew');action('training');tick();exitToMenu();action('knew')");
check("action('level1');tick(4)",['play','kronox',1]);
check("expedition.enter(129,46);tick(2);expedition.enter(1,954);tick()",['room',129],['room',1]);
check("pauseIfNeeded();action('guide');action('back');tick(2)",['active',false]);
check("action('resume');tick(3)",['active',true]);
check("expedition.lose();tick(5)",['death'],['active',false]);
check("expedition.select(0);tick(2)",['end'],['play','kronox',1]);
check("storeLocal('kronox.3',{...expedition.run,at:6});action('pause');action('restoreK');tick()",
  ['active',false],['end'],['play','kronox',6]);
check("expedition.enter(128,500);expedition.flag('arod');expedition.throne();tick(4)",
  ['room',128],['win'],['active',false]);
check("expedition.select(0);tick(2)",['end']);

check("action('arcade');action('new');tick(2)");
check("action('deploy');tick(2)",['play','arcade',1]);
check("world.p.inv=0;hurt(50);tick(110)",['death'],['active',false],['active',true]);
check("action('pause');action('again');tick()",['active',false],['active',true]);
check("world.gates=[];world.p.x=world.map.end-80;tick(4)",['active',false]);
check("action('deploy');tick()",['room',2],['active',true]);
check("action('guide');action('back');tick()",['active',false],['active',true]);
check("exitToMenu();action('arcade');action('continue');tick()",['end'],['play','arcade',2]);
check("world.gates=[];world.p.x=world.map.end-80;tick();action('deploy');tick()",['active',false],['room',3],['active',true]);
check("world.boss=world.units.find(u=>u.kind==='boss');hit(world.boss,1000);tick(230)",
  ['win'],['active',false]);
check("action('home');tick()",['end']);
// Offline and unavailable analytics must both leave gameplay responsive.
for(const api of [undefined,{play(){throw new Error('offline')}}]){
  context.VesperStats=api;
  check("action('level3');tick();action('pause');action('resume');tick()");
  assert.equal(run("state==='kronox'&&!modal&&expedition.time>0"),true);
  check('exitToMenu()');
}
// Keep each image batch pending until the simulated network finishes.
// A cancelled launch must not supersede a later selection.
context.VesperStats=stats;
let writes=0;
context.localStorage.setItem=(k,v)=>{writes++;storage.set(k,v)};
const loads=[];
context.GameArt={
  count:()=>0,total:18,listen:noop,
  warm:mode=>new Promise(resolve=>loads.push({mode,resolve}))
};
function pendingLaunch(command,mode){
  check("action('"+command+"');tick(2)");
  assert.equal(run('modal'),'loading');
  const job=loads.shift();
  assert.equal(job.mode,mode);
  return job.resolve;
}
async function finishLoad(resolve,ok){
  resolve(ok);
  await new Promise(done=>setImmediate(done));
}
const hidden=pendingLaunch('training','kronox');
context.document.hidden=true;
listeners.get('visibilitychange')();
context.document.hidden=false;
listeners.get('visibilitychange')();
await finishLoad(hidden,true);
check('tick()');
assert.equal(run("state==='home'&&!modal"),true);
const blurred=pendingLaunch('level1','kronox');
listeners.get('blur')();
check('tick()');
assert.equal(run('modal'),'');
const cancelled=pendingLaunch('training','kronox');
await finishLoad(blurred,true);
check('tick()');
assert.equal(run('modal'),'loading');
check("action('back');tick()");
await finishLoad(cancelled,true);
check('tick()');
assert.equal(run("state==='home'&&!modal"),true);

check("action('arcade');action('new');tick()");
loads.shift().resolve(false); // A failed prefetch should allow a fresh attempt.
const failed=pendingLaunch('deploy','arcade');
await finishLoad(failed,false);
check('tick()');
assert.equal(run("modal==='loading'&&waiting.failed&&state==='intro'"),true);
const retry=pendingLaunch('retry-art','arcade');
assert.equal(writes,0);
await finishLoad(retry,true);
check('tick()',['play','arcade',1]);
assert.equal(run("state==='play'&&!modal"),true);
assert.equal(writes,1);
check('exitToMenu()',['end']);
console.log('Vesper Relay gameplay hooks passed');
