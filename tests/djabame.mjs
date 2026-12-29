import {createHash} from 'node:crypto';
// Native controls and measured collision limits, no DOS assets or emulator.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:(_,fallback)=>fallback,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,X,rooms]=vm.runInContext('[Kronox,KX,Atlas]',ctx);
// A measured opening fight. Only game controls are used after starting.
const g=new Game(1,null,188);
const draws=[],raw=g.nextRandom.bind(g);
g.nextRandom=k=>{
  const y=raw(k);
  draws.push([g.room.id,k,y]);return y
};
const tick=()=>g.update(1/120);
while(g.age<.30-1e-8)tick();
g.key('right',true);
for(let i=0;i<600&&g.room.id===1;i++)tick();
g.key('right',false);
assert.equal(g.room.id,129);
assert.equal(g.run.seed,62685);
const enemy=g.foes[0],hits=[],hurt=[];
assert.equal(enemy.type,'Djabame');assert.equal(enemy.hp,16);
const random=g.nextRandom.bind(g);
let calls=0;
g.nextRandom=n=>{calls++;return random(n)};
const seeds={4:29989,21:57453,69:8685,78:18604,112:7860,123:58340,146:46652,172:1916,209:17085,323:54693};
for(let n=0;n<=323;n++){
  if(n===5){g.key('3',true);g.key('3',false)}
  if(n===21)g.key('right',true);
  if(n===69)g.key('attack',true);
  if(n===209)g.key('attack',false);
  const hp=g.p.hp,life=enemy.hp;
  for(let i=0;i<10&&g.room.id===129&&g.age<n*.06-1e-8;i++)tick();
  if(hp!==g.p.hp)hurt.push(n);
  if(life!==enemy.hp)hits.push(n);
  if(n in seeds)assert.equal(g.run.seed,seeds[n],'RNG at frame '+n);
  assert.equal(g.room.id,n<323?129:130,'room at frame '+n)
}
assert.deepEqual(hits,[78,84,90,96,102,108,114,120,126,137,143,149,155,160,166,172]);
assert.deepEqual(hurt,[123,146]);assert.equal(g.p.hp,86);assert.equal(g.run.score,50);
assert.equal(calls,546);
console.log('Djabame • 16 hits, 2 counterattacks, 546 draws and transition to 130');

// Continue through the axe pickup and the first Gromx in a single game.
// Inputs are timed for the browser simulation. The DOS trace supplies
// checkpoints and a digest, never inputs to the game's random generator.
g.key('right',false);
for(let n=0;n<=98;n++){
  if(n===5){g.key('1',true);g.key('1',false)}
  if(n===19)g.key('right',true);
  for(let i=0;i<10&&g.room.id===130&&g.age<n*.06-1e-8;i++)tick();
  assert.equal(g.room.id,n<98?130:2,'crossing the marsh at '+n)
}
assert.equal(g.run.seed,28100);assert.equal(g.run.score,150);
assert.ok(g.has(1));g.key('right',false);
for(let n=0;n<=150;n++){
  if(n===5){g.key('2',true);g.key('2',false)}
  if(n===21)g.key('right',true);
  if(n===57)g.key('attack',true);
  if(n===95){g.key('attack',false);g.key('right',false)}
  if(n===107)g.key('right',true);
  for(let i=0;i<10&&g.room.id===2&&g.age<n*.06-1e-8;i++)tick();
  assert.equal(g.room.id,n<150?2:3,'Gromx at '+n)
}
assert.equal(g.run.seed,53973);assert.equal(g.p.hp,86);assert.equal(g.run.score,170);
assert.equal(draws.length,1145);
assert.equal(createHash('sha256').update(JSON.stringify(draws)).digest('hex'),
  '2269b7c109904e3e955483c2b9e7c0315cfddffc1cf80438d01ca14288cd9d1f');
console.log('Opening • 1 → 129 → 130 → 2 → 3, 1,145 matching draws without room or seed resets.');
