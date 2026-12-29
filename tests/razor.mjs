import vm from 'node:vm';
import fs from 'node:fs';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const f of ['../route','../kronox'])vm.runInContext(fs.readFileSync(new URL(f+'.js',import.meta.url),'utf8'),ctx);
const [Game,KX,KZ,Atlas]=vm.runInContext('[Kronox,KX,KZ,Atlas]',ctx);
const getFrame=(game,n)=>{const count=Math.ceil(n*7.2-1e-7)-Math.ceil((n-1)*7.2-1e-7);for(let i=0;i<count;i++)game.update(1/120)};
import assert from 'node:assert/strict';
for(const [room,seed,z,last] of [[39,60916,72,31421],[42,49245,38,29813]]){
  const g=new Game(1,null,seed);g.enter(room,KX(6));g.run.seed=seed;
  const [razor,runner]=g.foes;
  assert.equal(razor.type,'Razor');
  if(room===42)assert.equal(runner.type,'Carryl');
  for(let n=1;n<=132;n++){
    getFrame(g,n);
    if(n===64){
      assert.equal(razor.x,KX(205));
      assert.equal(razor.z,room===39?82:37);
      if(runner)assert.equal(runner.x,KX(260))
    }
    if(n>=100&&n<=112&&n%2===0){
      assert.equal(razor.x,KX([115,115,105,90,70,45,15][(n-100)/2]));
      assert.equal(razor.z,z)
    }
    assert.equal(g.p.hp,n<112?100:98)
  }
  assert.equal(g.run.seed,last)
}
console.log('Razor flight and contact, concurrent Carryl and random sequence verified')
// FRETIN on 040. A zero on the 50-way check awakens another Razor.
// Actors take turns in flight order, including a newcomer on its birth frame.
for(const [seed,rows] of [
  [52757,[[58,6,100,12229,220],[60,6,100,57284,215,220],[62,6,100,30893,210,-30],
          [66,10,98,40413,200,-20],[110,6,96,22332,45,90],[126,6,96,57180,5,10,130],
          [132,6,96,12148,-10,-20,145],[134,10,94,7252,-15,-5,150],
          [180,14,92,32140,45,320,110,265]]],
  [123,[[122,2,98,37126,15],[138,2,98,61062,-25],[144,2,98,22678,-40],
        [180,6,96,40819,45,320,-30],[256,10,94,31830,235,130,160]]]
]){
  const g=new Game(1,null,seed);g.enter(40,KX(6));g.run.seed=seed;
  assert.equal(g.p.form,3);
  let n=0;
  for(const [frame,x,hp,state,...cols] of rows){
    while(n<frame)getFrame(g,++n);
    assert.deepEqual([g.p.x,g.p.hp,g.run.seed,...g.foes.map(e=>e.col)],[KX(x),hp,state,...cols],
      'Warrens seed '+seed+' frame '+frame)
  }
}
console.log('Warrens • Razor emergence, knockback, overlapping dives and RNG verified')
