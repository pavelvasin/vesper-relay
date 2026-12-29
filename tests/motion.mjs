// Movement boundaries and input-driven pickups. No game binaries required.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,Image:class{},T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const f of ['route','kronox','armor'])vm.runInContext(readFileSync(new URL('../'+f+'.js',import.meta.url),'utf8'),ctx);
const [Game,X,Z,rig]=vm.runInContext('[Kronox,KX,KZ,Armor]',ctx);
const tap=(g,key)=>{g.key(key,true);g.key(key,false)};
const run=(g,n)=>{for(let i=0;i<n;i++)g.update(1/120)};
for(const length of [118,144])for(const scale of [.56,.73,.74,.92])for(const side of [1,-1]){
  for(const far of [false,true])for(let i=-3000;i<3000;i++){
    const x=i*.37,y=x+.37;
    const f=rig.contact(x/scale,length,far),h=rig.contact(y/scale,length,far);
    if(!f.lift&&!h.lift)assert(Math.abs(side*(x+f.x*scale)-side*(y+h.x*scale))<1e-9);
    if(f.lift)assert(rig.contact(x/scale,length,!far).lift<1e-9)
  }
}
for(const x of [97,98]){
  const g=new Game();g.enter(13,X(x));tap(g,'jump');run(g,145);
  assert.equal(g.p.hp,x===97?0:100);
  if(x===98){assert(Math.abs(g.p.x-X(226))<.01);assert(!g.p.air)}
}
for(const form of [1,2,3]){
  const g=new Game();g.enter(1,190);g.p.form=form;g.key('right',true);run(g,36);
  // 300 ms reaches frame 5. The first stride lands at 4, then at 6.
  assert.equal(g.p.x,190+X(form===3?4:8));
  assert.equal(g.p.odometer,g.p.x-190);
  g.key('right',false);
  run(g,60);
  assert.equal(g.p.x,190+X(form===1?32:form===2?24:12));
  assert.equal(g.p.odometer,g.p.x-190);
  // A full press and release between animation ticks still queues a stride.
  tap(g,'right');run(g,90);
  assert.equal(g.p.x,190+X(form===1?64:form===2?48:24))
}
{
  const g=new Game();g.enter(61,500);g.p.x=g.room.x;tap(g,'use');
  assert.deepEqual([...g.run.systems],[true,false,true,false]);
  g.select(2);g.select(3);g.select(4);
  assert.deepEqual([...g.run.systems],[true,false,false,true]);
  g.enter(1,190);g.key('right',true);run(g,60);
  assert.equal(g.p.x,190+X(8));
  assert(Math.abs(g.age-.3)<1e-6)
}
{
  const g=new Game();g.p.form=3;g.enter(9,X(115));g.p.dir=1;
  const fire=()=>{g.key('shift',true);tap(g,'up');g.key('shift',false);run(g,94)};
  fire();assert.equal(g.targets[1].hp,1);assert(!g.jupiter&&!g.has(8));
  g.p.x=X(169);fire();assert.equal(g.targets[1].hp,1);
  g.p.x=X(115);fire();assert(g.jupiter);assert(!g.has(8));
  run(g,120);assert(g.has(8));assert.equal(g.run.gear.filter(i=>i===8).length,1)
}
for(const [form,lo,hi] of [[1,93,129],[2,62,137],[3,88,135]]){
  for(const x of [lo-1,lo,hi,hi+1]){
    const g=new Game();g.run.jupiterDown=true;g.p.form=form;g.p.dir=-1;g.enter(9,X(x));
    run(g,1);assert.equal(g.has(8),x>=lo&&x<=hi,'Z8 pickup at '+form+'/'+x)
  }
}
for(const x of [158,159,168]){
  const g=new Game();g.run.gear=[6,8];g.p.form=2;g.enter(125,X(x));
  g.nextRandom=()=>0;
  tap(g,'shield');run(g,139);assert(g.p.hp);tap(g,'1');while(g.p.morph>0)run(g,1);tap(g,'jupiter');
  const start=g.rolls.hero;
  const advance=n=>{while(g.p.hp&&g.age<n*.06-1e-8)run(g,1)};
  advance(start+54);assert(g.foes.length);
  advance(start+55);assert.equal(Boolean(g.foes[0]?.collapse),x>=159);
  advance(start+58);assert.equal(g.p.hp,x===158?0:100);assert.equal(g.foes.length,x===158?1:0)
}
// The earliest safe release differs by one step near the edge of Globos.
// A bolt already in flight can outlive Skudar, including on a successful Z8 hit.
for(const slow of [false,true])for(const [seed,x,change,jupiter,shot,collapse,clear,death] of [
  [1,162,10,19,0,0,0,18],
  [1,163,10,19,0,74,77,0],
  [1,171,10,20,75,76,79,82], // contact at +61
  [2,164,12,23,75,78,81,0],  // +60
  [2,171,12,31,75,86,89,0],  // +51
  [2,164,12,33,75,0,0,83]    // +50
]){
  const g=new Game(1,null,seed);g.p.form=2;g.enter(125,X(x));
  g.run.seed=seed;g.run.gear=[6,8];g.run.systems[3]=slow;
  let fired=0,blast=0,gone=0,lost=0;
  for(let n=1;n<=96;n++){
    if(n===5)tap(g,'shield');
    if(n===change)tap(g,'1');
    if(n===jupiter)tap(g,'jupiter');
    while(g.p.hp&&g.age<n*.06-1e-8)run(g,1);
    if(!fired&&n>30&&g.shots.length)fired=n;
    if(!blast&&g.foes[0]?.collapse)blast=n;
    if(!gone&&!g.foes.length)gone=n;
    if(!g.p.hp){lost=n;break}
  }
  assert.deepEqual([fired,blast,gone,lost],[shot,collapse,clear,death],'Skudar '+[slow,seed,x,jupiter])
}
console.log('Planted feet, jumps, travel, console, Z8, Skudar verified');
