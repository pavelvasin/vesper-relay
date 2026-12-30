// Play the complete campaign through inputs. No player, encounter or room state is patched.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const saves=new Map(),math=Object.create(Math);
let seed=+(process.argv[3]||124);
math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const ctx=vm.createContext({structuredClone,Math:math,T:en=>en,sound:{play(){},tone(){}},
  read:(name,def)=>saves.has(name)?structuredClone(saves.get(name)):def,
  storeLocal:(name,s)=>{saves.set(name,structuredClone(s));return true},
  clamp:(n,min,max)=>Math.max(min,Math.min(n,max))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,rooms,save]=vm.runInContext('[Kronox,Atlas,KSave]',ctx);
const level=+(process.argv[2]||1);
const g=new Game(level,null,seed),p=g.p;
const id=()=>g.room.id;
const fail=msg=>{throw new Error([msg,id(),p.form,Math.round(p.x),Math.round(p.y),'hp',p.hp,g.foes[0]?.type,g.foes[0]?.hp,g.hint(),g.menu?.title].join(' '))};
const step=()=>{g.update(1/120);if(!p.hp)fail('Died')};
const until=(predicate,max=12)=>{for(let i=0;i<max*120;i++){if(predicate())return;step()}fail('Timeout '+predicate)};
const wait=s=>{for(let i=0;i<120*s;i++)step()};
// The inverter changes horizontal movement and attacks, but not Cyberstyx.
const held=new Map();
const down=k=>{
  const raw=g.has(41)&&!g.drone?({left:'right',right:'left',ne:'nw',nw:'ne',se:'sw',sw:'se'})[k]||k:k;
  held.set(k,raw);g.key(raw,true)
};
const up=k=>{g.key(held.get(k)||k,false);held.delete(k)},tap=k=>{down(k);up(k)};
const press=(key,untilDone)=>{down(key);until(untilDone);up(key)};
const ready=()=>until(()=>!p.lock&&!p.stun&&!p.morph&&!p.air&&!p.swing);
function form(n){
  if(p.form===n)return;
  for(let j=0;j<10&&p.form!==n;j++){ready();tap(String(n));until(()=>!p.morph&&!g.rolls.nextForm)}
  if(p.form!==n)fail('Interrupted transition')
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
  const doors=()=>until(()=>g.rolls.frame>=4);
  assert.equal(id(),29);doors();
  while(side>0&&!g.done('stomach')&&g.patrol()===floor){
    const detour=floor===4?0:4;
    use(detour);cross();cross(-1);assert.equal(id(),29);doors()
  }
  use(floor+Number(g.done('underworld')));assert.equal(g.run.floor,floor);cross(side)
}
function face(x){
  const k=p.x<x?'right':'left';
  if((k==='right')!==(p.dir===1))press(k,()=>p.dir===(k==='right'?1:-1))
}
function fight(){
  if([2,16].includes(id())&&g.foes.length){form(2);walk(id()===2?402:128)}
  while(g.foes.length||g.pack.length){
    if(id()===51&&!g.foes.length&&g.rolls.wake==null){
      // A waiting Rolo only wakes as the tank advances.
      press('right',()=>g.rolls.wake!=null||g.foes.length>0)
    }
    until(()=>g.foes.length>0);
    const e=g.foes[0],t=e.type;
    if(t==='Blinzx'&&id()===57){
      form(3);walk(203);ready();
      down('shift');down('up');until(()=>!g.foes.length&&!g.pack.length,60);
      up('up');up('shift');ready();form(1);continue
    }
    if(e.grom){
      if(e.elder){form(1);until(()=>e.x<770);ready();tap("jupiter");ready()}
      form(e.aerial?1:2);until(()=>!e.buried);
      if(e.aerial){
        walk(500);ready();face(e.x);
        until(()=>e.feet>=p.y-55*2.2);
        if(Math.abs(p.x-e.x)>120)press(p.dir>0?'right':'left',()=>Math.abs(p.x-e.x)<=120)
      }
      const stop=g.time+30;
      while(g.foes.includes(e)){
        if(g.time>=stop)fail('Gromx timeout');
        if(!p.lock&&!p.stun){
          face(e.x);
          if(e.aerial){
            if(e.feet>=p.y-44*2.2)tap('fork')
          }else if([5,16,17,18].includes(id())&&Math.abs(e.x-p.x)<155){
            const escape=e.x>p.x&&p.x>300||e.x<p.x&&p.x>700?'left':'right';
            press(escape,()=>Math.abs(e.x-p.x)>275);
          }else tap('attack')
        }
        step()
      }
      ready();continue
    }
    let weapon='attack',n=3;
    if(['Carryl','Chic','Razor'].includes(t))n=2;
    if(['Buzzy','Drax','Blinzx','Gosby'].includes(t)){n=2;weapon='flame'}
    if(t==='Rolo'){n=3;weapon='diagonal'}
    if(['Cervax','Boozl'].includes(t)){weapon='hypno';n=2}
    if(['Skudar','Vopapiersvp'].includes(t)){n=1;weapon='jupiter'}
    if(['Cracouzak','Double','Termitator','AK48','Sauron7','Robodroop'].includes(t))weapon='torpedo';
    if(t==='AK48'){
      form(2);ready();tap('shield');until(()=>e.rounds===0);
      walk(249);ready();tap('shield');
      until(()=>e.reload>26&&!g.shots.length);form(1);n=1;weapon='jupiter'
    }
    if(t==='Zombie'){form(3);face(e.x);n=3;weapon='torpedo'}
    if(t==='Blacky'){
      form(2);walk(183);ready();tap('shield');until(()=>e.frame>13&&!g.shots.length);
      walk(348);tap('shield');until(()=>g.shots.length);until(()=>!g.shots.length);
      walk(647);weapon='bite';n=2
    }
    if(id()===42&&t==='Razor'){form(2);ready();tap('shield');ready()}
    if(id()===40)n=3;
    if(t==='Vopapiersvp'){form(1);walk(e.x-320)}
    if(t==='Skudar'){
      form(2);
      for(const col of [32,80,128,159]){
        walk(col*3.125);until(()=>!g.rolls.strides);
        tap('shield');until(()=>g.shots.length>0,60);until(()=>!g.shots.length)
      }
      form(1);ready();tap('jupiter');until(()=>!e.hp);ready();continue
    }
    if(t==='Gosby'){
      form(1);walk(88*3.125);
      down('shift');down('ne');until(()=>!e.hp,120);up('ne');up('shift');ready();continue
    }
    if(t==='Sauron7'){
      form(1);walk(88*3.125);
      while(e.hp>0){
        ready();if(!e.hp)break;
        if(p.x<88*3.125)walk(88*3.125);
        until(()=>e.open>=10||p.x<88*3.125||e.impact>e.frame,70);
        if(e.open>=10){ready();tap('fork');step()}
        else if(e.impact>e.frame){
          until(()=>e.impact-e.frame<=4);form(2);form(1)
        }
      }
      ready();continue
    }
    if(t==='Boozl'){
      form(2);walk(76*3.125);
      down('shift');down('ne');until(()=>!e.hp,22);up('ne');up('shift');ready();continue
    }
    if(t==='Termitator'){
      // Break the lower launcher from the entrance before exposing the jump.
      form(3);ready();face(980);
      for(let i=0;i<4&&!e.lowerHit;i++){tap('attack');ready()}
      form(1);face(980);ready();tap('jump');ready();walk(160*3.125);
      // Repeat an interrupted flame before committing to the heart.
      form(2);
      for(let i=0;i<6&&!e.upperHit;i++){
        ready();if(p.x<480)walk(500);ready();face(980);down('shift');tap('up');up('shift');
        wait(.74)
      }
      form(3);ready();weapon='diagonal'
    }
    if(t==='Double'){
      form(1);walk(55*3.125);until(()=>e.online);
      form(3);assert(g.has(41));down('shift');tap('se');up('shift');
      until(()=>!g.foes.includes(e));ready();continue
    }
    form(n);ready();face(e.x);
    if((n===3&&t!=='Rolo'||weapon==='hypno')&&g.has(6)&&id()!==40&&!['Zombie','Termitator','Sauron7','Boozl'].includes(t)){
      form(2);tap('shield');ready();form(n)
    }
    const time=g.time;
    while(g.foes.includes(e)){
      if(g.time-time>38)fail('Combat timeout');
      if(!p.stun&&!p.lock&&!e.phased&&(t!=='AK48'||e.reload>0)&&(t!=='Sauron7'||e.open>0)){
        if(t==='Termitator'&&p.x<160*3.125){walk(160*3.125);ready()}
        if(t==='Cracouzak'&&(p.x<110||p.x>890)){walk(460);ready()}
        if(t==='Blacky'&&p.x<622){walk(645);ready()}
        face(e.x);
        if(t==='Rolo'){down('shift');tap(Math.abs(e.x-p.x)<54?'up':e.y>p.y-111?'right':'ne');up('shift')}
        else if(weapon==='diagonal'){down('shift');tap('ne');up('shift')}
        else if(weapon==='bite')tap('attack');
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
    if(Math.abs(x-d[axis])>2)press(axis==='x'?(sign===1?'right':'left'):(sign===1?'down':'up'),()=>!g.drone||sign*(d[axis]-x)>=-1);
  };
  if(id()===74){
    const z=()=>Math.round((436-d.y)/2.2);
    press('left',()=>d.x<=3.125*16);
    press('up',()=>z()>=145);
    assert(d.contact!=null);assert(!g.has(7));
    press('down',()=>z()<=40);
    assert(d.returning&&g.has(7));tap('scout');assert(g.drone);
    press('right',()=>!g.drone);ready()
  }else if(id()===106){
    // Six columns per tick. Pick the nearest open lane on this launch grid.
    const x=p.x/3.125-35;
    const waypoints=[[x,40],[x,92],[124,92],[124,60],[178,60],[178,92],
      [226,92],[226,124],[280,124],[280,92],[316,92],[316,144],[262,144]];
    for(const [i,point] of waypoints.entries()){
      if(!i)continue;
      const x=point[0]!==waypoints[i-1][0];
      steer(x?'x':'y',x?point[0]*3.125:436-2.2*point[1])
    }
    assert(d.returning);tap('scout');assert(g.drone);
    for(let i=waypoints.length-2;i>=0;i--){
      const x=waypoints[i][0]!==waypoints[i+1][0];
      steer(x?'x':'y',x?waypoints[i][0]*3.125:436-2.2*waypoints[i][1])
    }
    press('right',()=>!g.drone);ready()
  }else if(id()===107){
    press('left',()=>d.x<=3.125*21);
    press('up',()=>d.returning);
    press('down',()=>d.y>=436-40*2.2-.1);
    press('right',()=>!g.drone);ready();
    assert(g.helmet);form(1);assert(g.done('cap'));assert(g.has(8))
  }else{
    down('left');steer('y',d.target[1]);until(()=>d.returning);up('left');
    if(id()===71){assert(g.pit);assert(!g.done('stomach'))}
    steer('y',d.target[1]);steer('x',d.target[0]);
    if(id()===71){press('left',()=>!g.drone);until(()=>g.done('stomach'),90)}
  }
  assert(!g.drone);
  assert(id()===107?g.done('cap'):g.room.droneId?g.has(g.room.item):g.done(g.room.device));
}
function clearSweeps(){
  assert(g.has(5));form(2);walk(318);ready();tap('scout');
  const d=g.drone;
  assert(d?.task);
  press('up',()=>d.y<=436-52*2.2);press('right',()=>d.returning);
  assert(g.crossfire.every(b=>b.stopped));
  press('left',()=>d.x<d.target[0]-54);
  press('down',()=>d.y>=d.target[1]);
  press('right',()=>!g.drone);ready()
}
function transit(){
  const r=g.room;
  if(r.risks.length){
    const tank=r.risks.some(([k])=>k==='beam');form(tank?3:1);
    for(const h of r.risks)if(h[0]==='press'){
      walk(h[1]-74);until(()=>g.hazard(h)>.44&&g.hazard(h)<.48);walk(h[1]+64)
    }
  }
  if(g.crossfire)clearSweeps()
  else if(r.sweep){form(1);down('right');while(id()===r.id&&p.x<980){if(!p.lock&&g.shots.some(s=>Math.abs(p.x-s.x)<185))tap('fork');step()}up('right')}
  if(r.suspended){form(1);walk(222);tap('up');ready();assert(g.has(2))}
  if(id()===54){
    form(1);walk(98);tap('up');until(()=>p.jet);
    g.key('right',true);down('attack');until(()=>g.rolls.boots?.dz===5);up('attack');
    until(()=>!p.jet);g.key('right',false);assert.equal(id(),63);return
  }
  if(id()===55){form(1);walk(386);tap('cable');ready();return}
  if(id()===58){form(1);walk(78);tap('cable');ready();walk(543);tap('cable');ready();return}
  if(id()===59){
    form(1);walk(170);until(()=>!g.rolls.strides&&Math.abs(g.platformX-p.x-325)<14&&g.rolls.frame%64>=34);
    tap('jump');ready();until(()=>p.y<282);tap('jump');ready();return
  }
  if(id()===7){form(1);walk(336);tap('up');ready();return}
  if(id()===74||id()===76||id()===82||id()===83||id()===85||id()===86||id()===87||id()===88||id()===110||[92,97,101].includes(id()))return;
  if(!r.holes.some(([a,b])=>b-a>=20))return;
  form(1);ready();
  for(const [a,b] of r.holes){
    if(id()===46&&a>500){use();assert.equal(save().at,46)}
    walk(Math.max(22,a-14));tap('up');
    if(r.cable){until(()=>p.air&&!p.lock);tap('cable');until(()=>p.swing)}
    ready();if(p.x<b)fail('Missed jump')
  }
}
function nests(){
  const repel=()=>{
    if(!g.foes.length)return;
    const bee=g.foes[0];
    form(2);ready();
    until(()=>Math.abs(bee.x-p.x-p.dir*138)<132&&Math.abs(bee.y-p.y+110)<16);
    ready();tap('flame');until(()=>!g.foes.includes(bee))
  };
  const target=(index,x,direction='up')=>{
    const t=g.targets[index];
    form(3);walk(3.125*x);until(()=>!g.rolls.strides);
    if(direction==='up')assert(g.tankAim(t));
    // Hold through recoil. A swarm can block the diagonal to the Z8 hive.
    for(let attempt=0;t.hp;attempt++){
      if(attempt===8)fail('Could not destroy nest '+index);
      if(attempt){repel();form(3)}
      const blocked=g.swarm.blockedAt;
      ready();down('shift');
      press(direction,()=>!t.hp||direction!=='up'&&g.swarm.blockedAt!==blocked);
      up('shift')
    }
  };
  until(()=>g.foes.length>0);assert.equal(g.foes.length,1);assert.equal(g.foes[0].type,'Buzzy');
  if(id()===8){
    assert.equal(g.targets[0].hp,2);
    form(2);walk(330);ready();tap("flame");until(()=>!g.foes.length);
    assert.equal(g.targets[0].hp,2,'Dino must leave the nest intact');
    walk(212*3.125);form(3);until(()=>g.foes.length,20);
    const returningBee=g.foes[0];
    target(0,242);
    assert(g.run.cleared.includes(8));assert.equal(g.foes.length,1);
    assert.equal(g.foes[0],returningBee,'The tank must leave Buzzy alive');
    cross();return
  }
  assert.deepEqual(Array.from(g.targets,t=>t.hp),[1,2,1,2]);
  target(0,14);
  form(2);walk(300);until(()=>g.foes[0].x-p.x<205);ready();tap('flame');until(()=>!g.foes.length);
  assert(!g.run.cleared.includes(9));
  target(1,158,'nw');assert(!g.has(8));assert(g.jupiter);repel();
  target(2,206);repel();target(3,302);repel();
  assert(g.run.cleared.includes(9));assert(!g.has(8));
  cross();assert.equal(id(),10);cross(-1);assert.equal(id(),9);
  assert(!g.foes.length&&!g.pack.length&&g.targets.every(t=>!t.hp));
  assert(!g.has(8));assert.equal(g.jupiter.x,111*3.125);assert.equal(g.jupiter.y,436-25*2.2);
  const score=g.run.score;
  press('left',()=>g.has(8));
  assert.equal(g.run.score,score+100);assert(!g.jupiter);
  cross();assert.equal(id(),10);
}
function room(){
  const r=g.room;
  if(r.targets)return nests();
  if(r.id>=34&&r.id<=38){
    // Fight Carryl from the mouth of the tunnel. Above the blood
    // current Drax lines up with the tank gun, below it use the axe.
    const high=r.id===36||r.id===38;
    form(high?3:r.id===37?1:2);ready();
    if(r.id===35)walk(141*3.125);
    if(r.id===37)walk(35*3.125);
    down('attack');until(()=>!g.foes.length&&!g.pack.length,95);up('attack');
    ready();
    if(r.id===36)form(1);
    if(r.id===37||r.id===38){
      form(1);ready();
      walk((r.id===37?159:226)*3.125);until(()=>!g.rolls.strides);
      tap('cable');assert(p.swing?.rail);ready()
    }
    cross();return
  }
  if(r.id===30||r.id===31){
    form(1);
    if(r.id===30)walk(78*3.125);
    down('shift');press('up',()=>id()!==r.id);up('shift');return
  }
  if(r.id===32){
    form(1);walk(177*3.125);form(3);ready();
    down('shift');press('se',()=>g.rolls.airlockHits>0);up('shift');ready();cross();return
  }
  if(r.id>=39&&r.id<=42){
    form(3);ready();
    if(r.id!==41){
      down('attack');
      until(()=>!g.foes.some(e=>e.type==='Razor')&&!g.pack.includes('Razor'),95);
      up('attack');ready()
    }
    if(r.id===42){
      form(2);ready();walk(110*3.125);down('attack');
      until(()=>!g.foes.length&&!g.pack.length,95);up('attack');ready()
    }
    cross();return
  }
  if(r.id===43){
    form(1);ready();walk(186*3.125);until(()=>!g.rolls.strides);
    face(0);until(()=>!g.rolls.turn);tap('cable');assert(p.swing?.rail);ready();
    assert(g.rolls.gallery);assert.equal(p.y,436-84*2.2);
    // Carryl does not stop spawning here. Leave by the ledge to the right.
    face(980);until(()=>!g.rolls.turn);tap('jump');ready();cross();return
  }
  if(r.id===44){
    form(1);walk(97*3.125);form(3);ready();
    // Fire a single torpedo, then switch to the gun for the emerging swarm.
    down('shift');tap('se');up('shift');until(()=>g.rolls.breached);
    down('attack');until(()=>!g.foes.length&&!g.pack.length,95);up('attack');ready();
    cross();return
  }
  if(r.id===20){
    // Ride across the tar before jumping onto the raised bank in 021.
    const e=g.foes[0];
    form(1);walk(77*3.125);
    until(()=>!g.rolls.strides&&e.dir===-1&&e.x-p.x>=150*3.125&&e.x-p.x<=157*3.125,30);
    tap('jump');until(()=>id()===21);assert(g.rolls.riding);
    until(()=>p.x>=125*3.125);tap('jump');until(()=>!p.air);cross();
    assert.equal(id(),22);return
  }
  if(r.id===22||r.id===23){
    if(r.id===22){
      form(3);walk(112*3.125);until(()=>!g.rolls.strides)
    }else{
      form(1);walk(95*3.125);tap('cable');assert(p.swing?.rail);ready();form(3)
    }
    const score=g.run.score;
    press('attack',()=>!g.foes.length);
    assert.equal(g.run.score,score+(r.id===22?50:100));
    ready();cross();return
  }
  if(r.id===26){
    form(1);walk(194);tap('jump');ready();cross();assert.equal(id(),27);return
  }
  if(r.id===27){
    form(1);down('shift');down('se');until(()=>!g.foes.length,55);up('se');up('shift');ready();cross();return
  }
  if(r.id===24){
    form(1);walk(91*3.125);tap('jump');ready();
    assert.equal(p.y,436-96*2.2);cross();assert.equal(id(),25);
    const score=g.run.score;
    form(3);press('attack',()=>!g.foes.length);ready();
    assert.equal(g.run.score,score+200);assert(!g.has(3));
    form(1);press('right',()=>g.has(3));cross(-1);
    assert.equal(id(),24);assert.equal(p.y,436-96*2.2);
    press('left',()=>p.y>=414);cross();assert.equal(id(),25);assert(p.y>=414);
    form(3);press('torpedo',()=>g.done('seal'));cross();assert.equal(id(),26);return
  }
  if(id()===80){form(1);walk(167);tap('up');ready()}
  if(id()===60)transit();
  fight();ready();if(id()!==60)transit();
  if(r.device==='pressure'){assert(g.done('pressure'));form(3)}
  if(r.device==='alog'){
    form(1);if(id()!==46)use();
    if(r.device==='alog'){
      assert.equal(save().at,id());
      const restored=new Game(1,save());assert.equal(restored.room.id,id());
      assert.equal(restored.run.level,level);assert.equal(restored.p.hp,100)
    }
  }
  if(r.device==='wx'){
    form(1);use(2);
    for(const i of [0,1,3]){tap('use');assert(g.menu);g.select(i)}
  }
  if(r.device==='master'){form(1);use(1,4);assert(g.run.systems[1])}
  if(r.device==='kafka'){
    form(1);walk(r.x-45);until(()=>g.menu?.kind==='kafka');tap('shift');tap('shift');
    until(()=>g.has(5)&&!g.menu)
  }
  if(r.device==='isaak'){
    if(g.rolls.isaak)until(()=>!g.rolls.isaak,30);
    else{form(1);use(0)}
  }
  if(id()===83){
    form(1);press('right',()=>p.y>215);down('shift');press('up',()=>g.rolls.belt);
    up('shift');until(()=>id()===84);return
  }
  if(id()===84){until(()=>id()===85);return}
  if(id()===85){
    assert(g.rolls.mini);
    const steer=(dir,n)=>{down(dir);until(()=>g.rolls.frame>=n,30);up(dir)};
    steer('right',153);steer('left',281);steer('right',366);ready();
    until(()=>Math.abs(g.rolls.poly.x-p.x)>32*3.125);
    const side=g.rolls.poly.x>p.x?1:-1;
    if(side===-1)walk(111*3.125);
    until(()=>!g.rolls.strides);
    until(()=>g.rolls.poly.wall&&g.rolls.frame>=g.rolls.poly.turn+2);
    down('shift');down(side>0?'se':'sw');until(()=>g.done('words'),45);
    up(side>0?'se':'sw');up('shift');ready();walk(244*3.125);
    down('shift');down('up');until(()=>id()===86);up('up');up('shift');return
  }
  if(r.device==='pair'){form(1);use(0);walk(r.pair[1]);tap('use');g.select(0);assert.equal(g.run.pressure,137)}
  if(['blind','cache'].includes(r.device)){walk(r.device==='blind'?137:r.x);drone()}
  if(id()===74||id()===75){
    form(1);walk((id()===74?199:176)*3.125);tap('cable');ready();
    assert(p.y<290)
  }
  if(id()===76){
    form(1);walk(80*3.125);until(()=>!g.rolls.strides);ready();tap('cable');ready();
    if(p.y>275){tap('cable');ready()}
    assert(p.y<275);walk(181*3.125);until(()=>!g.rolls.strides);tap('jump');ready()
  }
  if(id()===82){
    form(1);walk(80);until(()=>!g.rolls.strides);tap('jump');ready();
    assert(g.onCoil());tap('use');assert(!p.air);
    form(2);ready();tap('scout');
    const d=g.drone,z=()=>Math.round((436-d.y)/2.2);
    assert(d&&d.task);
    press('left',()=>d.x<=3.125*38);
    press('up',()=>z()>=145);
    assert(d.contact!=null);
    press('down',()=>z()<=129);
    press('right',()=>!g.drone);ready();
    assert(d.returning&&p.y<215)
  }
  if(id()===110){
    form(1);ready();press('right',()=>p.x>=90*3.125);
    until(()=>!g.rolls.strides);tap('cable');until(()=>id()===127);
    assert(g.done('h4'));until(()=>!g.rolls.portal);return
  }
  if(id()===86){
    until(()=>g.rolls.frame>=4);down('shift');press('up',()=>id()===87);up('shift');return
  }
  if(r.device==='piano'){
    form(1);walk(129*3.125);until(()=>g.menu?.kind==='piano');for(const n of g.notes)tap(String(n+1));assert(g.done('piano'))
  }
  if(id()===108){
    form(3);walk(485);ready();tap('attack');ready();assert.equal(g.run.bulkhead,3);
    for(let n=2;n>=0;n--){tap('torpedo');until(()=>g.run.bulkhead===n);ready()}
    assert(g.done('bulkhead'))
  }
  if(id()===126){
    form(3);walk(500);ready();down('shift');press('up',()=>g.has(99));up('shift');ready()
  }
  if([113,116,119,122].includes(r.id)){
    form(1);walk(216*3.125);until(()=>id()!==r.id);assert(g.rolls.isaak);return
  }
  if(id()===127){form(1);walk(206*3.125);until(()=>id()===111);return}
  if([115,121,124].includes(r.id))form(2);
  cross()
}
function reach(dest){for(let i=0;id()!==dest&&i<135;i++)room();assert.equal(id(),dest)}
function back(dest){
  form(1);
  while(id()!==dest){
    if(id()===88&&p.x>770){form(1);walk(920);tap('up');ready()}
    if(g.crossfire){form(1);cross(-1);continue}
    if(g.room.sweep){const was=id();form(1);down('left');while(id()===was){if(!p.lock&&g.shots.some(s=>Math.abs(p.x-s.x)<185))tap('fork');step()}up('left');continue}
    for(const h of g.room.risks.slice().reverse()){
      if(h[0]==='beam')form(3);
      if(h[0]==='press'){walk(h[1]+74);until(()=>g.hazard(h)>.44&&g.hazard(h)<.48);walk(h[1]-64)}
    }
    cross(-1)
  }
}
reach(29);lift(4);form(1);use();back(29);lift(2);reach(52);form(1);use(0,0);use(1,0);use(2,0);back(29);lift(4);form(1);use();back(29);
lift(1);reach(33);
form(3);walk(154*3.125);until(()=>!g.rolls.strides);ready();
down('shift');press('up',()=>g.done('latch'));up('shift');
form(1);ready();tap('cable');until(()=>id()===34);ready();
reach(49);use();until(()=>id()===29);ready();assert(g.has(5));
lift(3);reach(67);form(1);use(2,1,0,1,0,0,0);assert(g.done('exam'));back(29);
assert(g.has(6));lift(4);reach(62);use();until(()=>id()===29);ready();
lift(0,-1);drone();cross();lift(0);reach(70);form(1);use(0);back(29);
lift(-1);reach(87);
const routeChoice=right=>{
  until(()=>g.menu?.kind==='manifold',21);
  if(right)tap('down');
  tap('shift');assert(!g.menu)
};
walk(60*3.125);until(()=>!g.rolls.strides);tap('jump');
routeChoice(true);routeChoice(true);
for(const [first,last] of [[97,100],[101,105],[92,96]]){
  routeChoice(false);until(()=>id()===first);
  reach(last-1);form(1);
  for(let i=last-1;i<=last;i++){
    if([96,100,104,105].includes(i)){
      walk(g.room.x-(i===96?28:17)*3.125);until(()=>g.menu?.kind==='valve');tap('shift');
    }
    if(i<last)cross()
  }
  back(first);form(1);
  if(first===101){walk(246*3.125);down('shift');press('ne',()=>!!p.swing);up('shift')}
  else{walk(263*3.125);until(()=>!g.rolls.strides);tap('jump')}
  routeChoice(first===92)
}
assert.equal(g.run.pressure,138);
routeChoice(true);routeChoice(true);until(()=>id()===88&&!g.rolls.track);
reach(110);room();assert.equal(id(),127);
reach(128);assert.equal(g.mode.order.length,13);
const signals=new Set();
for(let i=0;i<13;i++){
  until(()=>!g.mode.pause);
  const key=g.mode.order[i];
  assert(!signals.has(key));signals.add(key);
  form(({axe:1,fork:1,jump:1,jupiter:1,cable:1,bite:2,scout:2,hypno:2,flame:2,cannon:3,torpedo:3,radar:3,shield:2})[key]);
  ready();
  if(key==='flame'){down('shift');tap('up');up('shift')}
  else if(key==='scout'){tap(key);if(g.drone)tap(key)}
  else tap(({axe:'attack',jump:'up',bite:'attack',cannon:'attack'})[key]||key);
  ready();
  if(key==='shield')form(1)
}
assert(g.done('arod'));use();assert.equal(g.menu.title,'AROD-8');
assert.equal(g.run.visits.length,130);
assert.equal(g.run.gear.length,12);
for(const r of Object.values(rooms)){
  assert(g.run.visits.includes(r.id));
  if(r.foes.includes('Zlorus'))assert(!g.run.cleared.includes(r.id),'Zlorus carries the player across the tar');
  else if(r.foes.length)assert(g.run.cleared.includes(r.id))
}
console.log('Kronox',level,g.run.visits.length,'rooms,',g.run.cleared.length,'encounters,',g.run.gear.length,'cartridges,',p.hp,'HP,',g.menu.title);
