// 120 isolated DOS observations, with a stationary Cyborg on the left.
// Compare the complete random sequence from the first actor frame, then
// Rolo's coordinates and incoming damage from frame 14 through 100.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(x,l,h)=>Math.min(h,Math.max(l,x))});
for(const name of ['../route','../kronox'])vm.runInContext(readFileSync(new URL(name+'.js',import.meta.url),'utf8'),ctx);
const [Game,KX]=vm.runInContext('[Kronox,KX]',ctx);
const rows=[];
for(let seed=0;seed<120;seed++){
  const room=seed%2?51:50,g=new Game(1,null,188),draws=[],path=[];
  g.enter(room,KX(6));g.run.seed=seed;
  const random=g.nextRandom.bind(g);
  let n;
  g.nextRandom=limit=>{
    const result=random(limit);
    draws.push([n,limit,result]);return result
  };
  for(n=1;n<=100;n++){
    const hp=g.p.hp;
    for(let i=0;i<8&&g.age<n*.06-1e-8;i++)g.update(1/120);
    const e=g.foes[0];
    if(n>=14)path.push([n,Math.round(e.x/KX(1)),Math.round((436-e.y)/2.2),hp-g.p.hp])
  }
  rows.push([seed,room,draws,path])
}
assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'),
  '92a6b83c6a5069bce6ae1c88d8ce4fe85a1485f74e3d0d41cedb563cb8728736');
console.log('Rolo • matched all 120 DOS traces for movement, damage and random calls.');
