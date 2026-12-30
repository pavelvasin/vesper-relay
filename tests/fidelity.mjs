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
  const g=load(29);g.flag('stomach');g.flag('underworld');
  while(g.run.floor!==n-1)tap(g,g.run.floor<n-1?'up':'down');
  g.exit(1);assert.equal(g.room.id,id);
  g.foes=[];g.pack=[];g.edgeWait=0;g.exit(-1);assert.equal(g.room.id,29);assert.equal(g.run.floor,n-1)
}
const lift=load(29);tap(lift,'down');tap(lift,'down');assert.equal(lift.run.floor,0);
run(lift,12000);assert.equal(lift.patrol(),1);
lift.run.patrolLevel=0;lift.exit(1);assert.equal(lift.room.id,68);
assert(lift.intercept);assert.equal(lift.foes[0].type,'POL4');
run(lift,47);lift.exit(-1);assert.equal(lift.room.id,68);assert.match(lift.message,/POL4/);
for(let mask=0;mask<16;mask++){
  const g=load(61);g.interact();
  for(let i=0;i<4;i++)if(Boolean(mask&(1<<i))!==g.run.systems[i])g.select(i);
  assert(!g.run.systems[1]);g.select(4);
  for(let i=0;i<4;i++)assert.equal(g.run.systems[i],Boolean(mask&(1<<i)));
  g.enter(29,500);g.run.floor=0;g.edgeWait=0;g.exit(-1);
  assert.equal(g.room.id,mask&2?71:29)
}
for(const [id,floor,expected] of [[46,0,1],[53,2,4],[80,-1,-1],[124,-1,-1]]){
  const old=load(id).run;delete old.revision;old.at=id;old.floor=floor;old.done=['boots'];old.pressure=4;
  if(id===124)old.done.push('pressure');
  const g=new Game(1,old);assert.equal(g.run.pressure,id===124?137:98);assert.equal(g.run.floor,expected);
  if(id===46||id===53)assert(!g.done('boots'));
  assert.equal(old.pressure,4)
}
const dirs=['nw','up','ne','left','right','sw','down','se'];
const commands=[
  ['cable','jump','jupiter','punch','axe','use','change','fork'],
  ['scout','flame','hypno','tail','bite','tail','change','shield'],
  ['cannon','cannon','cannon','cannon','cannon','radar','change','torpedo']
];
for(const facing of [-1,1])for(const full of [false,true])for(let form=1;form<=3;form++){
  for(const [i,dir] of dirs.entries()){
    const flip=[2,1,0,4,3,7,6,5];
    const key=dirs[(facing<0)!==full?flip[i]:i];
    const expect=commands[form-1][i];
    const g=load(expect==='use'?6:58,expect==='use'?500:128,form,full);g.p.dir=facing;
    g.key('shift',true);tap(g,key);g.key('shift',false);
    if(expect==='use')run(g,180);
    if(expect==='change'){
      // The skyport polls the queued form at DOS frame 4 (240 ms).
      run(g,28);assert.equal(g.p.form,form);
      run(g,1);assert.equal(g.p.form,form%3+1)
    }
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
  g.p.form=3;g.enter(91,150);g.key('left',true);run(g,1050);assert.equal(g.room.id,raised?106:91)
}
assert.equal(lethal,104);assert.deepEqual(safeOpen,[137]);
for(const [bit,id] of [90,90,95,96,99,100,104,105].entries()){
  const g=load(id,atlas[id].pair?.[bit]??atlas[id].x);g.run.pressure=0;tap(g,'use');g.select(0);
  assert.equal(g.run.pressure,1<<bit)
}
for(const form of [1,2,3]){
  const g=load(90,310,form);g.run.pressure=137;g.enter(91,155);g.key('left',true);run(g,1030);
  assert.equal(g.room.id,form===3?106:91)
}
for(const [id,kind] of [[81,'cannon'],[79,'cannon'],[71,'torpedo'],[116,'jupiter'],[118,'torpedo'],[122,'axe'],[125,'hypno']]){
  const g=load(id,113);const e=g.foes[0],hp=e.hp;g.strike(e,kind,99);assert.equal(e.hp,hp)
}
{
  for(const [invert,key,hp,cleared] of [[true,'sw',100,true],[true,'se',0,false],[false,'se',0,true]]){
    const g=load(115,250);const e=g.foes[0];
    if(!invert)g.run.gear=g.run.gear.filter(k=>k!==41);
    tap(g,'attack');run(g,745);assert(!e.online);run(g,7);assert(e.online);
    const advance=invert?'left':'right';g.key(advance,true);run(g,21);g.key(advance,false);assert.equal(e.x+g.p.x,1000);
    g.change(3);assert.equal(e.form,3);run(g,32);
    g.key('shift',true);tap(g,key);g.key('shift',false);
    run(g,48);assert.equal(g.shots.length,0);
    run(g,180);assert.equal(g.p.hp,hp);assert.equal(g.run.cleared.includes(115),cleared)
  }
}
{
  const bare=load(71,878,2);tap(bare,'scout');assert(bare.drone?.task);
  const g=load(71,878,2);tap(g,'shield');run(g,40);tap(g,'scout');assert(g.drone?.task);
  tap(g,'attack');assert(!g.done('stomach'))
}
{
  const g=load(112);g.interact();run(g,119);assert.equal(g.notes.length,5);g.select(g.notes[0]);g.select((g.notes[1]+1)%7);
  assert(!g.done('piano'));assert.match(g.menu.copy,/○○○○○/);
  for(const n of g.notes)g.select(n);assert(g.done('piano'))
}
{
  const g=load(67);g.interact();for(let i=0;i<6;i++)g.select(0);assert(!g.done('exam'));
  const h=load(70);h.interact();assert(!h.menu);h.flag('exam');h.interact();assert(!h.menu);
  h.flag('stomach');h.interact();h.select(0);assert(h.done('underworld'))
}
{
  // Vertical drift changes when the shot bursts the bubble. Z99 takes six more frames to drop.
  for(const [seed,burst] of [[0,16],[5,17]]){
    const g=load(126,500,3,false);g.run.seed=seed;
    g.key('shift',true);tap(g,'up');g.key('shift',false);
    const step=frame=>Math.ceil(frame*.06*120);
    run(g,step(burst)-1);assert(!g.bubble.fall);
    run(g,1);assert.equal(g.bubble.fall,burst);
    run(g,step(burst+6)-step(burst)-1);assert(!g.has(99));assert(g.bubble);
    run(g,1);assert.equal(g.rolls.frame,burst+6);assert(g.has(99));assert(!g.bubble)
  }
  for(const turbo of [false,true]){
    const h=load(128,70,1,turbo),m=h.mode;assert.equal(new Set(m.order).size,13);
    assert.equal(m.remain,28*.06*(turbo?4:1));h.interact();assert.equal(h.mode,m);
    run(h,Math.floor(120*(m.pause+m.remain)) - 1);assert(m.remain>0);
    run(h,12);assert(h.shots.some(b=>b.execution));run(h,180);assert.equal(h.p.hp,0);assert(!h.done('arod'))
  }
}
{
  const frames=(id,n,x=100,draws=[])=>{
    const g=load(id,x),e=g.foes[0],shots=[],open=[],closed=[],phased=[],hits=[];
    g.patrolRandom=()=>0;g.nextRandom=limit=>{
      const value=draws.shift()??limit-1;assert(value>=0&&value<limit);return value
    };
    let j=0;g.damage=amount=>hits.push([j,amount]);
    for(;j<=n;j++){
      e.clock=j*.06;const k=g.shots.length;g.bossStep(e);g.bossStep(e);
      if(g.shots.length>k)shots.push(j);
      if(e.open)open.push(j);if(e.closed)closed.push(j);if(e.phased)phased.push(j)
    }
    return {shots,open,closed,phased,hits,bullets:g.shots}
  };
  const span=(first,count)=>Array.from({length:count},(_,i)=>first+i);
  assert.deepEqual(frames(81,45,100,[4,2,0]).shots,[13,34]);
  assert.deepEqual(frames(94,20,447,[0]).hits,[[16,20]]);
  assert.deepEqual(frames(94,18,566,[1,0]).hits,[[10,1]]);
  assert.deepEqual(frames(113,22,325,[0,0]).hits,[[12,1],[18,1]]);
  assert.deepEqual(frames(116,50,100,[1,1,4]).shots,[6,9,12,15,30,33,36,39,42,45,48]);
  assert.deepEqual(frames(116,50,325,[1,7]).shots,[6,9,12,15,50]);
  const guns=frames(118,20,100,[0,0,1,2,3]);
  assert.deepEqual(guns.closed,span(8,9));
  assert.deepEqual(Array.from(guns.bullets,b=>[b.x,b.y,b.hit]),[[650,436-2.2*54,5],[193*3.125,436-2.2*33,5]]);
  assert.deepEqual(frames(118,20,425,[1,1,1,0]).hits,[[16,4],[18,4]]);
  assert.deepEqual(frames(118,20,510,[1,1,0]).hits,[[14,3]]);
  assert.equal(frames(119,80).open.length,0);
  const close=frames(119,70,325,[1,9,1,6,0,1,8,5,0,1]);
  assert.deepEqual(close.open,[...span(14,24),...span(44,24)]);
  assert.deepEqual(close.hits,[[36,3],[66,3]]);
  const feint=frames(119,22,325,[0,0]);
  assert.deepEqual(feint.open,[]);assert.deepEqual(feint.hits,[[18,3]]);
  assert.deepEqual(frames(121,39,100,[17,8,178,14,0]).phased,[...span(0,14),...span(34,6)]);
  assert.deepEqual(frames(121,24,100,[2,0,6,17,2,0]).hits,[[16,3]]);
  assert.deepEqual(frames(122,41).shots,[10,20,30,40]);
  const skudar=frames(125,56,100,[3,0,2,3,3,0]);
  assert.deepEqual(skudar.shots,[9,27,54]);assert.equal(skudar.bullets[0].hit,101);
  assert.deepEqual(frames(125,195,500,[3,0,1,0]).shots,[9,75,192]);
  const unsafe=load(125,100);run(unsafe,180);assert.equal(unsafe.p.hp,0);
  const guarded=load(125,100,2);tap(guarded,'shield');run(guarded,180);assert.equal(guarded.p.hp,100);
  assert.deepEqual(frames(71,56).shots,[13,34,55]);
  for(const id of [74,107]){
    const g=load(id,76,2);g.run.gear=g.run.gear.filter(k=>k!==g.room.item);tap(g,'scout');
    assert.equal(!!g.drone,id===74);
    if(id===74){tap(g,'scout');assert(!g.has(7)&&!g.drone)}
  }
  const a=load(106,130,2);tap(a,'scout');a.key('right',true);run(a,270);assert(a.drone.x<540&&!a.done('blind'));
  const b=load(7,500);run(b,3);assert.equal(b.p.hp,0)

}
console.log('Kronox regression suite passed · 130 rooms · 96 command cases · 256 valve states · 16 panel states, patrol, scout, mirror, timing, saves and puzzle failures');
