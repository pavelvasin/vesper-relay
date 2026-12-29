// Run with node tests/campaign.mjs. No Web APIs or artificial checkpoints required.
import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const ctx=vm.createContext({console,structuredClone,matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},sound:{play(){},reset(){},tick(){}},redrawUI(){},story(){}});
const source=fs.readFileSync(new URL('../world.js',import.meta.url),'utf8');
vm.runInContext(source+`
playFrom(newState());
let actionLast={},dashed=false,record=[],prev=0;
const dt=1/120;
function decide(){
  const g=world,p=g.p,gate=closestGate(),opt={right:true,attack:true};
  let form=1;
  if(g.drone){
    opt.jump=g.drone.y>176;opt.right=g.drone.x<gate.x+85;opt.attack=false;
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
  if(g.sentinel){
    const s=g.sentinel,range=s.x-p.x;
    opt.right=range>440||p.dir<0&&range>0;opt.left=range< -440||p.dir>0&&range<0;
    opt.jump=s.fire<.26&&s.cycle%2===0&&p.grounded;
  }
  if(g.boss){opt.right=p.x<10160;opt.jump=g.boss.beam>0&&g.boss.beam<.59&&p.grounded}
  opt['f'+form]=true;
  for (const k of new Set([...Object.keys(actionLast),...Object.keys(opt)]))trigger(k,!!opt[k]);
  actionLast=opt;
}
for(let i=0;i<120*180&&state!=='end';i++){
  if(i%4===0)decide();
  step(dt);
  if(world.run.level!==prev){prev=world.run.level;record.push([prev,world.run.time]);}
}
globalThis.result={state,record,run:world.run,x:world.p.x,gate:closestGate(),hp:world.p.hp,boss:world.boss?.hp};
`,ctx);
console.log(ctx.result);
assert.equal(ctx.result.state,'end');
assert.equal(ctx.result.run.clear,true);
assert.equal(ctx.result.record.length,2);
assert.equal(ctx.result.boss<=0,true);
