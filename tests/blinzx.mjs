import vm from 'node:vm';
import fs from 'node:fs';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const f of ['../route','../kronox'])vm.runInContext(fs.readFileSync(new URL(f+'.js',import.meta.url),'utf8'),ctx);
const [Game,KX,KZ,Atlas]=vm.runInContext('[Kronox,KX,KZ,Atlas]',ctx);
const getFrame=(game,n)=>{const count=Math.ceil(n*7.2-1e-7)-Math.ceil((n-1)*7.2-1e-7);for(let i=0;i<count;i++)game.update(1/120)};
import assert from 'node:assert/strict';
for(const [room,seed,x,hit,out] of [[56,12452,6,33,6],[56,12452,40,30,32],[57,33045,6,38,14],[57,26940,6,31,14]]){
  const g=new Game(1,null,seed);g.enter(room,KX(6));g.run.seed=seed;
  for(let n=1;n<=hit;n++){
    if(n===14)g.p.x=KX(x);
    getFrame(g,n);
    if(room===56&&n===19){
      assert.equal(g.shots[0].x,KX(124));
      assert(Math.abs(g.shots[0].y-KZ(99))<1e-6)
    }
    assert.equal(g.p.hp,n===hit?98:100,room+'/'+x+'/'+n)
  }
  assert.equal(g.p.x,KX(out))
}
console.log('Blinzx drop, turn, acceleration and recoil verified')
