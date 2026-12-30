import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:(_,fallback)=>fallback,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,X]=vm.runInContext('[Kronox,KX]',ctx);

// Continuous input from the pressure gate to the transit pad. The scout
// ignores the inverter. Stop only after the H4 transfer to Kheops.
const tape={
  0:'left',34:'2',51:'shift ne',66:'up',88:'right',105:'down',
  113:'right',122:'up',130:'right',138:'up',146:'right',155:'down',
  163:'right',169:'up',182:'left',192:'right',202:'down',215:'left',
  222:'up',230:'left',239:'down',247:'left',255:'down',263:'left',
  272:'up',280:'left',296:'down',309:'right',313:'',340:'3',
  356:'left',581:'2',597:'shift ne',617:'nw',640:'left',643:'up',
  650:'se',673:'down',677:'right',681:'',716:'1',739:'left',
  776:'3',791:'shift sw',843:'left',1029:'1',1045:'right',1055:'shift ne',
  1259:'',1271:'left',1279:'shift nw',1457:'',1480:'left',1496:'right',
  1506:'shift ne',1675:'left',1773:'shift ne',1797:''
};
const g=new Game(1,null,188),p=g.p;
Object.assign(g.run,{gear:[1,2,3,5,6,7,8,21,41],floor:-1,score:5800,seed:34124});
p.form=3;g.enter(106,X(3));p.hp=11;g.rolls.arriving=true;g.age=-.06;
const point=o=>[o.x/X(1),Math.round((436-o.y)/2.2)];
const draws=[],samples=[],draw=g.nextRandom.bind(g);
g.nextRandom=n=>{const v=draw(n);draws.push([n,v]);return v};
let held=[];
for(let n=0;n<1867;n++){
  if(n in tape){
    const keys=tape[n].split(' ').filter(Boolean);
    for(const k of held)if(!keys.includes(k))g.key(k,false);
    for(const k of keys)if(!held.includes(k))g.key(k,true);
    held=keys
  }
  for(let i=0;i<10&&g.time<(n+1)*.06-1e-8;i++)g.update(1/120);
  const q=g.rolls,e=g.foes[0],off=!!(q.crossing||q.arriving&&q.frame<4);

  const id=g.room.id;
  const drone=g.drone;
  const foe=id===109&&e&&q.frame>=4?[e.col,e.z,e.hp]:null;
  const scout=id<108&&drone&&q.launch!=null&&q.frame>=q.launch?point(drone):null;
  samples.push([g.room.id,off?null:p.x/X(1),off?null:Math.round((436-p.y)/2.2),p.form,p.hp,g.run.score,g.run.seed,
    draws.splice(0),p.dir,foe||scout,
    q.cap?point(q.cap):null]);
}
for(const key of ['blind','cap','bulkhead','h4'])assert(g.done(key),key);
assert.equal(g.room.id,127);
assert(g.rolls.portal);
assert.equal(createHash('sha256').update(JSON.stringify(samples)).digest('hex'),
  '45317b7a6dad99f68548ddd51c385cfca67b0f386889fe500b3826b372109ddc');
console.log('Cyberstyx, X44, the three patrols and H4 matched across 1867 consecutive DOS frames');
