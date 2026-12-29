// Native controls and measured collision limits, no DOS assets or emulator.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:(_,fallback)=>fallback,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,X,rooms]=vm.runInContext('[Kronox,KX,Atlas]',ctx);
// Room-entry fixtures with a stationary Cyborg. The enemy can knock it back.
// Columns are frame, enemy X, altitude, remaining player HP, random state.
for(const [id,checks] of [
  [4,[[7,7,162,100,646],[41,58,111,100,60851],[75,58,63,100,63555],
      [81,61,60,96,62814],[95,70,51,92,26003],[111,82,51,88,20302],
      [131,94,63,84,25235],[151,100,87,80,45539],[165,103,66,80,22838],
      [191,112,51,72,63070],[199,109,60,68,37150]]],
  [18,[[7,284,25,100,47646],[41,176,25,100,41190],[47,176,25,96,45454],
       [71,165,25,92,41622],[75,169,25,88,33627],[95,165,25,84,10571],
       [111,149,25,80,37787],[131,138,25,76,819],[151,122,25,72,33611],
       [165,122,25,68,40819],[191,111,25,60,10451],[199,95,25,60,39086]]]
]){
  const g=new Game(1,null,188);g.enter(id,X(120));g.run.seed=123;
  const e=g.foes[0];
  for(const [frame,x,z,hp,seed] of checks){
    while(g.age<frame*.06-1e-8&&g.p.hp)g.update(1/120);
    assert.deepEqual([e.x,Math.round((436-e.feet)/2.2),g.p.hp,g.run.seed],
      [X(x),z,hp,seed],'room '+id+' frame '+frame)
  }
}
console.log('Gromlo and Gromalin • approach, attack, retreat and random state through frame 199');
