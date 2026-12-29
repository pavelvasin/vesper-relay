// Runtime-only checks. No DOS fixtures are required.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,X,Z]=vm.runInContext('[Kronox,KX,KZ]',ctx);
function start(id,x){
  const g=new Game(1,null,123);
  g.p.form=3;g.enter(id,X(x));g.run.seed=123;
  return g
}
function frame(g,n){
  while(g.age<n*.06-1e-7)g.update(1/120)
}
function shoot(g,key){
  frame(g,17);
  g.key('shift',true);g.key(key,true);
  g.key(key,false);g.key('shift',false)
}
// Entry from the left. At frame 18 the gun is aimed right.
// Each row gives screen, nest, first and last vertical firing position, impact frame.
for(const [id,index,lo,hi,impact] of [[8,0,235,252,25],[9,0,6,17,26],[9,1,107,124,26],
  [9,2,198,209,26],[9,3,290,307,25]]){
  for(const x of [lo-1,lo,hi,hi+1]){
    const g=start(id,x),t=g.targets[index],hp=t.hp;
    const hit=x>=lo&&x<=hi;
    assert.equal(g.tankAim(t),hit);
    shoot(g,'up');frame(g,impact-1);assert.equal(t.hp,hp);
    frame(g,impact);assert.equal(t.hp,hp-Number(hit));
    frame(g,impact+4);assert.equal(t.hp,hp-Number(hit))
  }
}
// A pivot takes eight frames. The leftmost nest can also be hit with a
// projectile already leaving the screen on the next drawing frame.
for(const [id,index,x,key,n] of [[8,0,208,'ne',24],[8,0,261,'nw',32],
  [9,0,41,'nw',33],[9,1,166,'nw',34],[9,2,154,'ne',25],[9,3,253,'ne',25]]){
  const g=start(id,x),t=g.targets[index],hp=t.hp;
  shoot(g,key);frame(g,n-1);assert.equal(t.hp,hp);
  frame(g,n);assert.equal(t.hp,hp-1)
}
{
  const g=start(8,200);
  shoot(g,'ne');frame(g,30);
  assert(g.swarm.blockedAt);assert.equal(g.targets[0].hp,2);
  assert.equal(g.foes[0].type,'Buzzy');assert(!g.foes[0].disperse)
}
console.log('Tank • vertical bounds, diagonal fire, pivot, interception and impact frames')
// Without releasing Shift or changing position, two complete dives.
// Each impact interrupts movement, consumes a roll and costs a single HP.
{
  const g=start(4,120);
  frame(g,19);g.key('shift',true);g.key('nw',true);
  for(const [n,hp,score] of [[48,4,0],[49,3,0],[55,2,0],[60,1,0],[66,0,0],
    [70,0,10],[72,4,10],[115,3,10],[121,2,10],[127,1,10],[132,0,10],[136,0,20]]){
    frame(g,n);
    assert.equal(g.foes[0]?.hp,hp,'Gromlo HP at frame '+n);
    assert.equal(g.run.score,score,'Score at frame '+n)
  }
  frame(g,138);
  assert(g.run.cleared.includes(4))
}
console.log('Tank • Gromlo flight, damage, second emergence and score through frame 138')
