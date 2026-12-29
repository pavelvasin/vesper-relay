// Native controls and measured collision limits, no DOS assets or emulator.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:(_,fallback)=>fallback,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,X,rooms]=vm.runInContext('[Kronox,KX,Atlas]',ctx);
const start=(x,seed=123)=>{
  const g=new Game(1,null,seed);g.p.form=2;g.enter(2,X(x));
  g.p.dir=x<249?1:-1;return g
};
for(const [id,waves] of [[2,'x'],[3,'xxx'],[4,'ll'],[5,'xxlx'],[16,'xlx'],[17,'lxxllx'],[18,'e']]){
  assert.equal(rooms[id].foes.map(name=>({Gromx:'x',Gromlo:'l',Gromalin:'e'})[name]).join(''),waves)
}
const g=start(32),e=g.foes[0];
for(let i=0;i<1200;i++)g.update(1/120);
assert.equal(e.buried,true,'waiting above the burrow');
g.key('right',true);
for(let i=0;i<650&&g.p.x<X(170);i++)g.update(1/120);
g.key('right',false);
for(let i=0;i<400&&e.buried;i++)g.update(1/120);
assert.equal(e.buried,false,'descending triggers the emergence');
assert.equal(e.hp,6);
assert.equal(e.dir,-1);
const aim=g.gromAim(e);
assert.deepEqual([aim.min,aim.max,aim.frames,aim.period],[X(52),X(85),8,12]);
for(const distance of [51,52,85,86]){
  g.p.x=e.x-X(distance);assert.equal(g.gromAim(e).inRange,distance>=52&&distance<=85)
}
g.p.x=e.x-X(60);
for(const kind of ['flame','axe','fork'])assert.equal(g.gromAim(e,kind).inRange,false,kind);
g.strike(e,'cannon',10);assert.equal(e.hp,6);
g.strike(e,'tail',10);assert.equal(e.hp,4);
g.strike(e,'bite',10);assert.equal(e.hp,0);
while(g.rolls.frame<e.defeat+3)g.update(1/120);
assert.equal(g.run.score,20);
let count=0;
for(const seed of [12,123,4567,99,0])for(let x=120;x<=314;x++){
  const game=start(x,seed);game.key('attack',true);
  for(let frame=0;game.foes.length&&game.p.hp&&frame<1200;frame++)game.update(1/120);
  assert.ok(game.p.hp>0&&!game.foes.length&&game.run.score===20,'002 x='+x+' seed='+seed);
  count++
}
console.log('Gromx • 7 wave layouts, emergence, bite limits, armor, damage and',count,'held-bite starts');
