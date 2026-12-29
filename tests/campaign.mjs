// Run with node tests/campaign.mjs. Full playthroughs use controls only.
import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const ctx=vm.createContext({assert,console,structuredClone,matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},sound:{play(){},reset(){},tick(){}},redrawUI(){},story(){}});
const source=fs.readFileSync(new URL('../world.js',import.meta.url),'utf8');
vm.runInContext(source+'\n('+simulate.toString()+')()',ctx);

function simulate(){
  // The same enemy and particle RNG stream starts each route.
  let seed;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const dt=1/120;
  function route(diff,collect){
   seed=739;
   pref.diff=diff;
   playFrom(newState());
   // Trigger X and landing X/Y only steer the controls. No player or save edits.
   const climb=[
     [[260,506,447],[545,775,325],[775,563,211],[1120,1370,449],[1420,1680,335],
      [3830,3990,445],[4050,4340,319],[4810,4950,448],[4950,5206,'lift'],[5206,5510,233]],
     [[228,454,443],[505,735,325],[735,965,204],[4620,4800,443],[4850,5140,329],
      [5530,5620,450],[5630,5884,'lift'],[5884,6145,214]],
     [[1430,1575,438],[1600,1777,'lift'],[1777,1980,220],[2090,2230,440],[2270,2520,320],
      [4380,4480,437],[4500,4720,314],[4930,5015,439],[5015,5247,'lift'],[5247,5440,204]]
   ];
   let next=0,flying=false;
   let actionLast={},dashed=false,record=[],prev=0,droneNodes=0,boards=0;
   function decide(){
    const g=world,p=g.p,gate=closestGate(),opt={right:true,attack:true};
    let form=1;
    if(g.drone){
      const d=g.drone,node=gate.nodes[gate.node];
      opt.jump=d.y>node.y+3;opt.down=d.y<node.y-3;
      opt.right=d.x<node.x-3;opt.left=d.x>node.x+3;opt.attack=false;
    }else if(gate&&gate.x-p.x<205){
      if(gate.type==='bug'){form=2;opt.bug=true;opt.right=false;opt.attack=false}
      if(gate.type==='ice')form=2;
      if(gate.type==='code'){
        form=gate.seq[gate.step];
        opt.attack=(!gate.music||gate.playback===-1)&&(gate.x-p.x<144&&p.delay<=0&&!actionLast.attack);
      }
    }
    for(const [x,to] of g.map.gaps){
      if(x-p.x<36&&x>p.x-6&&p.grounded){
        form=2;opt.jump=true;dashed=false;
      }
      if(!p.grounded&&p.x>=x-30&&p.x<to){
        form=2;
        if(!dashed&&p.x>x+55&&to-x>220){opt.dash=true;dashed=true}
      }
    }
    if(!collect&&gate?.music&&gate.x-p.x<380&&g.units.some(u=>u.kind==='guard'&&u.x>p.x))opt.right=false;
    if(g.sentinel){
      const s=g.sentinel,range=s.x-p.x;
      opt.right=range>440||p.dir<0&&range>0;opt.left=range< -440||p.dir>0&&range<0;
      opt.jump=s.fire<.3&&s.cycle%2===0&&p.grounded;
      if(s.kind==='moth'&&(opt.jump||s.lunge>.3)){
        opt.left=true;opt.right=false;opt.dash=s.lunge>.3&&!p.cool;
      }
    }
    if(g.boss){opt.right=p.x<10160;opt.jump=g.boss.beam>0&&g.boss.beam<.59&&p.grounded}
    const aim=collect&&climb[prev][next];
    if(aim&&(flying||p.x>=aim[0])&&!g.drone){
      const [,x,y]=aim;
      opt.bug=opt.dash=opt.jump=false;
      if(!flying&&p.grounded&&(!p.deck||p.y<y+121))opt.jump=flying=true;
      const error=x-p.x-p.vx*.05;
      opt.right=flying&&error>7;opt.left=flying&&error<-7;
      if(flying)form=2;
      if(flying&&!opt.jump&&p.grounded){
        if((y==='lift'?p.deck:p.y===y)&&Math.abs(p.x-x)<110){next++;flying=false}
        else throw new Error([prev,next,p.x,p.y,x,y,p.deck]);
      }
    }
    opt['f'+form]=true;
    for (const k of new Set([...Object.keys(actionLast),...Object.keys(opt)]))trigger(k,!!opt[k]);
    actionLast=opt;
   }
   for(let i=0;i<120*210&&state!=='end';i++){
    if(i%4===0)decide();
    const g=world,p=g.p,deck=p.deck,node=g.drone?.gate.node;
    step(dt);
    if(node!=null&&node!==g.drone?.gate.node)droneNodes++;
    if(!deck&&p.deck)boards++;
    if(p.deck)assert.equal(p.y,p.deck[1]);
    if(world.run.level!==prev){next=0;prev=world.run.level;record.push([prev,world.run.time]);}
   }
   const r=world.run;
   assert.equal(state,'end',JSON.stringify([r,world.p.x,closestGate()]));
   assert.ok(r.clear&&world.boss.hp<=0);
   assert.equal(record.length,2);
   assert.equal(droneNodes,14);
   assert.equal(r.cores.join(','),collect?'0,1,2,3,4,5':'');
   assert.equal(r.secrets.join(','),collect?'0,1,2,3,4,5':'');
   assert.equal(maxHP(),collect?14:8);
   if(collect)assert.ok(boards>=4);
   console.log('Arcade',diff,collect?'all items':'direct',Math.round(r.time)+'s',r.deaths,'deaths');
  }
  for(let d=0;d<3;d++)for(const collect of [false,true])route(d,collect);

  // Isolated fixtures below exercise old saves, boundary contacts and death.
  pref.diff=1;
  for(const [level,map] of campaign.entries()){
    const old={level,cores:[0,1],deaths:0,time:0,defeated:3,clear:false};
    const afterGuard=map.units.filter(([,kind])=>isGuardian({kind})).map(([x])=>x+258);
    for(const cp of [0,...map.checkpoints,...afterGuard]){
      playFrom({...old,cp});
      const g=world,p=g.p;
      assert.equal(maxHP(),9);
      assert.equal(save.secrets.length,0);
      assert.ok(g.terrain.some(([x,y,w])=>y===ground&&p.x>=x&&p.x<=x+w));
      assert.ok(g.hazards.every(a=>a.y!==ground||p.x<a.x-12||p.x>a.x+a.w+12));
      assert.equal(g.gates.some(gate=>gate.open!==(gate.x<p.x)),false);
      for(const u of g.units.filter(u=>['guard','tower','crawler'].includes(u.kind))){
        assert.ok(g.terrain.some(([x,y,w])=>u.y===y&&u.x>=x&&u.x<=x+w));
      }
    }
    for(const [i,[x,,w]] of map.lifts.entries()){
      playFrom({...old,cp:x+w/2});
      const p=world.p,l=world.lifts[i];
      p.y=l.y;p.deck=l.deck;
      for(let n=0;n<Math.ceil(l.period/dt);n++){
        movePlayer(dt);
        assert.equal(p.deck,l.deck);
        assert.ok(Math.abs(p.x-l.x-w/2)<.01&&p.y===l.y);
      }
      trigger('jump',true);movePlayer(dt);
      assert.ok(!p.deck&&p.y<l.y);
    }
    for(const [i,[x,w]] of map.hazards.entries()){
      playFrom({...old,cp:x+w/2});
      const g=world,p=g.p,a=g.hazards[i];
      assert.equal(a.kind,['vent','arc','ray'][level]);
      p.y=a.y;p.inv=0;g.motion=a.period-a.phase-1.25;
      movePlayer(dt);
      assert.ok(a.warn&&!a.active&&p.hp===9);
      for(let n=0;n<75;n++)movePlayer(dt);
      assert.ok(!a.warn&&a.active&&p.hp===8);
      for(let n=0;n<100;n++)movePlayer(dt);
      assert.ok(!a.active&&p.hp===8);
    }
  }

  playFrom({...newState(),cp:5410});
  for(const cache of world.caches){
    Object.assign(world.p,{x:cache.x,y:cache.y+45,hp:1,inv:0});
    step(dt);
    assert.ok(cache.found&&world.p.inv===3&&world.p.hp===maxHP());
    hurt(10);assert.equal(world.dead,0);
  }
  assert.equal(save.secrets.join(','),'0,1');
  const oldWorld=world;
  world.p.inv=0;hurt(20);
  for(let i=0;i<125;i++)step(dt);
  assert.notEqual(world,oldWorld);
  assert.equal(save.deaths,1);
  assert.ok(world.caches.every(a=>a.found));
  assert.ok(world.p.inv<1.1&&world.p.hp===9);
  assert.ok(!world.p.deck&&world.lifts.every(l=>world.terrain.includes(l.deck)));
  assert.ok(world.gates.every(g=>g.type!=='bug'||g.node===0));

  // A frontal guard absorbs most of a shell but cannot block a reflected bolt.
  playFrom({...newState(),level:2});
  const guard=world.units[0],p=world.p;
  const bolt=(x,vx,own)=>({x,y:center(guard),vx,vy:0,life:2,own});
  world.shots.push(bolt(guard.x-5,200,true));
  fight(dt);
  assert.ok(guarding(guard)&&guard.hp>guard.max-1&&guard.hp<guard.max);
  const before=guard.hp;
  world.shots.push(bolt(p.x+82,-260,false));
  trigger('attack',true);step(dt);trigger('attack',false);
  assert.ok(world.shots.some(b=>b.own&&b.reflected&&b.vx>0));
  for(let i=0;i<50;i++)step(dt);
  assert.ok(Math.abs(guard.hp-before+5)<.001);
  console.log('Arcade checkpoints, traps, cache persistence and parry passed');
}
