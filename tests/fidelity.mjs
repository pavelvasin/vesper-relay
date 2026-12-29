// Isolated mechanics tests use fixtures. The full route is played in kronox.mjs.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const name of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+name+'.js',import.meta.url),'utf8'),ctx);
const [Game,atlas,flow,gear]=vm.runInContext('[Kronox,Atlas,airState,Object.keys(KYO).map(Number)]',ctx);
const load=(id,x=atlas[id].x,form=1,full=true)=>{
  const g=new Game();if(full)g.run.gear=[...gear];
  g.p.form=form;g.enter(id,x);g.edgeWait=0;return g
};
const tap=(g,key)=>{g.key(key,true);g.key(key,false)};
const run=(g,n)=>{while(n-->0)g.update(1/120)};
for(let i=1;i<=130;i++){
  assert.equal(atlas[i].id,i);
  for(const exit of ['left','right','up','down'])if(atlas[i][exit])assert(atlas[atlas[i][exit]]);
  const g=load(i,70);run(g,80);
  for(const e of g.foes)assert([e.x,e.y,e.hp,e.rank].every(Number.isFinite))
}
for(const [n,id] of [72,68,30,50,64,53].entries()){
  const g=load(29);g.flag('trap');g.flag('underworld');
  while(g.run.floor!==n-1)tap(g,g.run.floor<n-1?'up':'down');
  g.exit(1);assert.equal(g.room.id,id);
  g.foes=[];g.pack=[];g.edgeWait=0;g.exit(-1);assert.equal(g.room.id,29);assert.equal(g.run.floor,n-1)
}
const lift=load(29);tap(lift,'down');tap(lift,'down');assert.equal(lift.run.floor,0);
lift.exit(1);assert.equal(lift.room.id,29);assert.match(lift.message,/POL4/);
for(const [id,floor,expected] of [[46,0,1],[53,2,4],[80,-1,-1],[124,-1,-1]]){
  const old=load(id).run;delete old.revision;old.at=id;old.floor=floor;old.done=['boots'];old.pressure=4;
  if(id===124)old.done.push('pressure');
  const g=new Game(1,old);assert.equal(g.run.pressure,id===124?137:98);assert.equal(g.run.floor,expected);
  if(id===46||id===53)assert(!g.done('boots'));
  assert.equal(old.pressure,4)
}
const dirs=['nw','up','ne','left','right','sw','down','se'];
const commands=[
  ['jupiter','jump','cable','axe','punch','fork','change','use'],
  ['hypno','flame','scout','tail','bite','shield','change','tail'],
  ['cannon','cannon','cannon','cannon','cannon','torpedo','change','radar']
];
for(const facing of [-1,1])for(const full of [false,true])for(let form=1;form<=3;form++){
  for(const [i,dir] of dirs.entries()){
    const key=dirs[facing===1?i:[2,1,0,4,3,7,6,5][i]];
    const expect=commands[form-1][i];
    const g=load(expect==='use'?6:15,expect==='use'?500:128,form,full);g.p.dir=facing;
    g.key('shift',true);tap(g,key);g.key('shift',false);
    const result=g.drone?'scout':g.radarUntil?'radar':g.run.at===6?'use':g.p.form!==form?'change':g.lastAction;
    const needsGear=['axe','jupiter','cable','scout','shield','hypno','torpedo','radar'].includes(expect);
    assert.equal(result,!full&&needsGear?'':expect,[form,facing,full,key].join('/'))
  }
}
let lethal=0;const safeOpen=[];
for(let n=0;n<256;n++){
  const g=load(90,322);g.run.pressure=n^1;
  tap(g,'use');g.select(0);assert.equal(g.run.pressure,n);
  const {raised,rupture}=flow(n);
  assert.equal(!g.p.hp,rupture);
  if(rupture){lethal++;continue}
  if(raised)safeOpen.push(n);
  g.p.form=3;g.enter(91,150);g.key('right',true);run(g,670);assert.equal(g.room.id,raised?106:91)
}
assert.equal(lethal,104);assert.deepEqual(safeOpen,[137]);
for(const [bit,id] of [90,90,95,96,99,100,104,105].entries()){
  const g=load(id,atlas[id].pair?.[bit]??atlas[id].x);g.run.pressure=0;tap(g,'use');g.select(0);
  assert.equal(g.run.pressure,1<<bit)
}
for(const form of [1,2,3]){
  const g=load(90,310,form);g.run.pressure=137;g.enter(91,155);g.key('right',true);run(g,640);
  assert.equal(g.room.id,form===3?106:91)
}
for(const [id,kind] of [[81,'cannon'],[79,'cannon'],[71,'torpedo'],[116,'jupiter'],[118,'torpedo'],[122,'axe'],[125,'hypno']]){
  const g=load(id,113);const e=g.foes[0],hp=e.hp;g.strike(e,kind,99);assert.equal(e.hp,hp)
}
{
  const g=load(115,250);g.action('axe');run(g,82);
  assert.equal(g.foes[0].action,'axe');g.change(3);run(g,125);assert.equal(g.foes[0].form,1);run(g,35);assert.equal(g.foes[0].form,3)
}
{
  const g=load(71,878,2);tap(g,'scout');assert(!g.drone);tap(g,'shield');run(g,40);tap(g,'scout');assert(g.drone?.task);
  tap(g,'attack');assert(!g.done('stomach'))
}
{
  const g=load(112);g.interact();g.select(g.notes[0]);g.select((g.notes[1]+1)%7);
  assert(!g.done('piano'));assert.match(g.menu.copy,/○○○○○/);
  for(const n of g.notes)g.select(n);assert(g.done('piano'))
}
{
  const g=load(67);g.interact();for(let i=0;i<6;i++)g.select(0);assert(!g.done('exam'));
  const h=load(70);h.interact();assert(!h.menu);h.flag('exam');h.interact();h.select(3);assert(!h.done('trap'))
}
{
  const g=load(126);g.interact();const m=g.mode;g.answer('wrong');assert(m.remain<6);
  g.interact();assert.equal(g.mode,m);run(g,610);assert(g.p.hp<100);assert(!g.done('arod'))
}
console.log('Kronox regression suite passed · 130 rooms · 96 command cases · 256 valve states · lift, saves, combat and puzzle failures');
