// Repeated attack and transformation checkpoints, using only the campaign runtime.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(x,l,h)=>Math.min(h,Math.max(l,x))});
for(const name of ['../route','../kronox'])vm.runInContext(readFileSync(new URL(name+'.js',import.meta.url),'utf8'),ctx);
const [Game,X]=vm.runInContext('[Kronox,KX]',ctx);
let cases=0,contacts=0;
for(const slow of [false,true]){
  function trace(room,x,form,button,at,until,events,ending,missing=[]){
    const seed=room===81?9317:room===118?16:16789;
    const g=new Game(1,null,seed),p=g.p;
    p.form=form;g.enter(room,X(x));g.run.seed=seed;g.run.gear=[1,2,3,5,6,7,8];g.run.systems[3]=slow;
    const hits=[],absent=[];
    for(let n=1;n<=until;n++){
      if(at&&n===at)g.key(button,true);
      if(at&&n===at+2)g.key(button,false);
      const hp=p.hp;
      while(g.age<n*.06-1e-8&&!g.menu)g.update(1/120);
      if(hp!==p.hp)hits.push([n,hp-p.hp]);
      if(g.probe?.form===0)absent.push(n);
      if(!p.hp)break
    }
    const label=[room,form,button,at,slow].join('/');
    assert.deepEqual(hits,events,'hit frames and damage '+label);
    assert.deepEqual(absent,missing,'body change '+label);
    assert.equal(p.form,ending,'resulting body '+label);
    cases++;contacts+=hits.length;
    return g
  }
  const window=n=>Array.from({length:7},(_,i)=>n+i);
  const volley=(damage,...frames)=>frames.map(n=>[n,damage]);
  // A counterattack can be interrupted. Test one sample of each control
  // before comparing longer chains of transformations and follow-up shots.
  trace(94,146,2,'hypno',5,65,[[48,20]],2);
  trace(94,146,2,'attack',5,65,[[48,20]],2);
  trace(113,91,2,'flame',5,65,volley(1,12,27,33,63),2);
  trace(113,91,3,'attack',5,65,volley(1,12,30,36,42),3);
  const salvo=volley(1,13,16,19,22,37,40,43,46,49,52,55);
  trace(116,32,1,'jupiter',5,65,salvo,1);
  trace(116,32,2,'hypno',5,65,salvo,2);
  for(const button of ['attack','fork']){
    trace(118,74,1,button,5,65,[[11,5]],1);
    trace(118,141,1,button,5,65,[[8,5],[28,4],[30,4],[33,5],[42,5]],1)
  }
  trace(118,141,2,'tail',5,65,[[7,5],[28,4],[30,4],[46,4],[48,4]],2);
  trace(119,91,3,'torpedo',5,65,[[34,3]],3);
  // Both gun mounts can be broken. The core can still strike after a hit.
  trace(118,74,3,'attack',5,65,volley(5,11,40,48),3);
  trace(118,141,3,'attack',5,65,[[7,5],[36,4],[38,4],[58,4],[60,4]],3);
  trace(118,141,3,'attack',11,65,volley(5,7,37,45),3);
  trace(118,141,2,'flame',5,65,[[7,5],[18,3],[37,3],[48,5]],2);
  trace(118,141,2,'attack',13,65,[[7,5],[28,4],[30,4],[54,4],[56,4]],2);
  trace(118,141,2,'shield',11,65,[[7,5],[36,4],[38,4]],2);
  trace(118,74,2,'flame',15,65,volley(5,11,43),2);
  trace(113,91,1,'fork',15,65,volley(1,12,36,51),1);
  trace(116,32,2,'shield',9,65,[],2);
  trace(116,32,2,'shield',11,65,salvo,2);
  trace(125,72,2,'shield',17,65,[],2);
  trace(125,72,2,'shield',19,65,[[20,100]],2);
  // A timed blow interrupts the raised visor. Flame forces a new apparition.
  trace(118,74,1,'jupiter',15,80,volley(5,11,80),1);
  trace(119,91,1,'attack',9,80,[[37,3]],1);
  trace(119,91,1,'fork',11,80,[[60,3]],1);
  trace(119,91,3,'torpedo',9,80,[[52,3]],3);
  trace(119,91,3,'torpedo',19,80,[[74,3]],3);
  trace(121,126,2,'flame',7,80,[[39,3]],2);
  trace(121,126,2,'flame',15,80,volley(3,49,77),2);
  trace(121,126,2,'hypno',13,80,[],2);
  // A pulse can hit Boozl or meet its projectile in mid-air.
  for(const x of [81,82,83,84])trace(122,x,2,'hypno',7,40,volley(4,23,33),2);
  trace(122,85,2,'hypno',7,40,volley(4,12,22,32),2);
  const full=volley(4,13,23,33,43,53,63,73);
  for(const at of [5,9,19])trace(122,69,2,'hypno',at,80,full,2);
  trace(122,69,2,'hypno',7,80,full.slice(1),2);
  trace(122,69,2,'hypno',17,80,volley(4,13,33,43,53,63,73),2);
  const core=trace(118,141,1,'jupiter',11,80,[[8,5],[76,4],[78,4]],1);
  assert.equal(core.run.seed,11353);
  for(const [at,seed] of [[11,55565],[19,49693]]){
    assert.equal(trace(121,126,1,'jupiter',at,80,[],1).run.seed,seed)
  }
  for(const [i,seed] of [53565,46764,53565,40837,63565,63565,13420,1916].entries()){
    assert.equal(trace(121,126,3,'torpedo',5+2*i,80,[],3).run.seed,seed)
  }
  assert.equal(trace(81,92,1,null,0,70,[[24,10]],1).p.x,X(84));
  assert.equal(trace(94,146,1,null,0,90,volley(20,48,68,88),1).p.x,X(122));
  assert.equal(trace(113,91,2,null,0,55,volley(1,12,30,36,42),2).p.x,X(59));
  trace(116,32,1,'2',5,55,volley(1,14,16,19,22,35,38,41,44,47),2,window(7));
  trace(116,32,1,'3',12,56,volley(1,20,22,37,40,43,46,49),3,window(13));
  // Same command one frame later. The first round interrupts it before the change.
  trace(116,32,1,'3',13,60,volley(1,13,16,19,22,37,40,43,46,49,52,55),1);
  trace(116,32,1,'2',25,63,volley(1,13,16,19,22,37,40,43,46,49),2,window(27));
  // The claw and a shell overlap on frame 78. Only one impact is applied.
  assert.equal(trace(118,141,1,'3',5,78,volley(4,28,30,58,60,76,78),3,window(7)).p.x,X(117));
  assert.equal(trace(119,91,1,null,0,60,[[34,3]],1).p.x,X(83));
  assert.equal(trace(121,126,1,'3',9,78,[[68,3]],3,window(11)).p.x,X(130));
  trace(122,69,2,'1',16,50,volley(4,13,25,34,44),1,window(18));
  trace(125,72,1,'2',16,47,[[47,100]],2,window(17));
  trace(125,72,1,'2',20,27,[[20,100]],1);
  trace(116,32,2,'shield',5,80,[],2);
  // At point-blank range the shell hits before Globos can deflect it.
  trace(118,122,2,'shield',5,12,[],2);
  trace(118,123,2,'shield',5,12,[[8,5]],2);
  trace(118,141,2,'shield',5,31,[[7,5],[28,4],[30,4]],2);
  trace(125,72,2,'shield',5,80,[],2);
  trace(122,69,2,'shield',5,50,volley(4,13,23,33,43),2)
}
console.log(cases+' repeated-attack and transformation cases passed, including '+contacts+' hits.');
