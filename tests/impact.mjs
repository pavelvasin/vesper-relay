// Input-driven checks against measured first-hit frames. No original data files required.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(x,l,h)=>Math.min(h,Math.max(l,x))});
for(const name of ['../route','../kronox'])vm.runInContext(readFileSync(new URL(name+'.js',import.meta.url),'utf8'),ctx);
const [Game,KX]=vm.runInContext('[Kronox,KX]',ctx);
let checks=0;
function start(room,seed,form,x,slow,key,pressedAt=4){
  const g=new Game(1,null,seed);
  g.p.form=form;g.enter(room,KX(x));g.run.seed=seed;g.run.systems[3]=slow;
  while(g.age<pressedAt*.06-1e-8)g.update(1/120);
  g.key(key,true);return g
}
function impact(room,seed,form,x,slow,key,frame,hp,pressedAt=4){
  const g=start(room,seed,form,x,slow,key,pressedAt);
  const label=[room,seed,form,x,slow,key].join('/');
  const end=frame||16;
  while(g.age<end*.06-1e-8){
    assert.equal(g.p.hp,100,'early hit '+label);
    g.update(1/120);
    assert.equal(g.room.id,room,'left arena '+label)
  }
  assert.equal(g.p.hp,hp,'hit on frame '+frame+' '+label);
  checks++
}
for(const slow of [false,true]){
  // Each pair is [right, left]. Input is held immediately after entry frame four.
  for(const [room,seed,hp,cyborg,dino,tank] of [
    [81,9317,90,[23,26],[23,26],[24,25]],
    [116,16789,99,[10,11],[9,10],[10,10]],
    [118,16,95,[11,12],[10,11],[11,11]],
    [118,21,95,[11,12],[11,12],[11,12]],
    [122,16789,96,[13,14],[12,14],[13,14]],
    [125,16789,0,[19,21],[18,21],[19,20]]
  ]){
    for(const [index,pair] of [cyborg,dino,tank].entries()){
      impact(room,seed,index+1,72,slow,'right',pair[0],hp);
      impact(room,seed,index+1,72,slow,'left',pair[1],hp)
    }
  }
  const checkPose=(g,frame,x,z,dir)=>{
    while(g.age<frame*.06-1e-8)g.update(1/120);
    assert.equal(g.probe.x,KX(x));
    assert(Math.abs(g.probe.y-(436-2.2*z))<1e-6);
    assert.equal(g.probe.dir,dir);
    checks++
  };
  for(const form of [1,2,3]){
    const stride=form===3?4:8;
    const right=start(81,9317,form,72,slow,'right');
    checkPose(right,6,72,14,1);
    checkPose(right,7,72+stride,14,1);
    checkPose(right,8,72+stride,14,1);
    const left=start(81,9317,form,72,slow,'left');
    checkPose(left,10,72,14,1);
    checkPose(left,11,72,14,-1);
    checkPose(left,15,72-stride,14,-1)
  }
  const jump=start(81,9317,1,32,slow,'up');
  checkPose(jump,9,41,54,1);
  checkPose(jump,10,66,66,1);
  checkPose(jump,12,142,27,1);
  checkPose(jump,14,160,14,1);
  // An input one frame later still enters the same two-frame movement cycle.
  impact(81,9317,1,50,slow,'right',23,90,5);
  impact(81,9317,2,86,slow,'left',26,90,5);
  impact(81,9317,3,134,slow,'right',21,90,5);
  // At x=32 the same jump clears the low mount but intersects the high one.
  impact(118,16,1,32,slow,'up',0,100);
  impact(118,21,1,32,slow,'up',11,95);
  impact(118,21,1,16,slow,'up',0,100);
  impact(81,9317,1,32,slow,'up',22,90);
  impact(125,16789,1,32,slow,'up',17,0);
  for(const [room,edge] of [[81,210],[94,197],[113,94],[116,96],[118,166],[119,94],[122,94],[125,172]]){
    for(const form of [1,2,3]){
      const g=start(room,16,form,edge-1,slow,'right');
      for(let j=0;j<10;j++)g.update(1/120);
      assert.equal(g.p.x,KX(edge),'boss barrier '+room+'/'+form);
      checks++
    }
    for(const x of [edge-129,edge-128].filter(x=>x>0)){
      const g=start(room,16,1,x,slow,'up');
      assert.equal(g.p.air,x===edge-129,'landing space '+room+'/'+x);
      checks++
    }
  }
}
console.log(checks+' combat checks passed for walking, pivoting, jumping and boss barriers at both speeds.');
