// Reference checkpoints from isolated DOS room-entry traces.
// Only the initial state is supplied. All subsequent random draws use the game code.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(x,l,h)=>Math.min(h,Math.max(l,x))});
for(const name of ['../route','../kronox'])vm.runInContext(readFileSync(new URL(name+'.js',import.meta.url),'utf8'),ctx);
const [Game,KX]=vm.runInContext('[Kronox,KX]',ctx);
function advance(g,frames,tempo=1){
  const dt=1/120,until=frames*.06/tempo;
  while(g.run.playTime<until-1e-8)g.update(dt)
}
for(const tempo of [1,.6]){
  const g=new Game(1,null,188);
  assert.equal(g.run.seed,37164);
  g.run.systems[3]=tempo!==1;
  advance(g,70,tempo);assert.equal(g.run.seed,8173);
  advance(g,1299,tempo);assert.equal(g.run.seed,15053)
}
for(const [room,seed,expected] of [
  [8,32421,46989],[9,32421,46989],[29,7965,35813],[30,10612,1772],[49,32421,61493],
  [81,9317,33268],[94,46813,36564],[113,16789,55245],[116,16789,49461],[118,16789,22533],
  [119,28156,65300],[121,16789,63629],[122,16789,55245],[125,16789,1700]
]){
  const g=new Game();g.enter(room,KX(32));g.run.seed=seed;
  advance(g,room===125?19:70);
  assert.equal(g.run.seed,expected,'room '+room)
}
for(const [room,seed,expected] of [[71,62933,1772],[30,10612,62948],[50,62933,6684],
  [53,8941,34197],[64,64156,46004],[68,62933,1772]]){
  const g=new Game();g.run.gear=[5,6];g.enter(29,500);
  const lift=[68,30,50,64,53];
  g.run.systems[1]=true;g.run.patrolLevel=g.run.floor=Math.max(0,lift.indexOf(room));
  g.edgeWait=0;g.exit(room===71?-1:1);assert.equal(g.room.id,room);g.run.seed=seed;
  advance(g,8);g.change(2);advance(g,22);g.action('shield');advance(g,600);
  assert.equal(g.p.hp,100);assert.equal(g.run.seed,expected,'POL4 '+room)
}
for(const [room,seed,floor,expected] of [[30,10612,3,54629],[68,62933,2,2372],[53,8941,3,32108]]){
  const g=new Game();g.enter(room,KX(30));g.run.seed=seed;
  advance(g,32);g.exit(-1);assert.equal(g.room.id,29);
  while(g.age<36*.06-1e-8)g.update(1/120);
  assert.equal(g.patrol(),floor);assert.equal(g.run.seed,expected)
}
const game=new Game(1,null,0);game.run.at=53;
const restored=new Game(1,game.run);
assert.equal(restored.run.seed,game.run.seed);
for(let i=0;i<100;i++)assert.equal(restored.nextRandom(24),game.nextRandom(24));
console.log('Shared random stream verified at both speeds, on the lift, in nine boss rooms and in six POL4 encounters.');
// A stationary Cyborg triggers the musical sensor after eleven frames.
// Delaying the approach changes the next five notes. Repeated notes are legal.
for(const [frame,notes,seed] of [[5,[5,5,3,1,1],16789],[8,[3,1,1,6,1],10077],
  [11,[3,4,1,6,5],50796],[14,[4,3,6,6,1],13764]]){
  const g=new Game();g.enter(112,KX(143));g.run.seed=53573;
  advance(g,frame-1);g.p.x=KX(160);advance(g,frame+10);assert.equal(g.notes,null);
  advance(g,frame+11);
  assert.deepEqual(Array.from(g.notes),notes);
  assert.equal(g.run.seed,seed);
  g.select(7);assert.equal(g.run.seed,seed)
}
// The current answer is supplied for a single frame to isolate AROD-7.
for(const turbo of [false,true]){
  const g=new Game();if(turbo)g.run.gear.push(99);
  g.enter(128,100);g.run.seed=53573;
  for(const [frame,seed] of [[4,5645],[7,2108],[8,58229],[9,48517],[10,54420],[14,15244],[20,10077],[24,62933],[27,13764],[28,53149]]){
    advance(g,frame);assert.equal(g.mode.order[0],'cannon');assert.equal(g.run.seed,seed,'AROD-7 frame '+frame)
  }
  const h=new Game();if(turbo)h.run.gear.push(99);
  h.enter(128,100);h.run.seed=53573;
  const hit=turbo?16:10;
  advance(h,hit-1);h.update(hit*.06-h.age);h.answer('cannon');
  assert.equal(h.mode.index,1);
  advance(h,turbo?32:14);
  assert.equal(h.mode.order[1],turbo?'radar':'hypno');
  if(!turbo)assert.equal(h.run.seed,16789)
}
console.log('Musical sensor and AROD-7 signal draws verified.');
