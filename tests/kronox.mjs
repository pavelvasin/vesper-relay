// Play the complete campaign through inputs. No player, encounter or room state is patched.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const saves=new Map(),math=Object.create(Math);
let seed=124;
math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const ctx=vm.createContext({structuredClone,Math:math,T:en=>en,sound:{play(){},tone(){}},
  read:(name,def)=>saves.has(name)?structuredClone(saves.get(name)):def,
  storeLocal:(name,s)=>{saves.set(name,structuredClone(s));return true},
  clamp:(n,min,max)=>Math.max(min,Math.min(n,max))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,rooms,save]=vm.runInContext('[Kronox,Atlas,KSave]',ctx);
const level=+(process.argv[2]||1);
const g=new Game(level),p=g.p;
const id=()=>g.room.id;
const fail=msg=>{throw new Error([msg,id(),p.form,Math.round(p.x),Math.round(p.y),'hp',p.hp,g.foes[0]?.type,g.foes[0]?.hp,g.hint(),g.menu?.title].join(' '))};
const step=()=>{g.update(1/120);if(!p.hp)fail('Died')};
const until=(predicate,max=12)=>{for(let i=0;i<max*120;i++){if(predicate())return;step()}fail('Timeout '+predicate)};
const wait=s=>{for(let i=0;i<120*s;i++)step()};
const down=k=>g.key(k,true), up=k=>g.key(k,false),tap=k=>{down(k);up(k)};
const press=(key,untilDone)=>{down(key);until(untilDone);up(key)};
const ready=()=>until(()=>!p.lock&&!p.stun&&!p.morph&&!p.air&&!p.swing);
function form(n){
  if(p.form===n)return;
  ready();tap(String(n));until(()=>p.form===n&&!p.morph)
}
function walk(x){
  if(Math.abs(p.x-x)<3)return;
  const d=Math.sign(x-p.x);
  press(d>0?'right':'left',()=>d*(p.x-x)>=-1.5);
}
function use(...answers){
  ready();walk(id()===91?670:g.room.x);ready();tap('use');
  for(const a of answers){if(!g.menu?.options[a])fail('Missing option '+a);g.select(a)}
}
function cross(d=1){
  const was=id();press(d>0?'right':'left',()=>id()!==was);
  if(process.env.TRACE)console.log(was,'->',id(),p.hp);
}
function lift(floor,side=1){
  assert.equal(id(),29);use(floor+Number(g.done('underworld')));assert.equal(g.run.floor,floor);if(side>0&&!g.done('trap'))until(()=>g.patrol()!==floor&&g.run.playTime%8<4.8,17);cross(side)
}
function face(x){
  const k=p.x<x?'right':'left';
  if((k==='right')!==(p.dir===1)){down(k);wait(.04);up(k)}
}
function fight(){
  while(g.foes.length||g.pack.length){
    until(()=>g.foes.length>0);
    const e=g.foes[0],t=e.type;
    let weapon='attack',n=3;
    if(['Gromx','Zlorus','Gromalin','Carryl','Chic','Razor'].includes(t))n=2;
    if(['Buzzy','Gromlo','Drax','Blinzx','Rolo','Gosby'].includes(t)){n=2;weapon='flame'}
    if(['Cervax','Boozl'].includes(t)){weapon='hypno';n=2}
    if(['Skudar','Vopapiersvp'].includes(t)){n=1;weapon='jupiter'}
    if(['Cracouzak','Double','Termitator','AK48','Sauron7','Robodroop'].includes(t))weapon='torpedo';
    if(t==='AK48'){
      form(2);until(()=>e.clock>1.1);tap('shield');form(1);walk(224);
      until(()=>e.clock>=2.32);n=1;weapon='jupiter'
    }
    if(t==='Zlorus'){form(2);walk(id()===20?483:233)}
    if(t==='Blacky'){form(2);ready();until(()=>!p.recharge);tap('shield');walk(645);weapon='bite';n=2}
    if(t==='XYL5'||t==='XYLO1'){form(1);walk(t==='XYL5'?354:239);weapon='diagonal'}
    if(t==='Skudar'||t==='Vopapiersvp'){form(1);walk(e.x-320)}
    if(t==='Gosby'){n=1;weapon='jupiter';form(2);walk(500);tap('shield');form(1)}
    if(t==='Double'){form(1);walk(389)}
    form(n);ready();face(e.x);
    if((n===3||weapon==='hypno')&&g.has(6)&&!['Termitator','Sauron7','Boozl'].includes(t)){
      until(()=>!p.recharge);

      form(2);tap('shield');ready();form(n)
    }
    const time=g.time;
    while(g.foes.includes(e)){
      if(g.time-time>38)fail('Combat timeout');
      if(t==='Double'&&p.form===e.form){
        form(1);while(e.form!==1&&g.foes.includes(e)){if(!p.lock)tap('jupiter');step()}form(3)
      }
      if(!p.stun&&!p.lock&&!e.phased){
        face(e.x);
        if(weapon==='diagonal'){down('shift');tap('ne');up('shift')}
        else if(weapon==='bite')tap('attack');
        else if(t==='Boozl'&&e.clock>=2.45&&!p.recharge)tap('shield');
        else if((t==='Termitator'||t==='Sauron7')&&e.clock>(t==='Termitator'?1.75:1.21)&&!p.recharge){form(2);tap('shield');form(3)}
        else if(weapon==='flame'){down('shift');tap('up');up('shift')}
        else if(weapon==='torpedo'&&e.hp<=10&&t!=='Cracouzak')tap('attack');
        else tap(weapon)
      }
      step();
    }
  }
}
function drone(){
  form(2);ready();if(id()===71){tap('shield');ready()}tap('scout');const d=g.drone;
  if(!d)fail('Launch failed');
  const steer=(axis,x)=>{
    const sign=Math.sign(x-d[axis]);
    if(Math.abs(x-d[axis])>2)press(axis==='x'?(sign===1?'right':'left'):(sign===1?'down':'up'),()=>sign*(d[axis]-x)>=-1);
  };
  for(const [x,y] of d.walls){steer('y',y);steer('x',x+(id()===71?-40:40))}
  steer('y',d.target[1]);steer('x',d.target[0]);tap('attack');
  assert(g.room.droneId?g.has(g.room.item):g.done(g.room.device));
}
function transit(){
  const r=g.room;
  if(r.risks.length){
    const tank=r.risks.some(([k])=>k==='beam'||k==='fire');form(tank?3:1);
    for(const h of r.risks)if(h[0]==='press'){
      walk(h[1]-74);until(()=>g.hazard(h)>.44&&g.hazard(h)<.48);walk(h[1]+64)
    }
  }
  if(r.sweep){form(1);down('right');while(id()===r.id&&p.x<980){if(!p.lock&&g.shots.some(s=>Math.abs(p.x-s.x)<185))tap('fork');step()}up('right')}
  if(r.suspended){form(1);walk(222);tap('up');ready();assert(g.has(2))}
  if(!r.holes.length)return;
  form(1);ready();
  for(const [a,b] of r.holes){
    if(id()===46&&a>500){use();assert.equal(save().at,46)}
    if(r.platform&&!r.boots){
      walk(a-6);until(()=>g.ferry()<a+65);walk(a+53);

      until(()=>g.ferry()>b-65);walk(b+55)
    }else if(r.device==='coil')use();
    else{walk(a-14);if(r.boots){down('up');wait(.8);up('up')}else tap(r.cable?'cable':'up')}
    ready();if(p.x<b)fail('Missed jump')
  }
}
function room(){
  const r=g.room;
  fight();ready();transit();
  if(r.ceiling)form(2);
  if(r.device==='pressure'){assert(g.done('pressure'));form(3)}
  if(r.device==='alog'){
    form(1);if(id()!==46)use();
    if(r.device==='alog'){
      assert.equal(save().at,id());
      const restored=new Game(1,save());assert.equal(restored.room.id,id());
      assert.equal(restored.run.level,level);assert.equal(restored.p.hp,100)
    }
  }
  if(r.device==='seal'){walk(g.dropX);assert(g.has(3));form(3);ready();tap('torpedo');until(()=>g.done('seal'))}
  if(r.device==='wx'){form(1);for(let i=0;i<4;i++)use(i)}
  if(['kafka','undo','isaak'].includes(r.device)){form(1);use(0)}
  if(r.device==='words'){form(1);use(2)}
  if(r.device==='pair'){form(1);use(0);walk(r.pair[1]);tap('use');g.select(0);assert.equal(g.run.pressure,137)}
  if(['pipe','blind','cache'].includes(r.device)){walk(212);drone()}
  if(r.device==='piano'){
    use();for(const n of g.notes)tap(String(n+1));assert(g.done('piano'))
  }
  if(r.device==='arod'){
    use();
    for(const key of g.mode.order){
      form(({axe:1,fork:1,jump:1,jupiter:1,bite:2,tail:2,flame:2,cannon:3,torpedo:3,shield:2})[key]);
      ready();
      if(key==='flame'){down('shift');tap('up');up('shift')}
      else tap(({axe:'attack',jump:'up',bite:'attack',cannon:'attack'})[key]||key);
      ready()
    }
    assert(g.done('arod'))
  }
  if(g.has(6)&&r.id>=111&&r.id<=125)until(()=>!p.recharge);
  cross()
}
function reach(dest){for(let i=0;id()!==dest&&i<135;i++)room();assert.equal(id(),dest)}
function back(dest){
  form(1);
  while(id()!==dest){
    if(g.room.sweep){const was=id();form(1);down('left');while(id()===was){if(!p.lock&&g.shots.some(s=>Math.abs(p.x-s.x)<185))tap('fork');step()}up('left');continue}
    for(const h of g.room.risks.slice().reverse()){
      if(h[0]==='beam')form(3);
      if(h[0]==='press'){walk(h[1]+74);until(()=>g.hazard(h)>.44&&g.hazard(h)<.48);walk(h[1]-64)}
    }
    cross(-1)
  }
}
reach(29);lift(4);form(1);use();back(29);lift(2);reach(52);form(1);use(0,0);use(1,0);use(2,0);back(29);lift(4);form(1);use();back(29);
lift(3);reach(67);form(1);use(2,1,0,1,0,0,0);assert(g.done('exam'));back(29);
lift(0);reach(70);form(1);use(0);use(1);use(2,0);use(3,(8-g.run.spot)%5);
assert(g.done('trap'));back(29);
lift(1);reach(33);form(1);use();ready();use();assert.equal(id(),34);
reach(49);use();lift(4);reach(62);use();
lift(4,-1);drone();cross();lift(0);reach(70);form(1);use(0);back(29);
lift(-1);reach(87);
for(const [shaft,dir,first,last] of [[88,'up',97,100],[87,'down',101,105],[87,'up',92,96]]){
  if(id()>shaft)back(shaft);else reach(shaft);walk(g.room.x);tap(dir);assert.equal(id(),first);
  reach(last-1);form(1);
  for(let i=last-1;i<=last;i++){
    if([96,100,104,105].includes(i))use(0);
    if(i<last)cross()
  }
  back(first);walk(g.room.x);tap('down');assert.equal(id(),shaft)
}
assert.equal(g.run.pressure,138);
reach(110);form(1);use();assert.equal(id(),127);
reach(128);use();assert.equal(g.menu.title,'AROD-8');
assert.equal(g.run.visits.length,130);
assert.equal(g.run.gear.length,12);
for(const r of Object.values(rooms)){
  assert(g.run.visits.includes(r.id));
  if(r.foes.length)assert(g.run.cleared.includes(r.id))
}
console.log('Kronox',level,g.run.visits.length,'rooms,',g.run.cleared.length,'encounters,',g.run.gear.length,'cartridges,',p.hp,'HP,',g.menu.title);
