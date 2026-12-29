// Player controls for the tar crossing, city mechanisms and shaft.
// Each fixture starts in a room. Retries use the same pilot and random stream.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(x,l,h)=>Math.min(h,Math.max(l,x))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,X,Z]=vm.runInContext('[Kronox,KX,KZ]',ctx);

function load(id,x,form=1,seed=188){
  const g=new Game(1,null,seed),p=g.p;
  g.run.gear=id>=25?[1,2,3,8]:[1,2,8];
  p.form=form;g.enter(id,X(x));g.rolls.arriving=true;
  function until(check){
    for(let i=0;i<4800;i++){
      if(check())return;
      g.update(1/120);
      assert(p.hp>0,'Pilot lost in '+g.room.id)
    }
    assert.fail('Stuck in '+g.room.id+' at '+p.x/X(1)+' waiting for '+check)
  }
  const tap=k=>{g.key(k,true);g.key(k,false)};
  const press=(key,check)=>{g.key(key,true);until(check);g.key(key,false)};
  const chord=k=>{g.key('shift',true);tap(k);g.key('shift',false)};
  const frame=n=>until(()=>g.rolls.frame>=n);
  const advance=n=>frame(g.rolls.frame+n);
  const ready=()=>until(()=>!p.morph&&!p.lock&&!p.stun&&!p.air&&!g.rolls.strides);
  return {g,p,until,tap,press,chord,frame,advance,ready}
}

// The maximum jump from the lowest part of 021 lands at x=167.
// One column farther and the high bank blocks takeoff.
for(const x of [39,40,90,126,164]){
  const {g,p,tap,frame,advance}=load(21,x);
  frame(8);assert.equal(p.y,Z(5));tap('jump');assert.equal(p.air,x===39);
  advance(14);assert.equal(p.x,X(x===39?167:x));assert.equal(p.y,Z(5));
  tap('cable');assert(!p.swing);assert(!g.rolls.riding)
}

for(const seed of [0,1,17,53,124,188,65535])for(const ride of [false,true]){
  const {g,p,press,until,tap,advance,ready}=load(20,6,1,seed);
  function board(){
    press('right',()=>p.x>=X(77));
    const e=g.foes[0];
    until(()=>!g.rolls.strides&&e.dir===-1&&e.x-p.x>=X(150)&&e.x-p.x<=X(157));
    tap('jump');until(()=>g.room.id===21);
    assert(g.rolls.riding);assert.equal(p.y,Z(29))
  }
  if(ride){
    board();until(()=>!g.rolls.riding&&p.y===Z(5))
  }else{
    press('right',()=>g.room.id===21);
    assert(!g.rolls.riding);
    press('right',()=>p.x>=X(158))
  }
  advance(12);assert.equal(g.room.id,21);assert.equal(p.y,Z(5));assert(p.x<X(175));
  tap('jump');assert(!p.air);tap('cable');assert(!p.swing);

  // Backtrack to dry ground and mount again without reloading.
  press('left',()=>g.room.id===20);press('left',()=>p.x<=X(196));
  tap('jump');until(()=>!p.air&&p.x<X(120));ready();
  assert.equal(p.y,Z(25));board();
  until(()=>p.x>=X(125));tap('jump');until(()=>!p.air);
  assert.equal(p.y,Z(62));press('right',()=>g.room.id===22)
}

{
  const {g,p,tap,advance,until}=load(28,159);
  const random=g.nextRandom.bind(g);let bursts=0;
  g.nextRandom=k=>{if(k===900)bursts++;return random(k)};
  until(()=>g.menu?.kind==='wx');advance(8);
  tap('right');tap('right');tap('shift');
  assert.equal(g.menu.confirm,21);assert(!g.has(21));
  tap('shift');advance(36);assert.equal(bursts,0);
  advance(24);assert(g.has(21));assert.equal(bursts,24);
  assert.equal(g.menu.cursor,0);tap('shift');tap('shift');advance(60);
  assert(g.has(41));assert.equal(bursts,48);assert.equal(g.run.score,0);
  tap('left');tap('shift');assert(!g.menu);advance(10);
  g.key('left',true);advance(8);g.key('left',false);
  assert(p.x>X(159),'Z41 reverses movement after disconnecting')
}

{
  const {g,p,press,tap,frame,advance,ready}=load(29,94);
  frame(4);press('right',()=>p.x>=X(142));ready();
  assert.equal(p.x,X(158));tap('down');assert.equal(g.run.floor,0);
  g.key('right',true);advance(16);assert.equal(p.x,X(158));g.key('right',false);
  press('right',()=>g.room.id!==29);assert.equal(g.room.id,68);
  press('left',()=>g.room.id!==68);assert.equal(g.room.id,29);
  frame(4);assert.equal(p.x,X(226));assert.equal(g.run.floor,0)
}

{
  const {g,p,press,until}=load(30,30);
  assert.deepEqual(Array.from(g.presses,h=>h.col),[195,286]);
  press('right',()=>p.x>=X(78));
  g.key('shift',true);g.key('up',true);until(()=>g.room.id===31);
  assert.deepEqual(Array.from(g.presses,h=>h.col),[50,134,207,294]);
  until(()=>g.room.id===32);g.key('up',false);g.key('shift',false);
  assert.equal(p.hp,94);assert.equal(p.x,X(25))
}

for(const armed of [false,true]){
  const {g,p,frame,chord}=load(32,185,3);
  frame(10);
  if(armed)chord('se');
  frame(108);
  assert.equal(g.rolls.airlockHits||0,Number(armed));
  assert.equal(p.hp,armed?100:94)
}

{
  const {g,p,tap,chord,frame,ready,until}=load(33,162);
  frame(8);
  for(const key of ['use','up','cable']){
    tap(key);assert(!g.done('latch'));assert(!p.swing);assert.equal(g.room.id,33)
  }
  tap('3');ready();chord('up');assert(!g.done('latch'));
  until(()=>g.done('latch'));ready();
  tap('1');ready();tap('cable');assert(p.swing?.shaft);
  until(()=>g.room.id===34);assert(g.rolls.shaft);frame(81);
  assert.equal(p.x,X(102));assert.equal(p.y,Z(61));assert(!p.swing)
}
console.log('Tar retries, WX01, lift, presses, airlock and locked shaft verified.');
