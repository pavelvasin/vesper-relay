'use strict';
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),abs=Math.abs, dist=Math.hypot;
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('vr.'+k))??d}catch{return d}};
const storeLocal=(k,v)=>{try{localStorage.setItem('vr.'+k,JSON.stringify(v));return true}catch{return false}};
const defaults={left:'KeyA',right:'KeyD',jump:'Space',attack:'KeyJ',dash:'ShiftLeft',bug:'KeyE',cycle:'KeyQ'};
const pref={lang:'en',mute:false,kMusic:58,music:40,effects:72,calm:matchMedia('(prefers-reduced-motion: reduce)').matches,help:true,diff:1,...read('options',{})};
pref.keys={...defaults,...pref.keys};
const T=(en,ru)=>pref.lang==='ru'?ru:en;
const forms=()=>T(['Cyborg','Tank','Dino'],['Киборг','Танк','Дино']);
const sectors=()=>T(['The Drowned Coast','The Living City','Kheops 15000'],['Затопленный берег','Живой город','Хеопс 15000']);
const ground=565;
// Lift coordinates are the midpoint of their travel (left edge, deck height).
// Hazard timing is [left, width, height, period, phase, optional deck height].
// Keep the checkpoint and guardian coordinates stable for existing saves.
const campaign=[
  {art:'coast',end:7560,gaps:[[970,1110],[2350,2530],[3490,3790],[5060,5320]],
   // Turn back from the first lookout for the cache. The second lies above a tidal lift.
   ledges:[[455,447,203],[732,325,179],[481,211,168],
           [1280,449,229],[1570,335,226],[2240,455,157],[2630,444,183],[2880,318,191],
           [3330,441,170],[3880,445,233],[4185,319,248],[4860,448,195],[5405,233,195],
           [5700,432,158],[6220,451,178],[6790,444,190]],
   lifts:[[3550,399,162,108,24,4.8],[5120,345,172,0,93,4.3]],
   hazards:[[2819,90,98,3.6,.1],[4100,88,108,3.4,1.3],[5540,95,110,3.2,2.1]],
   checkpoints:[1900,3880,5410,5950],cores:[[1680,290],[4340,274]],caches:[[563,166],[5510,188]],
   gates:[[2180,'ice'],[3230,'metal'],[4770,'bug',[[-121,331]]],[7320,'code',[0,2,1]]],
   units:[[760,'crawler'],[1280,'fly',360],[1530,'crawler'],[2590,'crawler'],[3000,'tower',318],
          [3360,'fly',348],[3980,'crawler',445],[4260,'fly',256],[4400,'crawler'],[4870,'tower'],
          [5360,'fly',322],[5720,'crawler'],[5860,'tower'],[6720,'crab']]},
  {art:'forest',end:8680,gaps:[[790,1090],[1760,1970],[3090,3480],[4290,4530],[5650,6020],[6670,6890]],
   // The canopy goes over the current. The lower route offers cover under the patrols.
   ledges:[[337,443,196],[621,325,212],[888,204,165],[1155,439,158],[1585,445,175],
           [2050,428,241],[2380,299,215],[2640,446,149],[2960,435,165],[3470,291,218],
           [3780,432,162],[4080,421,179],[4300,304,150],[4680,443,232],[5010,329,241],
           [5550,450,136],[6050,214,186],[6540,435,165],[6940,424,235],
           [7440,441,165],[7720,308,210],[8075,443,148]],
   lifts:[[3200,365,163,126,58,4.6],[5805,349,159,88,60,4.9],[6650,295,163,73,0,3.5]],
   hazards:[[2120,110,117,3.2,.2],[2435,103,132,3.2,1.8],[3690,94,139,3,.8],
            [4710,120,105,3.5,1.7],[6240,92,137,3.1,2.3],[7140,96,116,3,1.2]],
   checkpoints:[1370,3560,5310,6150,7040],cores:[[735,280],[5140,284]],caches:[[965,159],[6145,169]],
   gates:[[1550,'bug',[[-80,372],[-216,258]]],[2860,'ice'],[4020,'metal'],[5500,'code',[2,1,0,1]],
          [6520,'bug',[[-214,380],[-71,287],[-213,157]]],[8460,'code',[1,2,1,0]]],
   units:[[585,'fly',358],[710,'tower'],[1170,'crawler'],[1630,'crawler'],[2060,'tower'],
          [2215,'guard',428],[2440,'fly',240],[2540,'crawler'],[3010,'tower',435],[3390,'fly',265],
          [3820,'guard'],[4220,'fly',383],[4730,'guard',443],[4950,'tower'],[5270,'fly',341],
          [5600,'crawler'],[5980,'fly',301],[6470,'guard'],[6950,'tower'],[7060,'crawler',424],[7900,'moth',339]]},
  {art:'tower',end:11150,gaps:[[780,1020],[1670,2030],[2890,3120],[3870,4280],[5030,5260],[6800,7040],[8200,8420],[9600,9820]],
   // In the citadel, each guardian arena has a different dodge route.
   ledges:[[398,445,176],[659,326,191],[1120,421,177],[1505,438,159],[1900,220,174],
           [2140,440,203],[2420,320,203],[2760,430,164],[3300,439,194],[3750,443,149],
           [4135,305,139],[4380,437,208],[4650,314,141],[4940,439,147],[5350,204,178],
           [5730,442,150],[6240,442,190],[6650,463,171],[7700,405,207],[8050,445,160],
           [8640,436,175],[8910,305,157],[9450,434,180],[9980,458,167],[10700,434,202]],
   lifts:[[1700,355,154,0,112,4],[3960,388,157,96,48,4.4],[5175,345,145,0,99,4.1],
          [7320,412,172,159,25,4.5],[10300,335,155,99,50,4]],
   hazards:[[568,80,154,3.1,0],[1290,71,154,3.1,1.1],[2260,80,144,3,1.7],
            [3405,85,138,2.8,1.6],[4450,102,121,2.8,.2],[5325,86,169,3,2.1],
            [6690,72,122,2.9,.2,463],[7870,75,131,2.8,2.1],[9340,72,142,2.8,1.5]],
   checkpoints:[1230,3200,4380,5520,7100,8500,9860],cores:[[2520,275],[4720,269]],caches:[[1980,175],[5440,159]],
   gates:[[1450,'metal'],[2690,'bug',[[-188,419],[-67,319],[-207,227],[-86,143]]],[3670,'ice'],[4900,'code',[2,0,1,2,0]]],
   units:[[515,'guard'],[775,'fly',270],[1100,'tower'],[1580,'guard'],[1980,'fly',335],[2260,'tower',440],
          [2510,'fly',405],[2800,'guard'],[3350,'tower'],[3570,'fly',291],[3810,'guard',443],[4260,'fly',246],
          [4590,'guard'],[5370,'tower'],[6280,'echo'],[7820,'swarm'],[9210,'ghost',318],[10660,'boss']]}
];
let state='home',modal='',world=null,save=read('checkpoint',null),W=1280,H=720,t=0;
let input={},pressed={},notice='',noticeTime=0,shake=0;
const colors=['#7affeb','#ffd06c','#ff8146'];
function clearKeys(){input={};pressed={}}
function trigger(action,down){if(down&&!input[action])pressed[action]=true;input[action]=down;}
function notify(s,duration=2.3){notice=s;noticeTime=duration}
function newState(){return {level:0,cp:0,cores:[],secrets:[],deaths:0,time:0,defeated:0,clear:false}}
function maxHP(){return 8+Math.floor(world.run.cores.length/2)+Math.floor(world.run.secrets.length/2)}
function persist(){
  save=structuredClone(world.run);
  if(!storeLocal('checkpoint',save))notify(T('Session save only','Сохранение до закрытия игры'));
}
function spawn(run){
  const level=run.level,map=campaign[level],start=run.cp||195;
  run.secrets??=[];
  const terrain=[];
  let last=-150;
  for(let [a,b] of map.gaps){terrain.push([last,ground,a-last]);last=b}
  terrain.push([last,ground,map.end+250-last],...map.ledges);
  const lifts=map.lifts.map(([x,y,w,dx,dy,period])=>{
    const deck=[x,y,w,'lift'];
    terrain.push(deck);
    return {x,y,w,ox:x,oy:y,dx,dy,period,deck};
  });
  const hazards=map.hazards.map(([x,w,h,period,phase,y=ground])=>({
    x,y,w,h,period,phase,kind:['vent','arc','ray'][level],warn:false,active:false
  }));
  const caches=map.caches.map(([x,y],i)=>{
    const id=level*2+i;
    return {x,y,id,found:run.secrets.includes(id)};
  });
  world={run,map,terrain,lifts,hazards,caches,motion:0,time:0,sentinel:null,shots:[],sparks:[],waves:[],loot:[],boss:null,drone:null,won:0,dead:0,
    cam:clamp(start-W*.29,0,map.end-W),shake:0,
    p:{x:start,y:ground,vx:0,vy:0,dir:1,form:0,grounded:true,walk:0,hp:8,inv:1.1,coyote:.1,attack:0,delay:0,dash:0,cool:0,transform:0,angle:0,buffer:0},
    gates:map.gates.map(([x,type,seq])=>{
      const gate={x,type,step:0,music:level===2&&type==='code',note:-1,open:x<start};
      if(type==='bug'){
        gate.node=0;
        gate.nodes=[...seq,[78,175]].map(([dx,y])=>({x:x+dx,y}));
      }else gate.seq=seq;
      return gate;
    }),
    units:map.units.filter(([x])=>x>start-90).map(([x,kind,y])=>{
      const life=({crawler:3,fly:3,tower:5,guard:8,crab:37,moth:46,echo:38,swarm:43,ghost:39,boss:78})[kind];
      const floor=terrain.find(([a,h,len])=>h===(y||ground)&&x>=a&&x<=a+len);
      return {x,kind,ox:x,oy:y||ground,y:y||ground,hp:life,max:life,dir:-1,fire:1+Math.random(),tell:0,anim:x,flash:0,cycle:0,
        left:floor?floor[0]+18:0,right:floor?floor[0]+floor[2]-18:map.end};
    })};
  world.p.hp=maxHP();noticeTime=shake=0;clearKeys();sound.reset();
}
// Drones suspend the world. Keep the platform and its rider on the same clock.
function moveDecks(g,dt){
  g.motion+=dt;
  for(const l of g.lifts){
    const f=Math.sin(2*Math.PI*g.motion/l.period);
    const x=l.ox+f*l.dx,y=l.oy+f*l.dy;
    if(g.p.deck===l.deck){
      g.p.x+=x-l.x;g.p.y+=y-l.y;
    }
    // A rising deck may cross the player's feet between two physics steps.
    l.deck.before=g.p.deck===l.deck?y:l.y;
    l.deck[0]=l.x=x;l.deck[1]=l.y=y;
  }
  for(const a of g.hazards){
    const until=a.period-(g.motion+a.phase)%a.period;
    a.active=until<=.78;
    a.warn=!a.active&&until<=1.53;
  }
}
function playFrom(run){
  spawn(structuredClone(run));state='play';persist();redrawUI();
}
function burst(x,y,c,n=12,speed=160){
  for(let i=0;i<n;i++){
    let a=Math.random()*6.283,v=speed*(.26+Math.random()*.9);
    world.sparks.push({x,y,c,vx:Math.cos(a)*v,vy:Math.sin(a)*v-55,life:.18+Math.random()*.39,r:1.5+Math.random()*3});
  }
}
function wave(x,y,c,r=74){world.waves.push({x,y,c,r,life:.34})}
function shakeBy(n){if(!pref.calm)shake=Math.max(n,shake)}
function changeForm(f){
  const g=world,p=g.p;
  if(g.drone||p.form===f)return;
  p.form=f;p.transform=.26;p.attack=0;p.angle=0;p.delay=Math.min(.1,p.delay);
  sound.play('switch');wave(p.x,p.y-40,colors[f]);burst(p.x,p.y-40,colors[f],17);
}
const center=u=>u.y-({fly:0,crawler:23,guard:44,tower:47,crab:69,moth:0,echo:50,swarm:45,ghost:0,boss:0})[u.kind];
function hit(u,dmg){
  if(u.hp<=0)return;
  const g=world,cy=center(u);
  if(isGuardian(u)&&u!==g.sentinel)return;
  if(u===g.sentinel&&u.brace>0){
    burst(u.x,cy,'#86d9fb',3);return;
  }
  u.hp-=dmg*(pref.diff===0?1.45:1);u.flash=.09;
  burst(u.x,cy,'#ffc66b',6);
  if(u.hp>0)return;
  sound.play('break');shakeBy(u.kind==='boss'?12:4);wave(u.x,cy,'#ff9661',115);burst(u.x,cy,'#ff9d4c',36,256);
  g.run.defeated++;
  if(u===g.sentinel){
    g.sentinel=null;g.shots=g.shots.filter(b=>b.own);g.p.hp=maxHP();
    g.run.cp=u.ox+258;persist();sound.play('win');notify(T('Guardian defeated   /   Saved','Страж повержен   /   Сохранено'));
    return;
  }
  if(u.kind==='boss'){
    g.won=2.2;g.shots=[];g.run.clear=true;persist();sound.play('win');
  }else g.loot.push({x:u.x,y:Math.min(cy,ground-38),life:10});
}
function hurt(n=1){
  const g=world,p=g.p;
  if(p.inv>0||p.dash>0||g.dead||g.won||g.drone)return;
  p.inv=1.05;p.hp-=pref.diff===2?n+1:n;
  shakeBy(7);burst(p.x,p.y-35,'#ff6850',22);sound.play('hurt');
  if(p.hp<=0){p.hp=0;g.dead=1;wave(p.x,p.y-45,'#ff9578',145);sound.play('break')}
}
function unlock(gate){
  gate.open=true;gate.openedAt=world.time;sound.play('get');shakeBy(3);
  for(let y=ground-275;y<ground;y+=32)burst(gate.x,y,'#78ffef',8,240);
  notify(T('Passage clear','Проход открыт'),1.35);
}
function attempt(gate,f){
  if(gate.type==='code'){
    if(gate.music&&gate.playback!==-1)return;
    if(gate.seq[gate.step]===f){gate.step++;sound.play('get');if(gate.step===gate.seq.length)unlock(gate)}
    else {gate.step=0;if(gate.music){gate.playback=0;gate.note=-1}sound.play('bad');notify(T('Sequence reset','Начни последовательность заново'),1.4)}
  }else if(gate.type===(f===1?'metal':f===2?'ice':''))unlock(gate);
}
function attack(){
  const g=world,p=g.p,f=p.form;
  let y=p.y-[48,37,39][f];
  const wall=closestGate(),gate=wall&&wall.x-p.x<155?wall:null;
  if(gate&&gate.type==='code'&&p.dir>0){
    attempt(gate,f);p.delay=.12;p.attack=.18;return;
  }
  p.attack=[.26,.18,.16][f];p.delay=[.32,.31,.115][f];
  sound.play(['axe','shot','fire'][f]);
  if(f===1){
    const target=g.units.filter(u=>u.hp>0&&(!wall||u.x<wall.x)&&(u.x-p.x)*p.dir>-25&&(u.kind==='boss'?u===g.boss:(!isGuardian(u)||u===g.sentinel)&&abs(u.x-p.x)<775)).sort((a,b)=>dist(a.x-p.x,center(a)-y)-dist(b.x-p.x,center(b)-y))[0];
    const a=target?Math.atan2(center(target)-y,Math.max(1,abs(target.x-p.x))):0;
    p.angle=a;g.shots.push({x:p.x+p.dir*23,y,vx:Math.cos(a)*1050*p.dir,vy:Math.sin(a)*1050,life:.83,own:true});
    if(g.run.cores.length>=5)g.shots.push({x:p.x+p.dir*20,y:y+13,vx:Math.cos(a)*1040*p.dir,vy:Math.sin(a)*1040,life:.85,own:true,echo:true});
    if(gate&&gate.type==='metal')unlock(gate);
    shakeBy(1.4);return;
  }
  if(gate&&f===2&&gate.type==='ice')unlock(gate);
  for(const u of g.units){
    if(wall&&!wall.open&&u.x>wall.x)continue;
    if((u.x-p.x)*p.dir>=-30&&abs(u.x-p.x)<(f===2?186:123)+(u.kind==='boss'?55:0)&&abs(center(u)-y)<(f===2?95:118)){
      if(f===2&&u.kind==='guard')u.stagger=1.5;
      hit(u,f===2?.94:3.4);
    }
  }
  if(!f)for(const b of g.shots){
    if(b.own||dist(b.x-p.x,b.y-y)>127)continue;
    const speed=810/dist(b.vx,b.vy);
    b.vx*=-speed;b.vy*=-speed;b.own=true;b.reflected=true;b.life=1.15;
    wave(b.x,b.y,colors[0],45);
  }
}
function closestGate(){return world.gates.find(a=>!a.open)}
function guarding(u){return u.kind==='guard'&&u.fire>.48&&!(u.stagger>0)}
function movePlayer(dt){
  const g=world,p=g.p;
  const dx=Number(!!input.right)-Number(!!input.left);
  let gate=closestGate();
  for(let i=0;i<3;i++)if(pressed['f'+i])changeForm(i);
  if(pressed.cycle)changeForm((p.form+1)%3);
  if(pressed.bug){
    if(gate?.music&&gate.x-p.x<155){gate.playback=0;gate.note=-1;gate.step=0}
    else if(g.drone){g.drone.gate.node=0;g.drone=null}
    else if(p.form===2&&gate?.type==='bug'&&gate.x-p.x<280){
      g.drone={x:p.x+28,y:p.y-48,gate};sound.play('switch');g.shots=g.shots.filter(b=>b.own);
    }else notify(T('Use Dino near a drone lock','Подойди к замку в форме Дино'),1.8);
  }
  if(g.drone){
    const d=g.drone;
    d.x=clamp(d.x+dx*310*dt,d.gate.x-315,d.gate.x+208);
    d.y=clamp(d.y+((input.down?1:0)-(input.jump||input.up?1:0))*290*dt,115,ground-25);
    if(d.x>d.gate.x-14&&d.y>235)d.x=d.gate.x-14;
    const node=gate.nodes[gate.node];
    if(dist(d.x-node.x,d.y-node.y)<39){
      wave(node.x,node.y,colors[0],60);
      if(++gate.node===gate.nodes.length){unlock(gate);g.drone=null}
      else sound.play('tap');
    }
    return;
  }
  moveDecks(g,dt);
  for(let k of ['inv','cool','dash','delay','attack','transform','buffer','coyote'])p[k]=Math.max(0,p[k]-dt);
  if(dx&&p.dash<=0)p.dir=dx;
  if(pressed.jump||pressed.up)p.buffer=.135;
  if(p.grounded)p.coyote=.115;
  if(p.buffer>0&&p.coyote>0&&!p.dash){
    p.buffer=p.coyote=0;p.vy=-(p.form===2?848:p.form===1?680:815);p.grounded=false;
    burst(p.x,p.y,'#d1e4ce',7);sound.play('jump');
  }
  if(pressed.dash&&p.cool<=0){
    p.dash=.185;p.cool=g.run.cores.length>=1?.62:.84;p.vy=0;p.inv=Math.max(p.inv,.21);sound.play('dash');
    burst(p.x,p.y-28,colors[p.form],10);
  }
  if(p.dash>0){
    p.vx=1000*p.dir;p.vy=0;
    for(const u of g.units)if(abs(u.x-p.x)<65&&abs(center(u)-p.y+36)<78&&(!u.lastDash||g.time-u.lastDash>.48)){
      if(gate&&u.x>gate.x)continue;
      if(u.kind==='guard')u.stagger=1.5;
      hit(u,g.run.cores.length>=3?5:2);u.lastDash=g.time;
    }
  }else{
    p.vx+=(dx*[329,263,385][p.form]-p.vx)*Math.min(1,dt*(p.grounded?24:13));
    p.vy=Math.min(1100,p.vy+1840*dt);
  }
  const priorX=p.x;
  let lastY=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;
  const s=g.sentinel;
  p.x=clamp(p.x,g.boss?9825:s?s.ox-690:28,s?s.ox+270:gate?gate.x-42:g.map.end-30);
  const travel=p.grounded?(p.x-priorX)*p.dir:0;
  p.walk+=Math.abs(travel)/22;p.odometer=(p.odometer||0)+travel;
  p.stride=Math.abs(travel)>dt*7?1:Math.max(0,(p.stride||0)-8*dt);
  p.grounded=false;p.deck=null;
  for(const deck of g.terrain){
    const [x,h,len]=deck;
    if(p.x>x-14&&p.x<x+len+14&&p.vy>=0&&lastY<=(deck.before??h)+.2&&p.y>=h){
      if(p.vy>460)burst(p.x,h-3,'#b5d9cb',8,130);
      p.y=h;p.vy=0;p.grounded=true;
      p.deck=deck[3]==='lift'?deck:null;
    }
  }
  for(const a of g.hazards){
    if(a.active&&p.x>a.x-12&&p.x<a.x+a.w+12&&p.y>a.y-a.h&&p.y-68<a.y)hurt();
  }
  if(p.y>735){
    p.inv=0;p.dash=0;hurt(2);
    let ledge=g.terrain.find(([x,h,l])=>h===ground&&x>p.x);
    let previous=g.terrain.filter(([x,h,l])=>h===ground&&x+l<p.x).at(-1);
    p.x=previous?previous[0]+previous[2]-70:ledge?.[0]+56||200;p.y=ground;p.vx=p.vy=0;p.grounded=true;
  }
  if(g.dead)return;
  if(gate?.music&&gate.x-p.x<155){
    if(gate.playback===undefined)gate.playback=0;
    if(gate.playback>=0){
      gate.playback+=dt;
      const n=Math.floor((gate.playback-.46)/.72);
      if(n>=gate.seq.length){gate.playback=-1;gate.note=-1}
      else if(n>=0&&gate.note!==n){gate.note=n;sound.play('note'+gate.seq[n])}
    }
  }
  if((input.attack||pressed.attack)&&p.delay<=0&&p.dash<=0){
    if(gate?.type!=='code'||gate.x-p.x>=155||p.dir<0||pressed.attack)attack();
  }
  for(const cp of g.map.checkpoints)if(p.x>=cp&&cp>g.run.cp){
    g.run.cp=cp;p.hp=maxHP();sound.play('get');notify(T('ALOG   /   Saved · Hull restored','ALOG   /   Сохранено · Броня восстановлена'));persist();
  }
  g.map.cores.forEach(([x,y],i)=>{
    const id=g.run.level*2+i;
    if(!g.run.cores.includes(id)&&dist(p.x-x,p.y-y-45)<57){
      g.run.cores.push(id);p.hp=maxHP();sound.play('get');burst(x,y,'#ffe489',26);wave(x,y,'#ffd06c',120);
      notify('KYO   '+g.run.cores.length+' / 6   ·   '+upgrade(g.run.cores.length));persist();
    }
  });
  for(const cache of g.caches){
    if(cache.found||dist(p.x-cache.x,p.y-45-cache.y)>=52)continue;
    cache.found=true;g.run.secrets.push(cache.id);
    p.hp=maxHP();p.inv=3;sound.play('get');
    burst(cache.x,cache.y,'#ffc169',32);wave(cache.x,cache.y,'#ffdd88',120);
    const n=g.run.secrets.length;
    notify(T('Cache ','Тайник ')+n+' / 6   ·   '+(n%2?T('Shield 3 s','Щит 3 с'):T('+1 armor · Shield 3 s','+1 броня · Щит 3 с')));
    persist();
  }
  if(p.x>=g.map.end-92&&g.run.level<2){
    const next={...g.run,level:g.run.level+1,cp:0};
    spawn(next);persist();story();sound.play('win');
  }
}
function enemyShot(u,spread=0){
  const g=world,p=g.p,cy=center(u),speed=(u.kind==='boss'?330:262)*[.76,1,1.18][pref.diff];
  let a=Math.atan2(p.y-38-cy,p.x-u.x)+spread;
  g.shots.push({x:u.x,y:cy,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:3.4,own:false});
}
function upgrade(count){
  return count===1?T('Faster dash','Быстрый рывок'):count===3?T('Impact dash','Ударный рывок'):count===5?T('Twin cannon','Двойная пушка'):T('+1 armor','+1 броня');
}
function isGuardian(u){return ['crab','moth','echo','swarm','ghost'].includes(u.kind)}
function guardAI(u,dt){
  const g=world,p=g.p,air=u.kind==='moth';
  if(g.sentinel&&g.sentinel!==u)return;
  if(!g.sentinel){
    if(p.x<u.ox-610)return;
    g.sentinel=u;u.fire=1.75;u.lunge=u.brace=0;u.phase=0;noticeTime=0;
  }
  u.phase+=dt;
  u.fire-=dt;
  if(u.brace>0)u.brace-=dt;
  if(u.kind==='echo'){
    // The double borrows the player's stance but attacks on its own clock.
    u.y=ground-Math.min(176,Math.max(0,ground-p.y))*.88;
    u.x+=clamp(u.ox-220+(u.ox-175-p.x)*.62-u.x,-292,292)*dt;
    u.form=p.form;
    if(u.fire<=0){
      for(let j=-1;j<=1;j++)enemyShot(u,j*.32);
      u.fire=1.53;sound.play('pulse');
    }
    if(abs(u.x-p.x)<67&&abs(u.y-p.y)<77)hurt();
    return;
  }
  if(u.kind==='swarm'){
    u.x=u.ox-175+Math.sin(u.phase*1.58)*228;
    u.y=ground-44-Math.cos(u.phase*3)*19;
    if(u.fire<=0){
      u.brace=.8;u.fire=2.4;sound.play('bad');
      for(let i=0;i<7;i++){
        let a=Math.PI+i*Math.PI/6;
        g.shots.push({x:u.x,y:center(u),vx:Math.cos(a)*222,vy:Math.sin(a)*222,life:3.8,own:false});
      }
    }
    if(abs(u.x-p.x)<85&&p.y>ground-95)hurt();
    return;
  }
  if(u.kind==='ghost'){
    if(u.fire<=0){
      u.x=u.ox-(p.x>u.ox-250?520:-105);
      u.brace=.52;u.fire=2.14;u.cycle++;
      burst(u.x,u.y,'#bf96ff',25);sound.play('switch');
    }
    u.y=327+Math.sin(u.phase*2.4)*95;
    if(u.fire<=1.26&&u.fire+dt>1.26){
      for(let j=-2;j<=2;j++)enemyShot(u,j*.19);
      sound.play('pulse');
    }
    return;
  }
  if(u.lunge>0){
    u.lunge-=dt;u.x+=(u.target-u.x)*dt*5.7;
    if(air)u.y+=(493-u.y)*dt*7;
    if(u.lunge<=0){wave(u.x,ground-26,'#ff7a37',84);shakeBy(4);burst(u.x,ground,'#ffad54',15)}
  }else if(air){
    u.x+=(u.ox-150+Math.sin(u.phase*1.85)*240-u.x)*dt*3;
    u.y+=(313+79*Math.cos(u.phase*2.8)-u.y)*dt*3;
  }else if(u.fire>.8){
    u.x+=Math.sign(p.x-u.x)*dt*51;
  }
  if(u.fire<.63&&u.fire+dt>=.63&&u.cycle%2===0){
    u.target=clamp(p.x+u.dir*58,u.ox-595,u.ox+205);sound.play('bad');
  }
  if(u.fire<=0){
    if(u.cycle%2===0){
      u.lunge=.62;u.brace=.66;u.fire=1.9;sound.play('dash');
    }else{
      for(let j=-2;j<=2;j++)enemyShot(u,j*(air?.27:.21));
      u.fire=u.hp<u.max*.5?1.42:1.94;sound.play('pulse');
    }
    u.cycle++;
  }
  if(dist(u.x-p.x,center(u)-p.y+39)<(u.lunge>0?104:83))hurt(u.lunge>0?2:1);
}
function fight(dt){
  const g=world,p=g.p,gate=closestGate();
  for(const u of g.units){
    if(u.hp<=0)continue;
    u.flash=Math.max(0,u.flash-dt);u.anim+=dt;
    if((u!==g.boss&&u!==g.sentinel&&abs(u.x-p.x)>830)||gate&&u.x>gate.x)continue;
    const dx=p.x-u.x,r=abs(dx),dir=Math.sign(dx)||1;
    u.dir=dir;
    const previous=u.x;
    const measure=()=>{
      u.odometer=(u.odometer||0)+(u.x-previous)*dir;
      u.stride=Math.abs(u.x-previous)>.0001?1:Math.max(0,(u.stride||0)-9*dt)
    };
    if(isGuardian(u)){guardAI(u,dt);measure();continue}
    if(u.stagger>0)u.stagger-=dt;
    if(u.kind==='crawler'||u.kind==='guard'){
      if(r<478&&r>33&&!(u.stagger>0))u.x=clamp(u.x+dir*dt*(u.kind==='guard'?102:135),Math.max(u.left,u.ox-435),Math.min(u.right,u.ox+435));
    }
    measure();
    if(u.kind==='fly'){
      const dive=g.run.level===1?clamp(1-u.fire/.77,0,1):0;
      const height=u.oy+Math.sin(u.anim*2.6)*43;
      u.y+=(height+(476-height)*dive-u.y)*Math.min(1,dt*9);
      u.x=u.ox+Math.cos(u.anim*1.8)*(g.run.level===2?126:75);
    }
    if(u.kind==='boss'){
      if(!g.boss&&p.x<9865)continue;
      if(!g.boss){g.boss=u;u.fire=1.6;noticeTime=0}
      u.x=10640+Math.sin(u.anim*.94)*312;
      u.y=320+Math.cos(u.anim*1.7)*92;
      if(u.beam>0){
        u.beam-=dt;
        if(u.beam<.26&&u.beam>0&&p.y>ground-72)hurt(2);
      }
    }
    if(r<(u.kind==='boss'?91:50)&&abs(center(u)-p.y+38)<(u.kind==='boss'?92:55))hurt();
    if(u.kind==='crawler'||(r>612&&u.kind!=='boss'))continue;
    u.fire-=dt;
    if(u.follow>0){
      u.follow-=dt;
      if(u.follow<=0){enemyShot(u);sound.play('pulse')}
    }
    if(u.fire<=0){
      u.cycle++;
      if(u.kind==='boss'){
        if(u.cycle%4===0){u.beam=1.42;sound.play('bad')}
        else for(let j=-2;j<=2;j++)enemyShot(u,j*(u.hp<39?.23:.32));
        u.fire=u.hp<39?1.25:1.65;
      }else{
        enemyShot(u);
        if(u.kind==='guard')enemyShot(u,.26);
        if(u.kind==='tower'){
          if(g.run.level===1)u.follow=.38;
          if(g.run.level===2){enemyShot(u,-.25);enemyShot(u,.25)}
        }
        u.fire=u.kind==='tower'?1.65:2.13;
      }
      sound.play('pulse');
    }
  }
  g.units=g.units.filter(u=>u.hp>0);
  for(const b of g.shots){
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    if(gate&&!gate.open&&b.x>=gate.x&&b.own){
      b.life=0;if(gate.type==='metal'&&!b.reflected)unlock(gate);continue;
    }
    if(b.own){
      for(const u of g.units){
        if(u.kind==='boss'&&!g.boss)continue;
        if(dist(u.x-b.x,center(u)-b.y)<(u.kind==='boss'?84:isGuardian(u)?80:45)){
          const block=!b.reflected&&guarding(u)&&u.dir*b.vx<0;
          if(block)burst(b.x,b.y,'#78f5ff',6);
          hit(u,b.reflected?5:(b.echo?1.1:2.55)*(block?.33:1));
          b.life=0;break;
        }
      }
    }else if(abs(b.x-p.x)<22&&abs(b.y-p.y+36)<37){hurt();b.life=0}
  }
  g.shots=g.shots.filter(b=>b.life>0);
  for(const l of g.loot){
    l.life-=dt;if(dist(l.x-p.x,l.y-p.y+35)<110&&p.hp<maxHP()){p.hp++;l.life=0;sound.play('tap');wave(l.x,l.y,'#71ffe7',50)}
  }
  g.loot=g.loot.filter(l=>l.life>0);
}
function step(dt){
  const g=world;
  g.time+=dt;g.run.time+=dt;noticeTime-=dt;shake=Math.max(0,shake-dt*28);
  if(g.dead||g.won){
    const done=g.won>0;
    if(done&&Math.random()<.18)burst(g.boss.x+Math.random()*200-100,g.boss.y+Math.random()*150-75,'#ffaa61',18,330);
    if((done?(g.won-=dt):(g.dead-=dt))<=0){
      if(done){state='end';redrawUI()}
      else {g.run.deaths++;spawn(g.run);persist();notify(T('ALOG   /   Link restored','ALOG   /   Связь восстановлена'))}
      return;
    }
  }else{
    movePlayer(dt);if(world!==g)return;
    if(!g.drone&&!g.dead)fight(dt);
  }
  pressed={};
  let target=g.boss?Math.max(9730,Math.min(g.p.x-W*.32,11120-W)):g.p.x-W*.31;
  if(g.sentinel)target=g.sentinel.ox-190-W*.5+clamp((g.p.x-g.sentinel.ox+190)*.45,-135,135);
  g.cam+= (clamp(target,0,g.map.end-W)-g.cam)*(1-Math.exp(-8*dt));
  for(let s of g.sparks){s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=620*dt}
  for(let v of g.waves)v.life-=dt;
  g.waves=g.waves.filter(v=>v.life>0);g.sparks=g.sparks.filter(s=>s.life>0).slice(-235);
  sound.tick(g.time,!!g.boss||!!g.sentinel,g.run.level);
}
