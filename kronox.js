'use strict';
const KYO={
  1:['Battle axe','Боевой топор'],2:['Magnetic grapple','Магнитный трос'],3:['X44 torpedo','Торпеда X44'],
  5:['Cyberstyx 007','Киберстикс 007'],6:['Globos shield','Щит «Глобос»'],7:['Bio-Hypnotix','Биогипнотикс'],
  8:['Jupiter Alpha','Юпитер Альфа'],21:['POL4 radar','Радар ПОЛ4'],35:['Fortran alcohol','Спирт Фортрана'],
  41:['Bionic inverter','Бионический инвертор'],64:['Multilens','Мультилинза'],99:['Turbo Mutant','Турбомутант']
};
const MachineNames=()=>T(['Cyborg','Dino','Tank'],['Киборг','Дино','Танк']);
const KRank={Djabame:30,Gromx:12,Gromlo:9,Gromalin:45,Buzzy:15,Khoelmos:112,Zlorus:53,
  XYL4:32,XYL5:34,XYLO1:101,Chic:40,Harp:55,Grouch:70,Carryl:20,Drax:30,Razor:40,Blinzx:50,Rolo:50,
  POL4:1000,Cervax:100,Blacky:150,Polyglot:5,Zombie:58,Robodroop:500,Cracouzak:200,Vopapiersvp:200,
  AK48:200,Sauron7:200,Boozl:200,Skudar:200,Gosby:1000,Termitator:5000,Double:250};
const KFLOOR=399;
const KBody=[[],[[-6,6,0,62]],[[-9,14,0,49],[-37,-9,4,10],[5,27,44,59]],[[-11,12,0,54]]]
  .map(parts=>parts.map(([l,r,b,t])=>[KX(l),KX(r),b*2.2,t*2.2]));
// Gameplay frames normally take three 50 Hz ticks. Effects can add individual ticks.
const FRAME=.06;
// Last walkable centre before the boss collision barrier.
const KBossEdge={81:210,94:197,113:94,116:96,118:166,119:94,122:94,125:172};
const KArc=[[0,0,0],[2,0,0],[3,9,40],[4,34,52],[5,60,43],[5.5,85,28],[6,110,13],[7,121,7],[8,128,0]];
function jumpAt(frame){
  let i=1;
  while(i<KArc.length-1&&frame>KArc[i][0])i++;
  const [a,x,y]=KArc[i-1],[b,u,v]=KArc[i],f=clamp((frame-a)/(b-a),0,1);
  return [KX(x+(u-x)*f),2.2*(y+(v-y)*f)]
}
function support(r,x){
  const y=KGround(r,clamp(x,0,999));
  return y===625?Math.min(KGround(r,x-KX(6)),KGround(r,x+KX(6))):y
}
function exposed(e){
  const n=e.frame??0;
  switch(e.type){
    case 'Double':return !!e.online;
    case 'Sauron7':return e.open>0;
    case 'AK48':case 'Robodroop':return n>=4;
    case 'Gosby':return e.phased===false;
    case 'Termitator':return n>=4&&!(e.closed>0);
    default:return true
  }
}
// Bit = open. Main pair, A, B and C in that order.
function airState(n){
  const open=bit=>Boolean(n&(1<<bit));
  const rupture=open(3)&&(open(2)||open(5)||(open(0)&&open(4)));
  const raised=open(3)&&open(0)&&open(7)&&!open(1)&&!open(6);
  return {rupture,raised}
}
const zoneTitle=z=>({marsh:T('Kronox wetlands','Болота Кронокса'),city:T('City of machines','Город машин'),
  cave:T('Carryl caves','Пещеры кэррилов'),forge:T('Underground foundry','Подземный завод'),kheops:T('Kheops 15000','Хеопс 15000')})[z];
const KSave=()=>{const s=read('kronox.3',null);return s&&Atlas[s.at]?.device==='alog'&&Array.isArray(s.gear)?s:null};
class Kronox {
  constructor(level=1,restore=null,seed){
    this.run=restore?structuredClone(restore):{at:1,level,gear:[],visits:[],cleared:[],done:[],floor:1,pressure:98,revision:33,patrolLevel:1,systems:[true,false,true,false],
      score:0,playTime:0};
    if(!this.run.revision){
      this.run.revision=31;this.run.floor=[1,2,4,3,0][this.run.floor]??this.run.floor;this.run.pressure=this.done('pressure')?137:98;
      if(this.run.at===46||this.run.at===53)this.run.done=this.run.done.filter(k=>k!=='boots')
    }
    const s=this.run;
    if(s.revision<32){
      s.patrolLevel=1;s.systems=[true,this.done('trap')||this.done('open'),true,false];s.revision=32;
      if(this.done('exam')&&!this.has(6))s.gear.push(6);
      if(!this.done('arod'))s.gear=s.gear.filter(k=>k!==99);
      if(s.at>=72&&s.at<=128&&(!this.has(21)||!this.has(41)))s.legacyWX=true
    }
    // Before 3.3 the early Jupiter pickup was assigned to an unrelated trap.
    if(s.revision<33){
      if(s.at>9&&s.at<129&&!this.has(8))s.gear.push(8);
      s.revision=33
    }
    if(restore){
      s.seed=(s.patrolSeed??s.seed)&65535;
      delete s.patrolSeed
    }else{
      // DOS used the low word of the BIOS time-of-day tick counter.
      const now=new Date();
      const ms=((now.getHours()*60+now.getMinutes())*60+now.getSeconds())*1000+now.getMilliseconds();
      s.seed=(seed??Math.floor(ms*0x1800b0/86400000))&65535;
      // The player object starts four passes before the first room is active.
      for(let i=0;i<4;i++)this.nextRandom(10)
    }
    s.targets??={};
    this.p={form:1,x:190,y:KFLOOR,dir:1,hp:100,walk:0,guard:0,inv:0,morph:0,lock:0,stun:0,attack:0};
    this.keys=new Set();this.time=0;this.menu=null;this.message='';this.until=0;
    this.enter(this.run.at,restore?Atlas[this.run.at].x:185);
    if(s.legacyWX&&(!this.has(21)||!this.has(41))){
      const install=()=>{
        for(const n of [21,41])if(!this.has(n))this.acquire(n);
        delete s.legacyWX
      };
      this.panel('WX01',T('Older save beyond the lift. Install missing Z21 and Z41 for the pyramids? Z41 reverses horizontal controls.','Старое сохранение за лифтом. Загрузить недостающие Z21 и Z41 для пирамид? Z41 инвертирует управление по горизонтали.'),
        [[T('Install','Загрузить'),install],[T('Skip','Пропустить'),null]])
    }
  }
  has(k){return this.run.gear.includes(k)}
  done(k){return this.run.done.includes(k)}
  flag(k){if(!this.done(k))this.run.done.push(k)}
  tell(s,len=2.6){this.message=s;this.until=this.time+len}
  nextRandom(n){
    const s=this.run;
    s.seed=(Math.imul(s.seed,0x7ab7)+0xf881)&65535;
    return Math.floor(s.seed*n/65536)
  }
  // Room effects, enemies and the player share one stream. In the original,
  // a change in a background animation could change the next attack.
  roomRolls(n){
    const id=this.room.id,q=this.rolls;
    if(n<4)return;
    if(id<=25||id>=129){
      if(n>=8&&[2,3,4,5,6,8,9,11,12,16,17,18,19,20,21,22,23,24,129,130].includes(id))this.nextRandom(100);
      if(id===10&&n>=(q.splash??8)){
        this.nextRandom(10);this.nextRandom(15);q.splash=n+4*(1+this.nextRandom(6))
      }
      if(n%2)return;
      if(id===129&&n>=(q.ripple??4))q.ripple=n+(this.nextRandom(21)?2:10);
      if(id===1&&n>=8&&(q.dive==null||n<q.dive||n>=q.dive+34)){
        this.nextRandom(15);
        if(n===8)q.dive=98+2*this.nextRandom(35)
      }
      if(n===4&&[22,23,25].includes(id)){this.nextRandom(2);this.nextRandom(id===22?135:id===23?130:140)}
      if([1,2,3,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20].includes(id)){
        if(n===4)this.nextRandom(2);
        if(!this.nextRandom(75)){
          this.nextRandom(2);this.nextRandom(2);this.nextRandom(50)
        }
        if(id===1||id===6||id===19){
          if(n===4){this.nextRandom(2);this.nextRandom(id===19?60:40)}
          if(!this.nextRandom(50)){
            const type=this.nextRandom(4);this.nextRandom(2);
            if(!type)this.nextRandom(2)
          }
        }
      }
    }else if(id===30&&n>=8&&n%2===Number(this.intercept)){
      for(let i=0;i<3;i++){this.nextRandom(92);this.nextRandom(26)}
    }else if(n>=7&&[72,73,75,76,77,78,79,80,81,86,89,90,93,94,95,96,98,99,100,102,103,104,105,109].includes(id)){
      this.nextRandom(25);this.nextRandom(120)
    }else if(id>=111&&id<=128){
      if(id===112&&!this.notes&&!this.done('piano')){
        const p=this.p;
        const idle=p.form===1&&!p.air&&!p.move&&!p.attack&&!p.morph&&!p.swing&&p.x>=KX(144)&&p.x<KX(176);
        if(!idle)q.listen=null;
        else{
          q.listen??=n;
          if(n-q.listen===11){q.listen=null;this.piano()}
        }
      }
      // The three pyramid lights have independent 12/16-frame cycles.
      for(let i=0;i<3;i++)if(n===q.lights[i]){
        const fixed=!this.nextRandom(10)&&[112,115,118,121].includes(id);
        if(fixed)this.nextRandom(5);
        else{this.nextRandom(320);this.nextRandom(110)}
        q.lights[i]+=this.nextRandom(2)&&!fixed?12:16
      }
      // AROD-7 draws one signal at a time, after the pyramid lights.
      const m=this.mode;
      if(m?.type==='final'&&m.pick!=null&&n>=m.pick&&!this.p.attack&&!this.p.air&&!this.drone){
        const count=m.order.length-m.index;
        const slot=m.index+(count===1?0:this.nextRandom(count));
        const [key]=m.order.splice(slot,1);
        m.order.splice(m.index,0,key);m.pick=null
      }
    }
  }
  playerRolls(n){
    const p=this.p,q=this.rolls,id=this.room.id;
    if(n>=5&&(id>=48&&id<=52||id===67))this.nextRandom(10);
    if(q.listen!=null&&n>=q.listen+5){
      if(n===q.listen+5)this.nextRandom(10);
      return
    }
    if(n>=q.hero||q.hit){
      const action=q.action,t=n-q.started;
      if(action==='jupiter'&&t>=10&&t<=42&&(t-10)%4===0){
        this.nextRandom(85);this.nextRandom(16)
      }
      const roll=this.nextRandom(10);
      if(!roll&&p.form===1&&!p.air&&!p.swing&&p.move&&!p.hiccup&&this.has(35))p.hiccup=6*FRAME;
      if(action==='jump'&&t===0)this.nextRandom(3);
      if((action==='axe'&&t===5||action==='fork'&&t===3)&&!this.nextRandom(3))this.nextRandom(3);
      if(action==='jupiter'&&t>=52&&t<=58)this.nextRandom(4);
      const fast=q.morph>0||action==='jump'&&t<8||action==='fork'&&t<12||
        action==='axe'&&(t<6||t>=12&&t<15)||(action==='flame'||action==='tail')&&t>=2&&t<11;
      q.hit=false;
      q.hero=n+(fast?1:p.guard?4:2);
      if(q.morph>0)q.morph--;
      if(this.drone)q.launch??=n+(p.guard?16:8)
    }
    if(!this.drone)q.launch=null;
    if(this.drone&&q.launch!=null&&n>=q.launch){
      if(n>=q.launch+16&&!this.vector().some(Boolean)){this.nextRandom(3);this.nextRandom(3)}
      this.nextRandom(2)
    }
  }
  acquire(k){
    if(!this.has(k)){this.run.gear.push(k);this.run.score+=100;sound.play('get')}
    this.tell('KYO Z'+k+'  ·  '+T(...KYO[k])+(k===41?T(' • Left and right reversed',' • Вправо и влево поменялись местами'):''))
  }
  enter(id,x){
    const r=this.room=Atlas[id],s=this.run,p=this.p;
    this.rolls={frame:-1,hero:4,lights:[7,8,9]};this.notes=null;
    if(!s.visits.includes(id))s.visits.push(id);
    this.probe=null;this.age=0;this.dropX=r.drop&&s.cleared.includes(id)?640:null;this.shots=[];this.sparks=[];this.mode=null;this.drone=null;this.menu=null;
    this.vents=new Map();this.barrel=null;
    this.message='';this.until=0;this.lastAction='';this.arrow=0;
    Object.assign(p,{discharge:0,x,y:KFLOOR,vy:0,vx:0,air:false,move:0,arc:null,stride:0,odometer:0,attack:0,stun:0,lock:0,swing:null,inv:.7,guard:0,
      hiccup:0,hiccupLift:0});
    this.pack=s.cleared.includes(id)?[]:[...r.foes];this.foes=[];this.spawnWait=0;
    if(id===129&&x===46)p.x=89;
    if(id===10&&!this.has(8))this.tell(T('Return to 009 for Jupiter Alpha. You will need it at the fifth pyramid.','Вернись на 009 за «Юпитером». Без него не пройти пятую пирамиду.'),8);
    if(id===1)this.tell(T('Kenrae online. Reach the city beyond the marsh.','Кенрай на связи. За болотами нас ждёт город.'),4);
    if(id===29)this.tell(T('Use ↑ ↓ to select a floor. Walk left or right to exit.','Выбери этаж стрелками ↑ ↓ и выйди влево или вправо.'),4);
    if(id===71)p.dir=-1;
    if(id===108)s.bulkhead??=3;
    this.bubble=id===126&&!this.has(99)?{x:500,y:KZ(128),fall:0}:null;
    if(id===128&&!this.done('arod'))this.finale();
    if(id===54)this.tell(T('Jump from the edge into the space boots','Прыгни с края к космоботинкам'),3);
    if(id===91&&airState(s.pressure).raised)this.flag('pressure');
    if(id===34&&x===500)p.x=310;
    if(id===14&&x<90)p.x=17;
    if(id===71)p.x=KX(282);
    if(id===54&&x>850)p.x=88;
    if(id===63&&x<100){p.jet=true;p.y=KZ(68);p.air=true;p.vy=0}
    else{
      p.jet=false;p.y=KGround(r,p.x);
      if(p.y>555){const deck=r.decks.find(([,b])=>b>p.x)||r.decks.at(-1);p.x=clamp(p.x,deck[0]+4,deck[1]-4);p.y=deck[2]}
    }
    if(this.underRoof(p.x,p.y,p.form)&&!this.underRoof(p.x,p.y,3))p.form=3;
    this.intercept=false;this.pit=false;this.radarUntil=0;this.helmet=false;this.podX=id===107&&this.done('cap')?s.capX:null;
    this.targets=(r.targets||[]).map(([x,z,hp,loot])=>{
      const key=id+'-'+x;
      return {key,x:KX(x),y:KZ(z),hp:s.targets[key]??hp,loot,points:hp*5,
        bounds:hp===2?[-7,8,-9,6]:[-4,5,-6,6]}
    });
    // Buzzy guards the nests. Only the destructible nests count towards the exit.
    this.swarm=null;
    if(r.targets){
      this.pack=[];
      this.swarm={frame:-1,ready:0,source:-1,flame:-1,first:id===8?[14]:[13,11,9,6]}
    }
    this.spawn();
    this.jupiter=id===9&&s.jupiterDown&&!this.has(8)?{x:KX(111),y:KZ(25)}:null;
    if(r.sweep)this.sweepWait=1.7;
    if(r.unknown)this.tell(T('Colony detected • count unknown','Колония • число врагов неизвестно'));
    this.edgeWait=.25;this.platformX=this.ferry();
  }
  spawn(){
    if(!this.pack.length)return;
    const type=this.pack.shift(),rank=KRank[type],aerial=['Gromlo','Buzzy','Drax','Blinzx','Rolo','Cervax','Boozl','Gosby'].includes(type);
    const staticGun=['XYL4','XYL5','XYLO1','Djabame','Blacky','Robodroop','Vopapiersvp','Sauron7','AK48','Skudar','Boozl','Termitator','POL4','Cervax'].includes(type);
    const max=type==='Double'?100:Math.round((rank>500?65:rank>160?42:rank>65?26:rank>20?16:10)*(1+.14*(this.run.level-1)));
    const anchor=({Djabame:772,Gromx:778,Rolo:253,Carryl:735,Blacky:847,Robodroop:772,
      Vopapiersvp:500,AK48:500,Sauron7:500,Boozl:500,Skudar:813,Polyglot:900,POL4:KX(this.intercept?330:60)})[type]||800;
    const x=this.p.x>540&&type!=='POL4'?1000-anchor:anchor;
    this.foes.push({type,rank,x,origin:x,y:aerial?244:KFLOOR-64,dir:x>this.p.x?-1:1,clock:0,aerial,staticGun,max,hp:max,
      fire:1.4,flash:0,delay:0,freeze:0,serial:0,form:1});
    if(type==='POL4')this.foes.at(-1).clock=-(this.intercept?6:4)*FRAME;
  }
  burst(x,y,color,n=12){
    for(let i=0;i<n;i++){
      const a=Math.random()*6.28,v=60+Math.random()*220;
      this.sparks.push({x,y,dx:v*Math.cos(a),dy:v*Math.sin(a)-55,color,life:.25+Math.random()*.33})
    }
  }
  ferry(){
    const r=this.room;if(!r.platform)return -1000;
    const f=(Math.floor(this.age/.06)+2)%64;
    return KX(161+Math.abs(f-32)*3)
  }
  underRoof(x,y,form){
    const height=[0,62,59,49][form]*2.2;
    return this.room.ledges.some(([l,r,b,t])=>x+KX(6)>=l&&x-KX(6)<r&&y>t&&y-height<b-1)
  }
  hazard(h){return h[0]==='fire'?(this.vents.get(h[1])??.94):((this.age+h[3])%h[2])/h[2]}
  mirror(){
    const e=this.foes[0];return e?.type==='Double'?e:null
  }
  startMirror(e){
    if(e.boot!=null||this.p.air)return;
    if(this.p.x<KX(70)||this.p.x>=KX(90))return this.tell(this.weakness(e));
    e.boot=e.clock;e.x=1000-this.p.x;e.form=this.p.form;
    this.keys.clear();this.shots=[];this.until=0;sound.play('switch')
  }
  change(n){
    const p=this.p;
    if(p.discharge>0||p.morph>0||p.stun>0||p.air||p.swing||this.drone||this.menu||p.form===n||p.charging)return;
    if(this.underRoof(p.x,p.y,n))return this.tell(T('Low passage','Низкий проход'));
    if(n!==3&&this.room.id===91&&p.x>=714&&p.x<=880)return this.tell(T('Clear the hatch first','Сначала выезжай из-под затвора'));
    if(this.helmet){
      this.helmet=false;this.podX=p.x+KX(10);
      this.flag('cap');this.run.capX=this.podX;
      this.tell(T('Visor clear • move on','Обзор свободен • можно идти дальше'))
    }
    this.rolls.morph=7;this.rolls.action=null;
    p.guard=0;p.oldForm=p.form;p.form=n;p.morph=.24;p.lock=.24;p.attack=0;sound.play('switch');
    if(this.mirror()?.online)this.mirror().form=n;
    this.burst(p.x,p.y-78,'#8af5ec',22)
  }
  bossEdge(){
    const edge=KBossEdge[this.room.id];
    return edge&&this.foes.some(e=>e.hp>0)?KX(edge):Infinity
  }
  sampleCombat(dir,dt){
    // DOS resolves attacks against the last completed step, not a partial stride.
    const p=this.p,edge=this.bossEdge();
    if(!Number.isFinite(edge)&&this.room.id!==121){this.probe=null;return dir}
    const q=this.probe??={},frame=Math.floor(this.age/FRAME+1e-8);
    const start=2*Math.floor((this.age-dt)/(2*FRAME)+1e-8);
    q.x=p.x;q.y=p.y;q.dir=p.dir;q.form=p.form;q.air=p.air;
    if(p.arc)q.jump??={x:p.x,y:p.y,dir:p.arc.dir,start};
    if(q.jump){
      const j=q.jump,t=frame-j.start-2;
      if(t<=8){
        const [x,z]=jumpAt(t);
        q.x=j.x+j.dir*x;q.y=j.y-z;q.air=z>0;q.walk=null;
        return dir
      }
      q.jump=null
    }
    if(!dir||p.air){q.walk=null;return dir}
    if(q.walk?.dir!==dir||q.walk.form!==p.form){
      q.walk={x:p.x,start,form:p.form,dir,turn:p.dir!==dir?8:0}
    }
    const w=q.walk,t=frame-w.start;
    const stride=KX(p.form===3?4:8);
    const count=Math.max(0,Math.floor((t-w.turn-1)/2));
    const steps=dir<0?count:Math.min(count,Math.max(0,Math.floor((edge-w.x)/stride)));
    q.x=w.x+dir*stride*steps;
    q.dir=w.turn&&t<=6?-dir:dir;
    // Complete the pivot in place. Facing changes during the last two frames.
    if(w.turn&&t<=w.turn){p.dir=q.dir;return 0}
    return dir
  }
  touches(x,y,hw=0,hh=0,p=this.p){
    const dx=(x-p.x)*p.dir,dy=p.y-y;
    return KBody[p.form].some(([l,r,b,t])=>dx+hw>=l&&dx-hw<=r&&dy+hh>=b&&dy-hh<=t)
  }
  damage(amount,timed=false){
    let p=this.p;if((!timed&&p.inv>0)||this.menu||p.guard>0)return;
    this.rolls.hit=true;
    p.hp=Math.max(0,p.hp-Math.round(amount*(.86+this.run.level*.14)));
    if(!timed)p.inv=.93;
    p.stun=timed&&amount===1?.04:.15;sound.play('hurt');this.burst(p.x,p.y-76,'#ff6535');
    if(!p.hp)this.lose()
  }
  lose(){
    this.p.hp=0;this.drone=null;
    const last=KSave();
    this.panel('ALOG 11',T('Signal lost.','Связь потеряна.'),[
      ...(last?[[T('Restore station save','Загрузить станцию'),'load']]:[]),
      [T('Restart expedition','Начать заново'),'restart'],[T('Main menu','В меню'),'home']],'end')
  }
  panel(title,copy,options,kind='panel'){
    this.keys.clear();this.menu={title,copy,options,cursor:0,kind};return this.menu
  }
  select(i){
    const option=this.menu?.options[i];if(!option)return;
    this.menu=null;this.keys.clear();sound.play('tap');
    if(typeof option[1]==='function')option[1]();else if(option[1])this.command=option[1]
  }
  cancel(){
    if(this.menu?.kind==='end')return false;
    if(this.menu){this.menu=null;this.keys.clear();return true}
    if(this.drone){this.recall();return true}
    return false
  }
  pressed(...k){return k.some(code=>this.keys.has(code))}
  key(code,down){
    if(!down){this.keys.delete(code);if(code==='down'||code==='shift')this.cycled=false;return}
    if(this.menu){
      const m=this.menu,l=m.options.length;
      if(['up','left','right','down'].includes(code))m.cursor=(m.cursor+(code==='up'||code==='left'?-1:1)+l)%l;
      if(['use','attack','jump'].includes(code))this.select(m.cursor);
      if(m.kind==='piano'&&+code>=1&&+code<=7)this.select(+code-1);
      return
    }
    if(this.keys.has(code))return;
    this.keys.add(code);
    if(this.drone){
      if(code==='use'||code==='scout')this.recall();
      if(code==='attack')this.dronePulse();
      return
    }
    const mirror=this.mirror();
    if(mirror&&!mirror.online){
      if(mirror.boot!=null)return;
      if(code==='attack'||code==='use')return this.startMirror(mirror)
    }
    if(['1','2','3'].includes(code)){this.change(+code);return}
    if(this.helmet){
      if((code==='down'&&this.pressed('shift'))||(code==='shift'&&this.pressed('down')))this.change(3);
      return
    }
    if(code==='use'){this.interact();return}
    if(code==='scout'){this.scout();return}
    if(code==='radar'){this.radar();return}
    if(this.p.jet)return;
    if(['punch','shield','hypno','jupiter','fork','cable','tail','torpedo','flame'].includes(code)){
      const form={punch:1,shield:2,hypno:2,jupiter:1,fork:1,cable:1,tail:2,torpedo:3,flame:2}[code];
      if(this.p.form!==form)return this.tell(MachineNames()[form-1]+'  ·  '+form);
      this.action(code);return
    }
    if(code==='jump'){this.action('jump');return}
    if(['up','down'].includes(code)&&!this.pressed('shift','attack')){
      if(this.room.id===29){
        const f=this.run.floor+(code==='up'?1:-1);
        if(f< -1||f>4)return this.tell(T('End of shaft','Конец шахты'));
        if(f===-1&&!this.done('underworld'))return this.tell(T('Stalker authorization required','Требуется допуск Странника'));
        this.run.floor=f;this.p.x=500;sound.play('switch');this.tell(this.floorText());return
      }
      if(this.room[code]&&Math.abs(this.p.x-this.room.x)<114){this.vertical(code);return}
      if(code==='up'&&this.p.form===1){this.action('jump');return}
    }
    if(code==='attack'||(['left','right','up','down','nw','ne','sw','se'].includes(code)&&this.pressed('shift')))this.directional()
  }
  vector(){
    const invert=this.has(41)&&!this.drone?-1:1;
    return [invert*(Number(this.pressed('right','ne','se'))-Number(this.pressed('left','nw','sw'))),
      Number(this.pressed('down','sw','se'))-Number(this.pressed('up','nw','ne'))]
  }
  directional(){
    let [x,y]=this.vector(),p=this.p;
    if(!x&&!y&&!this.pressed('attack'))return;
    if(!x&&y===1){if(!this.cycled){this.cycled=true;this.change(p.form%3+1)}return}
    if(p.form===1){
      if(y>0&&x===-p.dir){
        if(this.room.device)return this.interact();
        return this.tell(T('Connect under an ALOG 11 or at a console','Подключайся под ALOG 11 или у пульта'))
      }
      if(y<0&&x===0)return this.action('jump');
      if(y<0&&x)return this.action(x===p.dir?'jupiter':'cable',p.dir);
      if(y>0)return this.action('fork',p.dir);
      if(x)return this.action(x===p.dir?'axe':'punch',p.dir);
      return this.action(this.has(1)?'axe':'punch',p.dir)
    }
    if(p.form===2){
      if(x&&y<0)return x===-p.dir?this.scout():this.action('hypno');
      if(x&&y>0)return this.action(x===p.dir?'shield':'tail');
      if(y<0)return this.action('flame');
      return this.action(x===-p.dir?'tail':'bite')
    }
    if(y>0&&x){
      if(this.mirror()?.online){
        if(this.has(41))return this.action('torpedo',x);
        return x===p.dir?this.action('torpedo'):this.radar()
      }
      return x===-p.dir?this.radar():this.action('torpedo')
    }
    if(x)p.dir=x;
    return this.action('cannon',x,y)
  }
  radar(){
    if(this.p.form!==3||!this.has(21))return this.tell(T('Tank • Requires radar Z21','Танк • Нужен радар Z21'));
    if(this.mode?.type==='final'){this.answer('radar');sound.play('pulse');return}
    sound.play('pulse');this.radarUntil=this.time+6;
    this.tell(this.done('stomach')?'POL4   ×':'Z21   /   POL4   •   '+T('Floor ','Этаж ')+this.patrol(),4)
  }
  action(kind,x=0,y=0){
    const p=this.p,r=this.room;
    if(this.helmet||p.lock>0||p.stun>0||p.swing||p.charging||this.menu||this.drone)return;
    const twin=this.mirror();
    if(twin&&!twin.online&&twin.boot!=null)return;
    const gear={axe:1,cable:2,torpedo:3,shield:6,hypno:7,jupiter:8}[kind];
    if(gear&&!this.has(gear))return this.tell(T('Requires ','Нужен ')+ 'KYO Z'+gear);
    if(kind==='jump'){
      if(p.form!==1||p.air)return;
      if(this.underRoof(p.x,p.y-18,1)||r.id===91&&!this.done('pressure'))return this.tell(T('Not enough headroom','Низкий потолок'));
      if(p.dir>0&&p.x+KX(129)>this.bossEdge())return this.tell(T('No room to land','Нет места для приземления'));
      const ferry=r.platform&&Math.abs(p.x-this.platformX)<55;
      p.arc=r.platform?null:{frame:0,dir:p.dir,start:p.y};
      p.vy=ferry?-745:-579;p.air=true;p.vx=p.dir*(ferry?272:503);p.lock=.2;sound.play('jump');
    }else if(kind==='cable'){
      if(p.form!==1)return;
      if(r.id===128&&this.mode){
        p.hook=.54;p.lock=.54;this.lastAction=kind;this.answer(kind);sound.play('dash');return
      }
      if(!r.cable&&!r.ledges.length&&r.device!=='hatch'&&![21,58,74,76].includes(r.id))return this.tell(T('No magnetic rail overhead','Наверху нет магнитной балки'));
      if(r.device==='hatch'&&Math.abs(p.x-r.x)<138){
        this.flag('latch');p.hook=.43;p.lock=.43;sound.play('dash');
        this.burst(r.x,109,'#ffdb70');this.tell(T('Latch released','Засов открыт'))
      }
      if(r.device==='hatch')return;
      p.dir=x||p.dir;
      const target=r.decks.find(([l,b,h])=>h<p.y-105&&(p.dir>0?l>p.x&&l-p.x<407:b<p.x&&p.x-b<407));
      let to=target?clamp((target[0]+target[1])/2,40,960):clamp(p.x+p.dir*(r.cable?607:428),30,970);
      p.swing={from:p.x,start:p.y,to,end:Math.min(KGround(r,to),425),t:0};p.lock=1.09;sound.play('dash');
    }else if(kind==='shield'){
      if(p.form!==2)return this.tell(T('Select Dino','Выбери Дино'));
      if(p.guard&&this.mode?.type!=='final')return;
      p.guard=1;p.lock=.2;sound.play('switch')
    }else{
      if(kind==='hypno'&&p.form!==2||kind==='jupiter'&&p.form!==1)return;
      p.guard=0;
      if(twin?.online&&kind==='torpedo'){
        const inverted=this.has(41);
        // Both launchers receive the command. The inverter separates the two diagonals.
        const own=!inverted||!x||x===p.dir,enemy=!inverted||!own;
        p.lock=27*FRAME;twin.launch={at:twin.clock+7*FRAME,own,enemy};
        if(own){this.lastAction=kind;p.attack=p.animLength=.54}
        if(enemy){twin.attack=twin.animLength=.54;twin.action=kind}
        sound.play('switch');return
      }
      const missile=kind==='torpedo',gun=kind==='cannon',hyp=kind==='hypno';
      p.lock=({punch:.26,fork:.39,axe:.49,tail:.35,bite:.42,flame:.19,cannon:.25,torpedo:.91,hypno:.62,jupiter:.72})[kind]||.25;
      if(this.has(99)&&this.mode)p.lock*=.76;
      p.attack=Math.min(.31,p.lock);p.animLength=p.attack;
      if(missile||gun||hyp){
        let angle=y<0?(x?(r.id===118?-.57:-.60):-Math.PI/2):0;
        p.angle=angle;const dx=Math.cos(angle)*p.dir,dy=Math.sin(angle);
        if(gun&&r.targets&&y<0){
          const side=x?p.dir:0;
          p.attack=p.animLength=p.lock=6*FRAME;
          this.barrel={at:this.time+(side?3:5)*FRAME,kind,x:p.x+KX((side?10:-4)*p.dir),y:p.y-(side?42:52)*2.2,
            vx:side*KX(10)/FRAME,vy:-22/FRAME,side,life:2,hit:5,owner:true}
        }else this.shots.push({kind,x:p.x+dx*48,y:p.y-65+dy*42,vx:dx*(missile?493:735),vy:dy*735,
          life:2,hit:missile?18:hyp?9:5,owner:true});
        sound.play(missile?'break':'shot')
      }else{
        const reach={punch:117,axe:161,fork:217,tail:255,bite:209,flame:268,jupiter:345}[kind],dir=kind==='tail'?-p.dir:p.dir;
        sound.play(kind==='flame'||kind==='tail'?'fire':kind==='jupiter'?'pulse':'axe');
        if(kind==='flame'&&this.swarm){
          // The next input poll starts the 13-frame cycle, even when held.
          const start=this.rolls?.hero??Math.floor(this.age/FRAME+1e-8)+1;
          p.attack=p.animLength=p.lock=(start+13)*FRAME-this.age-1e-7;
          this.swarm.flame=start+8
        }
        for(let e of this.foes){
          const dx=(e.x-p.x)*dir;
          if(e.type==='Skudar'&&kind==='jupiter'){
            p.attack=p.animLength=p.lock=68*FRAME;p.discharge=54*FRAME;continue
          }
          if(e.type==='Buzzy')continue;
          if(dx>=-46&&dx<reach+39&&Math.abs(e.y-(p.y-93))<(kind==='flame'||kind==='jupiter'?176:118))
            this.strike(e,kind,({punch:7,axe:11,fork:6,tail:7,bite:12,flame:5,jupiter:21})[kind])
        }
        if(kind==='axe'||kind==='fork')this.shots=this.shots.filter(b=>b.owner||b.execution||Math.abs(b.x-p.x)>reach)
      }
    }
    this.lastAction=kind;
    this.rolls.action=kind;this.rolls.started=this.rolls.hero;
    if(twin?.online&&p.attack>0){
      twin.attack=twin.animLength=p.attack;twin.action=kind;twin.angle=p.angle||0;
      if(['cannon','hypno'].includes(kind)){
        const shot=this.shots.at(-1);
        this.shots.push({...shot,x:1000-shot.x,vx:-shot.vx,owner:false})
      }else if(twin.flash===.15)this.damage(({punch:7,axe:11,fork:6,tail:7,bite:12,flame:5,jupiter:21})[kind])
    }
    if(this.mode?.type==='final')this.answer(kind)
  }
  strike(e,kind,amount){
    const armored={Gromx:['bite','tail','flame'],Gromlo:['fork','flame','tail','axe'],Buzzy:['flame'],
      Zlorus:['bite','tail'],Gromalin:['axe','bite'],XYLO1:['axe','fork','cannon'],Chic:['axe','bite','tail'],
      Carryl:['bite','flame','tail'],Cervax:['hypno'],Cracouzak:['torpedo','jupiter'],Vopapiersvp:['axe','jupiter'],
      Termitator:['cannon','torpedo'],Boozl:['hypno'],Skudar:['jupiter'],POL4:[]};
    if(e.hp<=0)return;
    const closed=!exposed(e)||(e.type==='Gromx'&&e.buried)||
      (e.type==='Blacky'&&Math.abs(e.x-this.p.x)>275);
    if(closed||armored[e.type]&&!armored[e.type].includes(kind)){
      this.tell(this.weakness(e),1.45);this.burst(e.x,e.y,'#a5d7e9',4);return
    }
    if(kind==='hypno')e.freeze=1.15;
    e.hp-=amount;e.flash=.15;this.burst(e.x,e.y,'#ffb86e',7);
    if(e.hp<=0){if(this.room.drop&&!this.has(this.room.drop))this.dropX=clamp(e.x,145,755);
      this.run.score+=e.rank;this.burst(e.x,e.y,'#ff8635',26);sound.play('break')}
  }
  weakness(e){
    const type=e.type;
    if(['Gromx','Carryl','Zlorus'].includes(type))return T('Pierce the hide with Dino’s jaws','Броню пробьют челюсти Дино');
    if(['Gromlo','Buzzy'].includes(type))return T('Use the flame from Dino’s mouth','Используй огонь из пасти Дино');
    if(['Chic','Gromalin','Vopapiersvp'].includes(type))return T('Close in with the axe','Подойди для удара топором');
    if(['Cervax','Boozl'].includes(type))return 'Z7  ·  '+T('Dino + H','Дино + H');
    if(type==='POL4')return this.intercept?T('POL4 • Airlock sealed','ПОЛ4 • Шлюз заблокирован'):T('Dino • S then V • upper left switch','Дино • S, затем V • выключатель слева вверху');
    if(type==='Double'){
      if(e.boot==null)return T('Stand on the left plate and press Space','Встань на левую площадку и нажми пробел');
      if(!e.online)return T('Synchronizing…','Синхронизация…');
      return this.has(41)?T('Z41 • Tank • invert the diagonal to isolate your launcher','Z41 • Танк • смени диагональ, чтобы стрелять одному'):
        T('Linked weapons • use Z41 from WX01','Общее оружие • нужен Z41 из WX01')
    }
    if(type==='Termitator')return T('Tank • from the centre aim up at the heart','Танк • из центра бей по сердцу вверх по диагонали');
    if(type==='Sauron7')return T('Close in until the visor rises','Приблизься, чтобы часовой поднял забрало');
    if(type==='Skudar')return T('Cross the centre • shield a shot with S • then 1 and J','Пройди за центр • прими выстрел щитом S • затем 1 и J');
    if(type==='Cracouzak')return T('Use an X44 torpedo','Примени торпеду X44');
    if(type==='XYL5'||type==='XYLO1')return T('Tank • intercept on the upper diagonal','Танк • стреляй по диагонали вверх');
    if(type==='Blacky')return T('Block, then advance between shots • bite up close','Прикройся, иди между выстрелами • вблизи кусай');
    if(type==='AK48')return T('Shield the bursts • advance on reload','Прикройся щитом • наступай при перезарядке');
    if(type==='Gosby')return T('Strike when the ghost takes shape','Бей призрака, когда он обретёт плоть');
    if(e.aerial)return T('Catch it in Dino’s fire','Подожги цель огнём Дино');
    return T('Tank • Space to shoot. Cyborg • F to parry.','Танк • Пробел для стрельбы. Киборг • F для парирования.')
  }
  patrol(){return this.run.patrolLevel}
  patrolRandom(n){return this.nextRandom(n)}
  relocate(){
    if(this.done('stomach'))return;
    this.run.patrolLevel=[1,2,4,3,0][this.patrolRandom(5)]
  }
  floorText(){
    const f=this.run.floor;
    return T('Floor ','Этаж ')+f+'   /   '+[T('Foundry','Завод'),T('Control','Управление'),T('WX01 • Caverns','WX01 • Пещеры'),T('Silmacom','Силмаком'),T('Assessment','Экзамен'),T('Skyport','Небесный порт')][f+1]
  }
  vertical(d){
    const r=this.room;
    if(this.foes.length||this.pack.length||!r[d])return;
    if(r.id===33&&!this.done('latch'))return this.tell(T('Pull the latch with your cable','Сорви засов тросом'));
    if(r.device==='return'){
      if(!this.run.systems[0])return this.tell(T('Teleporter offline. Enable at floor 4.','Включи телепорты на этаже 4.'));
      this.relocate();this.run.floor=r.id===49?1:4
    }
    this.enter(r[d],500)
    if(r.device==='return')this.rolls.morph=7
  }
  exit(dir){
    const r=this.room,p=this.p,s=this.run;
    if(this.edgeWait>0)return;
    this.edgeWait=.32;
    let dest=dir===1?r.right:r.left;
    if(r.id===29){
      if(dir===1&&s.floor===-1&&(!this.has(21)||!this.has(41))&&!this.warned){
        this.warned=true;
        return this.panel('WX01',T('Missing Z21 or Z41. You may get stuck in the pyramids. Visit WX01 to the left on floor 1 before leaving.','Не хватает Z21 или Z41. В пирамидах можно застрять. Загрузи оба модуля в WX01 слева на этаже 1.'),
          [[T('Return to lift','К лифту'),()=>{this.warned=false;p.x=500}],[T('Continue','Продолжить'),()=>{this.edgeWait=0;this.exit(1)}]])
      }
      dest=dir===1?[72,68,30,50,64,53][s.floor+1]:s.floor===1?28:s.floor===0?71:0;
      if(dest===71&&!s.systems[1])return this.tell(T('Airlock closed. Master control is on floor 4.','Шлюз закрыт. Главный пульт на этаже 4.'));
    }
    if(this.intercept||r.id===71&&!this.done('stomach'))return this.tell(T('POL4 locked the airlocks','ПОЛ4 запер шлюзы'));
    if(!dest)return this.tell(r.id===29?this.floorText():T('No exit here','Здесь нет выхода'),1);
    if(r.targets&&dir>0&&this.targets.some(t=>t.hp))return this.tell(T('Destroy the overhead nests','Уничтожь гнёзда под потолком'));
    if(!r.targets&&(this.foes.length||this.pack.length)&&(dir>0||r.id===71&&dir<0))return this.tell(T('Clear the area','Зачисти территорию'));
    if(dir>0){
      if(r.device==='pressure'&&p.form!==3)return this.tell(T('Switch to Tank','Прими форму Танка'));
      if(r.item&&!this.has(r.item))return this.tell(T('Collect the cartridge','Подбери картридж'));
      const condition={25:'seal',48:'kafka',85:'words',91:'pressure',
        106:'blind',108:'bulkhead',110:'h4',112:'piano'}[r.id];
      if(condition&&!this.done(condition)||r.device==='isaak'&&!this.done(r.id))return this.tell(this.hint());
      if(r.id===61&&!s.systems[0])return this.tell(T('Enable the return pad at master control','Включи телепорты на главном пульте'));
    }
    if(dest===29)s.floor=r.id===28||r.id===30?1:r.id===50?2:r.id===53?4:r.id===64?3:r.id===72?-1:0;
    if(s.training&&dest===6)return this.panel(T('Training complete','Тренировка пройдена'),T('Ready for Kronox?','Готов к Кроноксу?'),[[T('Start','Начать'),'restart'],[T('Main menu','В меню'),'home']],'end');
    this.enter(dest,dir>0?46:954);
    if((r.id===25&&dest===26)||(dest===29&&r.id!==28&&r.id!==71))this.relocate();
    if(r.id===29&&dir===1&&s.floor>=0&&!this.done('stomach')&&this.patrol()===s.floor){
      this.intercept=true;this.pack=['POL4'];this.foes=[];this.spawn();
      p.x=KX(30);p.y=KGround(this.room,p.x);p.dir=1;
      this.tell(T('POL4 has locked all entrances','ПОЛ4 перекрыл все входы'),4)
    }
  }
  hint(){
    const r=this.room,k=r.device,p=this.p;
    if(this.mode?.type==='final')return this.drone?T('Recall Cyberstyx • V','Верни Киберстикса • V'):this.orderText();
    if(this.until>this.time)return this.message;
    if(k==='bulkhead')return this.done(k)?T('Gate open →','Ворота открыты →'):T('Tank • breach the gate with X44 • R','Танк • разбей ворота торпедами X44 • R')+'  × '+this.run.bulkhead;
    if(k==='bubble'&&!this.bubble&&!this.has(99))return T('Missed • re-enter the chamber','Мимо • войди в зал ещё раз');
    if(this.bubble)return this.bubble.fall?T('Catch the cartridge','Поймай картридж'):T('Tank • stand below the bubble and fire straight up','Танк • встань под пузырём и выстрели вверх');
    if(k==='bubble')return T('Turbo Mutant • approach AROD-7 →','Турбомутант • к АРОД-7 →');
    if(k==='arod'&&this.done(k))return T('Take the throne • E','Займи трон • E');
    if(this.helmet)return T('Dino is stuck • change form with 1 or 3','Дино застрял • смени форму клавишей 1 или 3');
    if(r.id===107&&this.done('cap'))return T('Visor clear →','Обзор свободен →');
    if(this.jupiter)return T('Recover Jupiter Alpha','Забери «Юпитер Альфа»');
    if(r.targets)return this.targets.some(t=>t.hp)?
      T('Destroy the nests • Tank • Shift + ↑ or ↗','Разбей гнёзда • Танк • Shift + ↑ или ↗'):
      T('Passage open →','Проход открыт →');
    if(this.drone?.returning&&this.drone.blind)return T('Retrace the pipe to the left entrance','Вернись через трубу к левому входу');
    if(this.drone?.returning)return T('Dock with Dino • below the neck','Вернись к Дино • под шею');
    if(this.drone?.task&&!this.drone.blind)return T('Fly into the upper left sensor','Коснись датчика слева вверху');
    if(this.drone)return this.drone.blind?T('High tone • steer up    Low tone • steer down','Высокий звук — вверх, низкий — вниз'):T('Arrows to fly • Space to discharge • V to recall','Стрелки — полёт • Пробел — разряд • V — вернуть');
    if(this.foes[0])return this.weakness(this.foes[0]);
    if(r.suspended&&!this.has(2))return T('Jump for the suspended cartridge','Подпрыгни за подвешенным картриджем');
    if(r.droneId&&!this.has(r.item))return T('Dino under the dispenser • V • fly to the upper left sensor','Дино под раздатчиком • V • лети к датчику слева вверху');
    if(r.drop&&!this.has(r.drop)&&this.dropX)return T('Recover X44 from the wreck','Забери X44 из обломков');
    if(r.item&&!this.has(r.item))return 'KYO Z'+r.item+' • '+T(...KYO[r.item]);
    if(r.cable)return T('Cyborg • grapple from the edge with G','Киборг • у края забрось трос клавишей G');
    if(p.jet)return T('Tap Space for thrust • steer ← →','Пробел — тяга • управляй ← →');
    if(r.boots)return T('Jump into the boots from the edge • ↑','Прыгни к ботинкам от края • ↑');
    if(r.platform&&k!=='alog')return T('Ride the moving platform','Переправься на движущейся платформе');
    if(r.id===29)return this.floorText()+'  ↑ ↓  ·  ← →'+(this.has(21)&&!this.done('stomach')?T('    Tank + T • radar','    Танк + T • радар'):'');
    if(k==='stomach'&&this.done(k))return T('Return to the floor 0 console →','Вернись к пульту на этаже 0 →');
    if(k==='piano'&&!this.done(k))return T('Cyborg • Stand still at the keyboard','Киборг • Остановись у клавиш');
    if(k==='words'&&!this.done(k))return T('Polyglot • Consult Silmacom. Approach as Cyborg and press E.','Полиглот • Вспомни словарь Силмаком. Подойди Киборгом и нажми E.');
    if(k==='pair'||k==='valve')return T('At the wheel press E • watch the pressure','У вентиля нажми E • следи за давлением');
    if(k==='pressure')return this.done(k)?T('Hatch raised • Tank only →','Затвор поднят • Проедет только Танк →'):T('Back pressure • E for the circuit','Противодавление • E для схемы');
    if(this.underRoof(p.x+38*p.dir,p.y,1))return T('Low clearance • Tank','Низкий проход • Танк');
    if([21,37,43,58,74,76].includes(r.id))return T('High ledge • Cyborg + G','Высокий уступ • Киборг + G');
    if(k==='branch')return T('At the shaft use ','У шахты нажми ')+(r.up?'↑ ':'')+(r.down?'↓':'');
    if(k==='alog')return T('Stand below the station as Cyborg • E to save','Встань под станцией Киборгом • E для сохранения');
    if(k==='seal'&&!this.done(k))return T('Sakaspa armor • Tank + X44 [R]','Броня Сакас-па • Танк + X44 [R]');
    if(k==='control'&&this.done('underworld'))return T('Lift • Floor −1','Лифт • Этаж −1');
    if(k==='hatch')return this.done('latch')?T('At the shaft press ↑','У шахты нажми ↑'):T('Cyborg • G to release the latch','Киборг • G для снятия засова');
    if(k==='return')return T('Teleporter • E','Телепорт • E');
    if(['pipe','blind','stomach'].includes(k)&&!this.done(k))return T('Dino • launch Cyberstyx with V','Дино • выпусти Киберстикса клавишей V');
    if(k==='master')return T('Cyborg • E for the four switches','Киборг • E для настройки четырёх переключателей');
    if(k==='cache'&&this.has(r.item))return T('Cartridge installed →','Картридж установлен →');
    if(k==='coil')return T('Step onto the spring • E','Встань на пружину • E');
    if(k&&(k==='isaak'?!this.done(r.id):!this.done(k)))return T('Approach the console • E to connect','Подойди к пульту • E для связи');
    if(r.holes.length)return T('Cyborg • ↑ to jump at the edge','Киборг • ↑ для прыжка от края');
    if(r.risks.length)return T('Watch the cycle before crossing','Проследи за циклом, прежде чем идти');
    return (r.right?'→  ':'←  ')+T('Passage clear','Проход свободен')
  }
  interact(){
    const r=this.room,p=this.p,d=r.device,s=this.run;
    if(this.drone||this.menu||this.mode||p.air||p.morph>0)return;
    const near=r.pair?r.pair.some(x=>Math.abs(x-p.x)<84):Math.abs(p.x-r.x)<108||(d==='coil'&&Math.abs(p.x-905)<48);
    if(['stomach','pipe','blind','cache'].includes(d))return this.scout();
    if(!d||!near&&d!=='lift')return this.tell(d?T('Move closer to the marker','Подойди ближе к метке'):T('No terminal here','Здесь нет терминала'));
    const leave=[T('Disconnect','Отключиться'),null],ok=T('Confirm','Подтвердить'),pick=(k)=>['Z'+k+'  '+T(...KYO[k])+(this.has(k)?'  ✓':''),()=>this.acquire(k)];
    const panel=(text,choices)=>this.panel(T(...r.name),text,choices);
    if(d==='lift')return panel(T('Choose a floor, then walk out.','Выбери этаж и выйди из лифта.'),[-1,0,1,2,3,4].filter(n=>n>=0||this.done('underworld')).map(n=>[String(n)+'   '+T(['Foundry','Control / POL4','WX01 / caves','Silmacom','Exam','Skyport'],['Завод','Пульт / ПОЛ4','WX01 / пещеры','Силмаком','Экзамен','Порт'])[n+1],()=>{s.floor=n;p.x=500;this.tell(this.floorText())}]));
    if(d==='return')return this.vertical('down');
    if(d==='hatch')return this.done('latch')?this.vertical('up'):this.action('cable');
    if(d==='branch')return panel(T('Select a route','Выбери путь'),[...(r.up?[[T('Ascend','Подняться'),()=>this.vertical('up')]]:[]),...(r.down?[[T('Descend','Спуститься'),()=>this.vertical('down')]]:[]),leave]);
    if(d==='coil'){p.vy=-832;p.vx=p.x>500?-397:397;p.air=true;return sound.play('jump')}
    if(d==='isaak'){
      this.flag(r.id);
      const i=(r.id-111)/3;
      return panel(T([
        'Isaak here. Listen for five notes. The gate responds to the same intervals on seven keys.',
        'Your double moves with you. Z41 inverts the firing command. Which launcher will fire?',
        'The colony is one creature. Fire at its heart as the shell opens.',
        'A spirit guards the tower. Watch its outline. Strike when it becomes solid.',
        'Shoot the bubble from below and catch Z99. It slows the clock for the thirteen signals of AROD-7.'
      ],[
        'Это Исаак. Запомни пять нот. Чтобы открыть ворота, повтори их на семи клавишах.',
        'Двойник повторяет движения. Z41 инвертирует команду выстрела. Кто запустит торпеду?',
        'Колония — единое существо. Бей в сердце, когда раскрывается панцирь.',
        'Башню охраняет дух. Следи за контуром и бей, когда он обретёт плоть.',
        'Пробей пузырь снизу и поймай Z99. Он замедлит отсчёт для тринадцати сигналов АРОД-7.'
      ])[i],[[T('Enter pyramid','Войти в пирамиду'),null]])
    }
    if(d==='piano'&&!this.done(d)){
      if(p.form!==1||p.x<KX(144)||p.x>=KX(176))
        return this.tell(T('Stop at the keys as Cyborg','Остановись у клавиш в форме Киборга'));
      if(this.notes)return this.piano();
      return this.tell(T('Hold still and listen','Стой и слушай'),.9)
    }
    if(d==='arod'&&!this.done(d))return this.finale();
    if(d==='arod'&&this.done(d))return this.panel('AROD-8',T('AROD-7 falls silent. The throne recognizes the mind of Kenrae. The next name on the console is yours.','АРОД-7 умолкает. Трон распознаёт сознание Кенрая. На пульте загорается твоё новое имя.')+'  ·  '+s.visits.length+'/130  ·  '+s.score,[[T('Main menu','Главное меню'),'home']],'end');
    if(d==='seal')return this.tell(T('Use Tank and launch an X44 with R','Выбери Танк и запусти X44 клавишей R'));
    if(p.form!==1)return this.tell(T('Connect as Cyborg','Подключись Киборгом'));
    if(d==='alog'){
      p.hp=100;s.at=r.id;const ok=storeLocal('kronox.3',s);sound.play('get');
      return this.tell(ok?T('ALOG • Power restored and game saved','ALOG • Энергия восстановлена, игра сохранена'):T('Storage unavailable • Power restored','Нет доступа к хранилищу • Энергия восстановлена'))
    }
    if(d==='wx')return panel(T('Z41 swaps left and right. Take it for the double. Take Z21 for POL4 and the last pyramid. Reconnect for each download.','Z41 меняет местами лево и право. Он пригодится против двойника. Z21 нужен для ПОЛ4 и последней пирамиды. Подключись отдельно за каждой программой.'),[pick(41),pick(35),pick(21),pick(64),leave]);
    if(d==='kafka')return panel(T('Transfer flight control to Dino?','Передать Дино управление разведчиком?'),[[T('Download Z5','Загрузить Z5'),()=>{this.acquire(5);this.flag(d)}],leave]);
    if(d==='archive')return panel('SILMACOM   /   C--',[
      [T('Language','Язык'),()=>panel(T('ZWYKX is permitted. Migou means enemy, Goumi means friend, Gob means eat.','Разрешено ZWYKX. Migou означает врага, Goumi — друга, Gob — еду.'),[leave])],
      ['AROD-7',()=>panel(T('Isaak built the computer. Its seat is in the fifth pyramid. Kenrae leads the resistance on Kronox. The studio Silmarils is French.','Исаак построил компьютер. Он внутри пятой пирамиды. Сопротивление Кронокса возглавляет Кенрай. Студия Silmarils из Франции.'),[leave])],
      ['POL4',()=>panel(T('POL4 is two months old. The stomach airlock is on floor 0. Enable it on 4. Raise Z6 and guide the scout to the upper left switch. Rolo ranks 50.','ПОЛ4 два месяца. Шлюз желудка на этаже 0. Включи его на этаже 4. Включи Z6 и направь разведчика к выключателю слева вверху. Ранг Роло — 50.'),[leave])],leave]);
    if(d==='exam')return this.exam(0,0);
    if(d==='master'){
      const switches=[T('Teleporters','Телепорты'),T('Stomach room','Зал-желудок'),'Spot','Temposo'];
      const next=[...s.systems];
      const show=()=>panel(T('Spot controls the lights here and at the return pad. Temposo slows the simulation to 60%.','Spot управляет светом здесь и у телепорта. Temposo снижает скорость игры до 60%.'),
        [...switches.map((label,i)=>[label+'   '+(next[i]?T('ON','ВКЛ'):T('OFF','ВЫКЛ')),()=>{next[i]=!next[i];show();this.menu.cursor=i}]),
        [T('Apply and exit','Применить и выйти'),()=>{s.systems=next;this.flag('master');this.tell(next[1]?T('Stomach airlock • 0 ←','Шлюз зала-желудка • 0 ←'):T('Airlock closed','Шлюз закрыт'))}]]);
      return show()
    }
    if(d==='control'){
      if(!this.done('stomach'))return this.tell(T('Stalker access only. Neutralize POL4 in the stomach.','Только для Странника. Обезвредь ПОЛ4 в зале-желудке.'));
      return panel(T('Stalker recognized. Release the underground lift?','Странник опознан. Открыть лифт в подземелье?'),[[ok,()=>{this.flag('underworld');this.tell(T('Floor −1 accessible','Этаж −1 доступен'))}],leave])
    }
    if(d==='words')return panel(T('Polyglot asks for the word meaning friend.','Полиглот просит назвать слово «друг».'),['Gob','Migou','Goumi','ZZZ'].map((w,i)=>[w,()=>{if(i===2){this.flag(d);sound.play('get')}else this.damage(11)}]));
    if(d==='valve'||d==='pair'){
      const n=d==='pair'?Number(p.x>500):r.bit,bit=1<<n;
      return panel(this.gauges()+'   /   '+['M1','M2','A1','A2','B1','B2','C1','C2'][n]+'   '+(s.pressure&bit?T('Valve open. Close it?','Вентиль открыт. Закрыть?'):T('Valve closed. Open it?','Вентиль закрыт. Открыть?')),[[ok,()=>{
        s.pressure^=bit;s.done=s.done.filter(key=>key!=='pressure');sound.play('switch');
        const flow=airState(s.pressure);
        if(flow.rupture){this.lose();this.menu.copy=T('Overpressure. The upper line burst.','Избыточное давление. Верхнюю трубу разорвало.');return}
        if(flow.raised)this.flag('pressure');
        this.tell(this.gauges()+(flow.raised?'    ✓':''))
      }],leave])
    }
    if(d==='pressure'){
      if(!airState(s.pressure).raised)return panel(T('● open   ○ closed. Feed the left main through A2 to the far end of C. Keep the return lines isolated. Never open A2 against pressure from A1 or B.','● открыт   ○ закрыт. Подай воздух от левого главного вентиля через A2 к дальнему концу C. Перекрой обратные линии. Не открывай A2 под давлением от A1 или B.')+'  '+this.gauges(),[leave]);
      this.flag(d);return sound.play('break')
    }
    if(d==='h4'){
      if(![7,8].every(z=>this.has(z)))return this.tell('KYO  Z7 • Z8');
      this.flag(d);return this.enter(127,110)
    }
  }
  gauges(){return [0,1,2,3,4,5,6,7].map(i=>(i%2?'':'  '+'MABC'[i>>1]+' ')+(this.run.pressure&(1<<i)?'●':'○')).join('')}
  exam(index,score){
    const list=[
      [T('Who commands the resistance?','Кто возглавляет сопротивление?'),['Isaak','AROD-7','Kenrae'],2],
      [T('Which word is allowed in Bug code?','Какое слово разрешено в Bug-коде?'),['WYKXZ','ZWYKX','WKYXZ'],1],
      [T('Which country is Silmarils from?','Откуда студия Silmarils?'),T(['France','UK','Germany'],['Франция','Британия','Германия']),0],
      [T('Where did you land?','Где ты высадился?'),['Borgula','Kronox','Kheops'],1],
      [T('What is Rolo’s rank?','Каков ранг Роло?'),['50','70','80'],0],
      [T('How old is POL4?','Сколько лет ПОЛ4?'),T(['Two months','Two years','Two eras'],['Два месяца','Два года','Две эпохи']),0]];
    if(index===6){
      if(score===6){
        this.flag('exam');
        return this.panel('6 / 6   ·   UNDO',T('Qualified. Install Globos to protect Dino and Cyberstyx.','Экзамен сдан. Загрузи «Глобос» для защиты Дино и Киберстикса.'),[
          [T('Download Z6','Загрузить Z6'),()=>this.acquire(6)],[T('Exit','Выйти'),null]])
      }
      return this.panel(score+' / 6',T('Review the archive on floor 2.','Повтори материал в архиве этажа 2.'),[['OK',null]])
    }
    const [question,answers,correct]=list[index];
    this.panel((index+1)+' / 6',question,answers.map((a,i)=>[a,()=>this.exam(index+1,score+Number(i===correct))]))
  }
  piano(){
    if(!this.notes)this.notes=Array.from({length:5},()=>this.nextRandom(7));
    let progress=0;
    const show=()=>{
      let m=this.panel(T('Resonance','Резонанс'),T('Repeat five notes. Use the keys 1–7.','Повтори пять нот клавишами 1–7.')+'   '+'●'.repeat(progress)+'○'.repeat(5-progress),
        ['C','D','E','F','G','A','B'].map((n,i)=>[i+1+'  '+n,()=>{
          sound.tone(i);if(this.notes[progress]!==i){progress=0;sound.play('bad')}else progress++;
          if(progress===5){this.flag('piano');sound.play('get');return}
          show()
        }]),'piano');
      m.options.push([T('Listen again','Слушать ещё'),()=>this.piano()])
    };
    show();this.menu.playback=true;this.notes.forEach((n,i)=>sound.tone(n,i*.53+.18))
  }
  finale(){
    const order=['cable','fork','hypno','scout','shield','cannon','torpedo','radar','bite','flame','axe','jupiter','jump'];
    const tick=FRAME*(this.has(99)?4:1);
    this.mode={type:'final',order,index:0,remain:28*tick,tick,pick:4,pause:4*FRAME+3*tick};
    this.until=0;this.p.dir=1
  }
  orderText(){
    const m=this.mode,key=m.order[m.index],names={
      cable:T('Grapple','Трос'),fork:T('Fork','Вилка'),hypno:T('Hypnosis','Гипноз'),scout:T('Scout','Разведчик'),
      shield:T('Shield','Щит'),cannon:T('Cannon','Пушка'),torpedo:'X44',radar:T('Radar','Радар'),bite:T('Bite','Укус'),
      flame:T('Flame','Огонь'),axe:T('Axe','Топор'),jupiter:T('Jupiter Alpha','Юпитер Альфа'),jump:T('Jump','Прыжок')
    };
    if(m.remain<=0)return T('Time expired','Время истекло');
    if(m.pause>0)return m.index?T('Signal accepted','Сигнал принят'):'AROD-7';
    return 'AROD-7   /   '+(m.index+1)+' · 13     '+names[key]+'    '+m.remain.toFixed(1)
  }
  orderStep(dt){
    const m=this.mode;
    if(m.pause>0){
      m.pause=m.pause<=dt+1e-8?(m.pick==null?0:dt):m.pause-dt;
      if(!m.pause)sound.play('tap');
      return
    }
    m.remain-=dt;
    if(m.remain<=0&&m.remain<=(m.next??0)){
      m.next=m.remain-6*FRAME;
      this.shots.push({x:KX(260),y:KZ(43),vx:-217,vy:0,hit:100,life:2,owner:false,execution:true});
      sound.play('pulse')
    }
  }
  answer(kind){
    const m=this.mode;
    if(m.pause>0||m.remain<=0)return;
    if(kind!==m.order[m.index]&&!(kind==='tail'&&m.order[m.index]==='flame')){sound.play('bad');return}
    const stride=this.has(99)?4:1;
    m.pick=(Math.ceil((this.age-1e-8)/(FRAME*stride))+4)*stride;
    m.index++;m.remain=28*m.tick;m.pause=6*m.tick;sound.play('get');
    if(m.index===m.order.length){
      this.mode=null;this.flag('arod');this.burst(770,230,'#fff2cd',85);sound.play('win');
      this.tell(T('Core offline. Press E at the throne.','Ядро отключено. Нажми E у трона.'))
    }
  }
  scout(){
    const r=this.room,p=this.p;
    if(p.form!==2||!this.has(5))return this.tell(T('Dino requires Z5 from Kafka','Дино нужен Z5 из терминала Кафка'));
    if(r.id===115)return this.tell(T('Cyberstyx refuses to face the double.','Киберстикс боится двойника.'));
    if(p.lock>0||p.air||this.helmet||this.podX)return;
    if(this.mode?.type==='final'){
      this.lastAction='scout';this.answer('scout');
      this.drone={x:p.x-p.dir*87,y:p.y-69,life:24,buzz:0};
      this.keys.clear();return
    }
    const task=r.id===107?!this.done('cap'):r.droneId?!this.has(r.item):['stomach','blind'].includes(r.device)&&!this.done(r.device);
    const trap=r.id===71,duct=r.id===106;
    if(task&&r.launch&&(p.x<KX(r.launch[0])||p.x>KX(r.launch[1])))return this.tell(T('Wrong position • stand below the hopper','Неверная позиция • встань под раздатчиком'));
    if(task&&duct&&p.x>KX(104))return this.tell(T('Launch to the left of the pipe','Запускай слева от трубы'));
    const target=trap?[KX(16),KZ(137)]:duct?[KX(262),KZ(143)]:[KX(16),KZ(143)];
    this.drone={x:duct?KX(38):p.x,y:duct?KZ(44):p.y-64,blind:task&&duct,task,target,life:this.has(6)?35:24,buzz:0};
    this.keys.clear();this.until=0;sound.play('switch')
    if(trap&&task&&!p.guard)this.tell(T('Dino is exposed • Recall with V and raise Z6 with S','Дино без защиты • Верни разведчика клавишей V и включи Z6 клавишей S'));
  }
  droneStep(dt){
    const d=this.drone,[x,y]=this.vector(),r=this.room;
    const nx=clamp(d.x+x*dt*KX(100),KX(8),KX(312)),ny=clamp(d.y+y*dt*146.67,KZ(154),KZ(5));
    const solid=(X,Y)=>d.blind&&KDuct.some(([l,b,z,t])=>X>KX(l-8)&&X<KX(b+8)&&Y>KZ(t+5)&&Y<KZ(z-5));
    let blocked='';
    if(!solid(nx,d.y))d.x=nx;else blocked=solid(nx,d.y-19)?'↓':'↑';
    if(!solid(d.x,ny))d.y=ny;else blocked=solid(d.x-28,ny)?'→':'←';
    d.life-=dt;d.buzz-=dt;
    if(blocked&&d.buzz<0){
      sound.tone(({'↑':6,'↓':0,'←':2,'→':4})[blocked]);d.buzz=.24;
      if(this.has(64))this.tell(blocked,.24)
    }
    if(d.task&&r.id===71){
      for(const s of this.shots)if(!s.owner&&Math.hypot(s.x-d.x,s.y-d.y)<28){
        s.life=0;d.life-=2;this.burst(d.x,d.y,'#feb651',6)
      }
    }
    if(d.task&&this.scoutContact(d))return this.dronePulse();
    if(d.life<=0){if(d.returning)return this.lose();this.recall();this.damage(12)}
  }
  scoutContact(d){
    if(d.returning)return Math.abs(d.x-d.target[0])<KX(11)&&Math.abs(d.y-d.target[1])<22;
    const [l,b,z,t]=this.room.id===71?[9,22,131,142]:d.blind?[258,267,140,147]:[12,21,140,147];
    return d.x>=KX(l-8)&&d.x<=KX(b+8)&&d.y>=KZ(t+5)&&d.y<=KZ(z-5)
  }
  recall(docked=false){
    if(this.drone?.returning&&!docked)return this.tell(T("Fly back to Dino","Возвращайся к Дино"));
    if(docked&&this.drone?.blind)this.flag("blind");
    if(docked&&this.room.id===74)this.acquire(7);
    if(this.drone?.pod)this.helmet=true;
    this.drone=null;this.keys.clear();this.until=0
  }
  dronePulse(){
    const d=this.drone,r=this.room;
    if(d.task&&this.scoutContact(d)){
      if(d.returning)return this.recall(true);
      this.burst(...d.target,'#60ffdf',28);sound.play('switch');
      d.pod=r.id===107;d.returning=true;
      d.target=d.blind?[KX(38),KZ(44)]:[this.p.x+(r.id===71?KX(12):-KX(31)),this.p.y-42];
      if(r.id===71)this.pit=true;
      return
    }
    for(let e of this.foes)if(Math.hypot(e.x-d.x,e.y-d.y)<64&&e.type!=='POL4')e.freeze=1.5;
    d.life-=1;this.burst(d.x,d.y,'#69ecff',9);sound.play('pulse')
  }
  hiccupStep(dt){
    const p=this.p;
    if(!this.has(35)||p.form!==1||p.air||p.morph>0||p.attack>0){
      p.hiccup=0;return false
    }
    if(p.hiccup>0){
      p.hiccup=Math.max(0,p.hiccup-dt);
      if(p.hiccup<1e-8)p.hiccup=0;
      return true
    }
    return false
  }
  move(dt){
    const p=this.p,r=this.room;
    if(p.swing){
      const a=p.swing,q=Math.min(1,(a.t+=dt)/1.09);
      p.x=a.from+(a.to-a.from)*(.5-.5*Math.cos(Math.PI*q));
      p.y=a.start+(a.end-a.start)*q-91*Math.sin(Math.PI*q);
      if(q===1){p.swing=null;p.y=a.end}
      return
    }
    const [dx]=this.vector(),was=p.y,before=p.x;
    if(p.jet){
      const thrust=this.pressed('attack','up','shift');
      p.vy=clamp(p.vy+(thrust?-584:390)*dt,-237,282);
      p.x+=dx*305*dt;p.y+=p.vy*dt;
      if(dx)p.dir=dx;
      if(p.y<177){p.y=177;p.vy=20}
      if(p.y>456)return this.lose();
      if(p.x>=982&&r.id===54){
        const y=p.y,v=p.vy;this.enter(63,7);p.jet=true;p.air=true;p.y=y;p.vy=v;return
      }
      p.x=clamp(p.x,r.id===54?126:6,982);
      if(r.id===63&&p.x>=KX(280)&&p.y>=KZ(22)){
        p.jet=false;p.air=false;p.y=KZ(22);p.vy=0;p.vx=0;this.tell(T('Boots released','Ботинки сняты'))
      }
      return
    }
    const twin=this.mirror();
    if(twin&&twin.boot!=null&&!twin.online){p.move=0;return}
    let dir=this.pressed('shift','attack')||p.stun>0||p.morph>0||p.attack>0||this.helmet||this.drone?0:dx;
    if(this.hiccupStep(dt))dir=0;
    if(dir)p.guard=0;
    dir=this.sampleCombat(dir,dt);
    const v=KX(p.form===3?2:4)/FRAME*(this.has(99)?1.23:1);
    if(dir&&!p.air)p.dir=dir;
    const moving=this.ferry(),ride=r.platform&&!p.air&&Math.abs(p.x-this.platformX)<52&&Math.abs(was-KZ(21))<2;
    if(ride)p.x+=moving-this.platformX;
    this.platformX=moving;
    if(p.air){
      if(p.arc){
        const a=p.arc,[x,z]=jumpAt(a.frame);
        a.frame=Math.min(8,a.frame+dt/FRAME);
        const [u,h]=jumpAt(a.frame);
        p.x+=(u-x)*a.dir;p.y=a.start-h;
        p.vy=a.frame<=2?-1:(z-h)/dt;
        p.vx=a.dir*v;
        if(a.frame>=8){p.arc=null;if(support(r,p.x)===625)p.vx=0}
      }else{
        if(dir&&p.vx)p.vx=dir*Math.max(Math.abs(p.vx),v);
        p.x+=p.vx*dt;p.vy+=1450*dt;p.y+=dt*p.vy
      }
      if(r.id===54&&p.x>=KX(124)&&p.x<=KX(185)&&p.y>300&&p.vy>0){
        this.flag('boots');p.arc=null;p.jet=true;p.vy=-88;this.until=0;sound.play('get');return
      }
    }else{
      p.x+=dir*v*dt;
      const edge=this.bossEdge();
      if(before<=edge&&p.x>edge)p.x=edge
    }
    p.move=dir;
    let surface=support(r,p.x);
    if(p.y>surface+19&&was>surface+19){
      p.x=before;surface=support(r,before);
      if(!p.air)this.tell(r.id===82?T('Use the spring • E','Используй пружину • E'):T('Jump or use the grapple','Прыгни или используй трос'),.32)
    }
    if(this.underRoof(p.x,Math.min(surface,p.y),p.form)){
      if(this.underRoof(p.x,was,p.form)&&!this.underRoof(before,was,p.form)){
        p.x=before;surface=support(r,before);this.tell(T('Low clearance • Tank','Низкий проход • Танк'),.35)
      }else if(p.arc){
        for(const [l,b,y] of r.ledges)if(p.x+KX(6)>=l&&p.x-KX(6)<b)p.y=Math.max(p.y,y+62*2.2)
      }else if(p.vy<0){p.y=was;p.vy=0}
    }
    if(r.platform&&Math.abs(p.x-moving)<52&&was<=KZ(21)+3)surface=KZ(21);
    if(surface===625&&!p.air&&r.holes.some(([l,b])=>p.x>l&&p.x<b&&b-l<20))surface=was;
    if(p.y>=surface&&p.vy>=0){p.y=surface;p.vy=0;p.air=false;p.arc=null}
    else if(p.y<surface&&!p.air&&surface-was<=19){p.y=surface}
    else if(p.y<surface&&!p.air){p.air=true;p.vx=v*dir;p.vy=0}
    if(r.id===34&&p.x<KX(95)&&dir<0){this.vertical('down');if(this.room===r){p.x=KX(95);p.y=KZ(61);p.air=false}return}
    if(p.y>510||(r.water&&p.x>=r.water[0]&&p.x<r.water[1]&&p.y>=r.water[2])){this.lose();return}
    for(const hazard of r.risks){
      const [type,x]=hazard,z=this.hazard(hazard);
      if(type==='fire'){
        if(Math.abs(p.x-x)<=KX(56)||this.vents.has(x)){
          const last=this.vents.get(x)??0,phase=last+dt/hazard[2];
          if(phase>=1)this.vents.delete(x);else this.vents.set(x,phase);
          if(last<2/18&&phase>=2/18&&Math.abs(p.x-x)<KX(22)&&p.y>KZ(65))this.damage(4)
        }
        continue
      }
      if(Math.abs(p.x-x)<(type==='press'?52:29)&&z<.43){
        if(type==='beam'&&this.has(41)&&p.form===3)continue;
        this.damage(type==='press'?41:20)
      }
    }
    if(r.item&&!r.droneId&&this.touches(r.x,r.suspended?236:KGround(r,r.x)-21,24,24)&&!this.has(r.item))this.acquire(r.item);
    if(this.jupiter){
      const j=this.jupiter;
      if(j.age!=null){
        j.age+=dt;
        const n=Math.max(0,j.age/FRAME-4);
        j.y=KZ(Math.max(25,103-n*(n+6)))
      }
      if(this.touches(j.x,j.y,KX(12),11)){this.jupiter=null;this.acquire(8)}
    }
    if(r.drop&&this.dropX&&!this.has(r.drop)&&this.touches(this.dropX,KGround(r,this.dropX)-18,30,18))this.acquire(r.drop);
    if(r.id===25&&!this.done('seal'))p.x=Math.min(KX(260),p.x);
    if(twin)p.x=clamp(p.x,twin.online?KX(64):16,KX(256));
    if(this.mode?.type==='final'){
      p.x=clamp(p.x,32,580);
      if(this.mode.remain< -1.65)this.lose()
    }
    if(r.id===108&&!this.done('bulkhead'))p.x=Math.min(KX(252),p.x);
    if(r.id===106&&!this.done('blind'))p.x=Math.min(KX(166),p.x);
    if(r.id===71&&!this.done('stomach'))p.x=Math.max(KX(234),p.x);
    if(r.device==='pressure'&&(!this.done('pressure')||p.form!==3)){
      if(p.x>=719&&p.x<=880)p.x=p.x<800?718:881
    }
    const travel=!p.air&&dir&&!ride?(p.x-before)*p.dir:0;
    p.odometer+=travel;p.walk+=Math.abs(travel)*.05;
    p.stride=Math.abs(travel)>.0001?1:Math.max(0,p.stride-9*dt);
    if(p.x<=16||p.x>=984){
      const side=p.x<500?-1:1;p.x=clamp(p.x,16,984);
      if(!p.air&&dir===side&&!(side<0&&this.probe?.x>=0&&Number.isFinite(this.bossEdge())))this.exit(side)
    }
  }
  ghostStep(e,n){
    const p=this.probe||this.p;
    e.phased??=true;
    if(n===e.appear){
      e.phased=false;
      e.vanish=n+(e.close?10:20+4*this.nextRandom(5));
      e.next=e.vanish+10
    }
    if(n===e.vanish)e.phased=true;
    if(!e.phased){
      if(e.close&&n===e.appear+4)this.nextRandom(2);
      if(e.close?n===e.appear+2:(n-e.appear)%2===0){
        e.x+=KX(this.nextRandom(3)-1);e.altitude-=2.2*(this.nextRandom(3)-1)
      }
      if(n===e.impact){
        const strike=e.high?this.touches(e.x+e.punchDir*KX(11.5),e.altitude-2.2*6,KX(4.5),2.2*2,p):
          this.touches(e.x+e.punchDir*KX(9.5),e.altitude+2.2*7.5,KX(5.5),2.2*3.5,p);
        if(strike)this.damage(3,true)
      }
    }
    if(n<(e.next??4))return;
    // The ghost checks for overlap two frames after choosing a distant point.
    if(e.retry&&!(Math.abs(p.x-e.x)<=KX(40)&&e.altitude>=p.y-2.2*82)){
      e.retry=false;e.appear=n+6;e.next=e.appear;return
    }
    e.next=n+2;
    const r=e.retry?4:this.nextRandom(20);
    if(r>=10)return;
    e.close=r<4;
    if(e.close){
      e.high=r<2;e.punchDir=this.nextRandom(2)?1:-1;
      const dx=-10*e.punchDir+this.nextRandom(12);
      const dz=r<2?35+this.nextRandom(14):41+this.nextRandom(23);
      e.x=p.x+KX(dx);e.altitude=p.y-2.2*dz;e.impact=n+12
    }else{
      e.x=KX(30+this.nextRandom(260));e.altitude=KZ(50+this.nextRandom(90));
      e.retry=true;return
    }
    e.appear=n+6;e.next=e.appear
  }
  patrolStep(e,n){
    const d=e.dir=this.intercept?-1:1,z=this.room.id===53?22:17;
    if(e.fall!=null){
      const t=n-e.fall;
      if(t>=15){
        e.hp=0;this.flag('stomach');this.run.score+=e.rank;this.shots=[];
        this.burst(e.x,409,'#ffaa55',42);sound.play('win')
      }else if(t>=5){
        const height=[5,-15,-43,-79,-123][Math.floor((t-5)/2)];
        e.y=KZ(17)-64+(17-height)*2.2
      }
      return
    }
    e.y=KZ(z)-64;
    // A blocked stride uses one slot. A complete stride uses four.
    e.next??=4;
    if(n<4||(n-4)%3)return;
    if(n>=e.next){
      if(e.volley){
        e.rounds??=1+this.patrolRandom(3);
        this.shots.push({x:e.x+d*KX(50),y:KZ(z+50),vx:d*KX(22)/FRAME,vy:4.4/FRAME,
          hit:103,life:2,owner:false,pol4:true});
        sound.play('pulse');
        if(--e.rounds)e.next=n+6;
        else{e.next=n+12;e.volley=false;e.rounds=null}
      }else{
        if(!e.footsteps){
          if(!e.steps)e.steps=1+this.patrolRandom(3);
          e.steps--;
          const advance=this.patrolRandom(2);
          if(advance&&(this.p.x-e.x)*d>=KX(110))e.footsteps=[13,21,4,16];
          else if((!advance||this.patrolRandom(2))&&(d===1?e.x>=KX(90):e.x<=KX(260)))e.footsteps=[-16,-4,-21,-13]
        }
        if(e.footsteps){
          e.x+=d*KX(e.footsteps.shift());
          if(!e.footsteps.length)e.footsteps=null
        }
        e.next=n+3;
        if(!e.footsteps&&!e.steps){e.volley=true;e.next+=6}
      }
    }
    // Floor ends at 143 and resumes at 184. The foot sensor extends six pixels.
    if(this.pit&&e.x>=KX(150)&&e.x<=KX(177))e.fall=n
  }
  bossStep(e){
    const p=this.probe||this.p,n=Math.floor(e.clock/FRAME+1e-8);
    if(n===e.frame)return;
    e.frame=n;
    const zone=(l,r,b,t)=>this.touches(KX((l+r)/2),KZ((b+t)/2),KX((r-l)/2),1.1*(t-b),p);
    const shot=(x,z,speed,hit,accel=0,delay=0)=>{
      this.shots.push({x:KX(x),y:KZ(z),vx:-KX(speed)/FRAME,vy:0,hit,life:3,owner:false,
        timed:true,speed,accel,delay,source:e.type,startX:KX(x),phase:e.clock-n*FRAME});sound.play('pulse')
    };
    if(e.type==='Double'&&e.boot!=null){
      e.phase=Math.floor((e.clock-e.boot)/FRAME);
      if(e.phase>=104)e.online=true;
      if(e.launch&&e.clock>=e.launch.at){
        const {own,enemy}=e.launch;e.launch=null;
        for(const side of [true,false])if(side?own:enemy){
          const x=side?p.x:e.x;
          this.shots.push({kind:'torpedo',x,y:p.y-98,vx:(side?1:-1)*p.dir*KX(4)/FRAME,
            vy:0,hit:100,life:2,owner:side,rocket:true})
        }
        sound.play('break')
      }
    }else if(e.type==='Blacky'){
      if(n<(e.next??13))return;
      if(this.nextRandom(5)&&n!==13)e.next=n+3;
      else{shot(246,35,4,10,5,4);e.next=n+18}
    }else if(e.type==='Robodroop'){
      const low=zone(133,174,71,77)||zone(174,197,78,85);
      const high=zone(174,190,90,96)||zone(189,210,95,102);
      if(n===e.impact&&(e.pattern===1?low:high))this.damage(e.pattern===1?20:1,true);
      if(n<(e.next??4))return;
      if(!this.nextRandom(6)&&low&&!high){e.pattern=1;e.impact=n+12;e.next=n+16}
      else if(!this.nextRandom(6)&&high){e.pattern=2;e.impact=n+6;e.next=n+10}
      else{
        e.pattern=0;
        if(!this.nextRandom(15))e.next=n+6;
        else if(!this.nextRandom(15)&&!low&&!p.air){e.pattern=1;e.impact=n+12;e.next=n+16}
        else e.next=n+2
      }
    }else if(e.type==='Vopapiersvp'){
      const close=zone(78,130,34,51);
      if(n===e.impact&&close)this.damage(1,true);
      if(n<(e.next??6))return;
      if(e.chain){
        if(this.nextRandom(2)){e.chain=false;e.next=n+6}
        else{e.impact=n+3;e.next=n+6}
      }else if(close&&!this.nextRandom(5)){
        e.chain=true;e.impact=n+6;e.next=n+9
      }else e.next=n+3
    }else if(e.type==='Sauron7'){
      const close=zone(90,124,36,46);
      if(e.open>0)e.open--;
      if(n===e.impact&&close)this.damage(3,true);
      if(n<(e.next??6))return;
      if(close&&!this.nextRandom(10)){
        const raised=this.nextRandom(2);
        e.open=raised?24:0;e.impact=n+(raised?22:12);e.next=e.impact+4
      }else e.next=n+2
    }else if(e.type==='AK48'){
      if(e.reload>0)e.reload--;
      if(n<(e.next??6))return;
      if(e.rounds===0){
        e.reload=p.x<KX(74)?10+2*this.nextRandom(6):32;e.next=n+e.reload;e.rounds=null
      }else{
        e.rounds??=3+this.nextRandom(10);
        shot(132,48,15,1);e.rounds--;e.next=n+3
      }
    }else if(e.type==='Termitator'){
      const beam=zone(157,182,51,62),claw=zone(122,150,51,66)||zone(134,167,66,81);
      if(e.closed>0)e.closed--;
      if(e.pattern===0&&(n===e.impact||n===e.impact+2)&&claw)this.damage(4,true);
      if(e.pattern===4&&n===e.impact&&beam)this.damage(3,true);
      if(n>=(e.next??8)){
        e.pattern=!this.nextRandom(3)&&beam?4:!this.nextRandom(5)&&claw?0:this.nextRandom(20);
        e.next=n+([18,20,20,13,19][e.pattern]??4);
        if(e.pattern===3)e.closed=9;
        e.impact=e.pattern===0?n+8:e.pattern===4?n+6:null
      }
      // Both gun mounts run independently of the central attack cycle.
      if(n>=4&&n%4===0){
        if(!this.nextRandom(20))shot(208,54,9,5,2);
        if(!this.nextRandom(20))shot(193,33,9,5,2)
      }
    }else if(e.type==='Gosby'){
      this.ghostStep(e,n)
    }else if(e.type==='Boozl'){
      if(n>=10&&n%10===0)shot(141,61,20,4)
    }else if(e.type==='Skudar'){
      if(n<(e.next??9))return;
      if(!this.nextRandom(4)||n===9){
        shot(226,48,4,101,5,4);e.next=n+(p.x<KX(159)?18:66)
      }else e.next=n+(p.x<KX(159)?3:51)
    }else if(e.type==='POL4')this.patrolStep(e,n)
  }
  swarmStep(n){
    const s=this.swarm,p=this.p,e=this.foes[0];
    if(!e){
      if(n<s.ready)return;
      // Each nest checks every fourth frame, right to left. The old swarm
      // releases its slot immediately after its own nest's turn.
      for(let i=this.targets.length-1;i>=0;i--){
        const t=this.targets[i],start=s.first[i];
        if(!t.hp||n<start||(n-start)%4||n===s.ready&&i>=s.source)continue;
        this.pack.push('Buzzy');this.spawn();
        const large=t.points===10,x=t.x+KX(large?1:0),y=t.y+(large?11:8)*2.2;
        const dir=p.x>x?1:-1;
        Object.assign(this.foes[0],{born:n,x,y,dir,phased:true,hp:5,max:5});
        s.source=i;break
      }
      return
    }
    if(e.disperse!=null){
      if(n>=e.disperse){
        s.ready=n+2*(5+this.nextRandom(140));
        this.foes.length=0;
        this.burst(e.x,e.y,'#ff963c',15);sound.play('break')
      }
      return
    }
    const age=n-e.born;
    if(age<8)return;
    if(age===8){e.phased=false;e.x+=e.dir*KX(30);e.y+=6.6}
    // Contact tests use the position just before the next move.
    const center=()=>e.x+e.dir*KX(.5);
    if(age>=18&&(age-18)%10===0&&this.touches(center(),e.y,KX(20.5),8.8+1e-6))this.damage(3,true);
    if(!(age%2)){
      e.fromX=e.x;e.fromY=e.y;e.shift=n;
      const dx=p.x+(p.form===2?p.dir*KX(20):0)-e.x;
      const dz=e.y-(p.y-52*2.2);
      const right=dx>=0;
      if(dx||dz<-.00001)e.x+=right?KX(5):-KX(5);
      e.y+=(dz>.00001||right&&dz>=-.00001)?-2.2:2.2
    }
    // The fire extends 16..72 columns in the facing direction and 46..54
    // above the floor. Buzzy spans -21..20 columns and ±4 vertically.
    // Its hitbox remains mirrored according to its original launch direction.
    if(n===s.flame&&p.form===2&&Math.abs(center()-p.x-p.dir*KX(44))<=KX(48.5)
        &&Math.abs(e.y-p.y+110)<=17.6+.00001){
      e.disperse=n+3;e.flash=3*FRAME
    }
  }
  enemy(e,dt){
    const p=this.p;
    e.flash=Math.max(0,e.flash-dt);e.freeze-=dt;if(e.freeze>0)return;
    e.clock+=dt;if(e.type==='Buzzy')return;
    let k=e.clock,face=Math.sign(p.x-e.x)||1;
    if(e.type!=='POL4')e.dir=face;
    const ranged=e.staticGun||['AK48','Harp','Rolo','Blinzx','Sauron7','Skudar','Grouch','Robodroop','Gosby'].includes(e.type);
    let dist=Math.abs(p.x-e.x);
    const name=e.type;
    const timed=['Blacky','Robodroop','Vopapiersvp','Sauron7','Termitator','AK48','Boozl','Skudar','Gosby'].includes(name);
    this.bossStep(e);
    if(name==='Djabame'){
      // A squat, a long leap and a pause on landing.
      const phase=(k%3.4)/3.4,flight=clamp((phase-.19)/.51,0,1);
      e.y=KFLOOR-64-136*Math.sin(flight*Math.PI);
      if(flight>0&&flight<1)e.x=clamp(e.x+face*dt*182,72,925)
    }else if(['XYL4','XYL5','XYLO1'].includes(name)){
      const [lo,hi,height]={XYL4:[409,910,335],XYL5:[456,944,232],XYLO1:[300,825,182]}[name];
      const span=hi-lo;
      e.x=lo+Math.abs((span*.74+span-1+k*137)%(2*span)-span);e.y=height;
    }else if(name==='Rolo'){
      e.x=clamp(p.x+Math.sin(k*2.42)*124+107,35,957);
      e.y=226+84*Math.sin(k*3.5)
    }else if(name==='Blinzx'){
      e.x=500+615*Math.cos(k*1.71);e.y=170+50*Math.sin(k*3.42);
    }else if(name==='Gromx'||name==='Gromalin'){
      e.buried=name==='Gromx'&&k<.68;
      e.y=e.buried?KFLOOR-13:KFLOOR-56;
      if(!e.buried)e.x=clamp(e.x+face*dt*(dist>160?169:dist<126?-35:0),45,955)
    }else if(name==='Gromlo'){
      e.x=clamp(e.x+face*dt*(dist>151?138:dist<116?-41:0),45,955);
      e.y=Math.min(240,101+79*k)+33*Math.sin(k*5.1)
    }else if(name==='Zlorus'){
      const min=this.room.id===20?580:255;
      e.x=min+(1030-min)*(.5+.5*Math.cos(1.72*k));e.y=349+16*Math.sin(3*k);
    }else if(name==='Cervax'){
      e.x=500+385*Math.cos(Math.max(0,k-1.35)*1.31);e.y=228+94*Math.sin(k*2.9);
    }else if(name==='Harp'||name==='Chic'||name==='Grouch'){
      const speed=k%2.32<1.32?186:0;
      e.x=clamp(e.x+face*dt*(dist>144?speed:dist<92?-speed:0),50,950);
      e.y=KFLOOR-64-(this.room.id===47?48:this.room.id===60?21:0)
    }else if(name==='Carryl'){
      e.x=clamp(e.x+face*dt*(dist>98?145:0),40,960);e.y=340-120*Math.max(0,1-k/1.85)
    }else if(name==='Razor'){
      e.x=clamp(e.x+face*dt*(dist>49?(k%1.7<.45?340:120):0),35,965);
      e.y=KFLOOR-39-49*Math.max(0,Math.sin(k*4))
    }else if(name==='Zombie'){
      e.y=KFLOOR-64;
      e.x=clamp(e.x+face*dt*(dist>144?171:dist<105?-91:0),42,958);
      if(this.room.id!==73&&k>1.34&&!e.released){
        e.released=true;this.shots.push({x:e.x,y:e.y-72,vx:face*328,vy:0,hit:14,life:4,owner:false})
      }
    }else if(name==='Cracouzak'){
      e.x=clamp(e.x+face*dt*(dist>108?145:dist<82?-41:0),45,955);
      e.y=(this.room.id===109?305:286)+10*Math.sin(k*5)
    }else if(e.type==='Double'){
      e.form=p.form;e.x=1000-p.x;e.y=p.y-65;e.dir=-p.dir;
      e.attack=Math.max(0,(e.attack||0)-dt);
    }else if(e.type==='Gosby'){
      e.y=e.altitude??KZ(60)
    }else if(e.type==='Termitator'){
      e.x=KX(227);e.y=KZ(68);
    }else if(e.aerial){
      if(!e.staticGun)e.x=clamp(e.x+face*dt*(dist<65?-61:116),50,950);
      e.y=253+Math.sin(k*2.9)*52
    }else if(!e.staticGun){
      let speed=101;
      if(e.type==='Khoelmos'){speed=k%3.8<.7?318:58;e.y=KFLOOR-57-59*Math.max(0,Math.sin(4*k))}
      e.x=clamp(e.x+face*dt*speed*(dist>(ranged?282:53)?1:0),42,958);
    }
    if(ranged&&!timed&&name!=='POL4'&&(e.fire-=dt)<=0){
      const angle=name==='Blinzx'?Math.PI/2:Math.atan2(p.y-74-e.y,p.x-e.x),speed=(e.rank>=150?284:207)+this.run.level*16;
      const spread=name==='Grouch'?[-.13,.13]:[0];
      for(const a of spread)this.shots.push({x:e.x,y:e.y,vx:speed*Math.cos(angle+a),vy:speed*Math.sin(angle+a),hit:e.rank>=160?13:7,life:5,owner:false});
      e.fire=(name==='Blinzx'?.47:1.85)-.08*(this.run.level-1);sound.play('pulse')
    }
    if(!e.aerial&&['Harp','Chic','Grouch','Carryl','Djabame','Gromx','Gromalin','Razor','Zlorus','Zombie'].includes(name)){
      const surface=KGround(this.room,clamp(e.x,0,999));if(surface<500)e.y+=surface-KFLOOR
    }
    if(!timed&&name!=='POL4'&&e.type!=='Double'&&!e.phased&&!e.buried&&this.touches(e.x,e.y,e.aerial?24:33,e.aerial?22:36)&&e.clock>.5)this.damage(e.rank>=150?15:7)
  }
  timedShot(b,dt){
    // A collision probe runs once per animation frame. Interpolate only its artwork.
    b.elapsed=b.elapsed==null?b.phase:b.elapsed+dt;
    const t=b.elapsed/FRAME,i=Math.floor(t+1e-8);
    const distance=f=>{
      const a=Math.max(0,f-Math.max(0,b.delay-1)),k=Math.floor(a);
      return b.speed*f+b.accel*k*(a-(k+1)*.5)
    };
    b.x=b.startX-KX(distance(t));b.life-=dt;
    if(i===b.checked)return;
    b.checked=i;
    const gun=b.source==='Termitator';
    if(i<(gun?3:2))return;
    // The central mounts test after moving. The other guns test before moving.
    const x=b.startX-KX(distance(gun?i:i-1));
    let box;
    switch(b.source){
      case 'AK48':box=[-5,5,-1,0];break;
      case 'Boozl':box=[-9,10,-6,6];break;
      case 'Termitator':box=[-8,31,-1,1];break;
      case 'Blacky':box=i<6?[-17,-12,-2,2]:[-11,33,-2,2];break;
      case 'Skudar':box=i<6?[-15,-10,-2,2]:[-15,29,-2,2];break
    }
    const [l,r,z,h]=box;
    if(this.touches(x+KX((l+r)*.5),b.y-1.1*(z+h),KX((r-l)*.5),1.1*(h-z),this.probe||this.p)){
      this.damage(b.hit,true);b.life=0
    }
  }
  update(dt){
    if(this.menu||this.command)return;
    const p=this.p;
    this.run.playTime+=dt;
    if(this.run.systems[3])dt*=3/5;
    this.age+=dt;this.time+=dt;this.edgeWait-=dt;
    for(let k of ['morph','lock','stun','attack','inv','hook'])p[k]=Math.max(0,(p[k]||0)-dt);
    if(this.mode?.type==='final'&&!this.drone)this.orderStep(dt);
    if(this.bubble){
      const b=this.bubble;
      if(!b.fall){
        b.x=KX(160+3*Math.sin(this.age*.85));b.y=KZ(122+6*Math.cos(this.age*.92))
      }else{
        b.y+=dt*320;
        if(Math.abs(p.x-b.x)<54&&b.y>p.y-123&&b.y<=p.y){this.acquire(99);this.bubble=null}
        if(b.y>p.y){this.bubble=null;this.tell(T('Missed • re-enter the chamber','Мимо • войди в зал ещё раз'))}
      }
    }
    if(this.room.sweep&&(this.sweepWait-=dt)<=0){
      const reverse=this.room.id===65;
      this.shots.push({x:reverse?10:990,y:reverse?286:308,vx:reverse?260:-232,vy:0,life:5,hit:30,owner:false});
      this.sweepWait=2.35
    }
    if(this.drone)this.droneStep(dt);
    else if(!p.jet&&this.pressed('attack','shift')&&!p.air&&!p.morph&&!p.charging)this.directional();
    if(this.menu)return;
    p.y+=p.hiccupLift;p.hiccupLift=0;
    this.move(dt);
    if(!this.age)return; // A crossing starts both room and enemy clocks at zero.
    if(p.hiccup>2*FRAME+1e-8&&p.hiccup<=4*FRAME+1e-8){
      p.hiccupLift=6*2.2;p.y-=p.hiccupLift
    }
    if(this.menu)return;
    if(p.discharge>0&&(p.discharge-=dt)<=1e-8){
      p.discharge=0;
      const boss=this.foes.find(e=>e.type==='Skudar');
      if(boss&&p.x>=KX(159)&&p.x<=KX(172))this.strike(boss,'jupiter',boss.hp);
      else this.tell(T('Move closer before charging Z8','Заряди Z8 ближе к боссу'))
    }
    const frame=Math.floor(this.age/FRAME+1e-8),tick=frame!==this.rolls.frame;
    if(tick){this.rolls.frame=frame;this.roomRolls(frame)}
    if(this.menu)return;
    if(tick&&this.swarm)this.swarmStep(frame);
    for(const e of this.foes){
      const x=e.x;this.enemy(e,dt);
      const travel=(e.x-x)*e.dir;
      e.odometer=(e.odometer||0)+travel;
      e.stride=Math.abs(travel)>.0001?1:Math.max(0,(e.stride||0)-9*dt)
    }
    if(this.barrel&&this.time>=this.barrel.at){
      this.shots.push(this.barrel);this.barrel=null
    }
    for(const b of this.shots){
      if(b.timed){this.timedShot(b,dt);continue}
      if(b.execution)b.vx=Math.max(-2100,b.vx-dt*1680);
      if(b.rocket)b.vx=Math.sign(b.vx)*Math.min(1250,Math.abs(b.vx)+dt*1740);
      b.x+=dt*b.vx;b.y+=dt*b.vy;b.life-=dt;
      if(b.owner){
        const target=b.side==null?null:this.targets.find(t=>{
          const [l,r,bottom,top]=t.bounds;
          return t.hp>0&&b.x+KX(b.side<0?2:1)>=t.x+KX(l)&&b.x-KX(b.side>0?2:1)<=t.x+KX(r)
            &&b.y+4.4>=t.y-2.2*top&&b.y-4.4<=t.y-2.2*bottom
        });
        if(target){
          this.run.targets[target.key]=--target.hp;
          this.burst(target.x,target.y,'#ff9842',target.hp?8:27);sound.play(target.hp?'tap':'break');
          if(!target.hp){
            this.run.score+=target.points;
            if(target.loot&&!this.has(target.loot)){
              this.run.jupiterDown=true;this.jupiter={x:target.x,y:target.y,age:0}
            }
            if(!this.targets.some(t=>t.hp)){
              if(!this.run.cleared.includes(this.room.id))this.run.cleared.push(this.room.id);
              this.pack=[];
              this.tell(T('Passage open →','Проход открыт →'))
            }
          }
          b.life=0;continue
        }
        if(this.bubble&&!this.bubble.fall&&Math.hypot(this.bubble.x-b.x,this.bubble.y-b.y)<43){
          this.bubble.fall=1;b.life=0;this.burst(this.bubble.x,this.bubble.y,'#95fdfc',33);sound.play('break')
        }
        if(this.room.id===108&&!this.done('bulkhead')&&b.vx>0&&b.x>=KX(260)){
          if(b.kind==='torpedo'&&!--this.run.bulkhead)this.flag('bulkhead');
          this.burst(KX(260),b.y,'#ffa347',b.kind==='torpedo'?28:5);b.life=0
        }
        if(this.room.id===25&&b.kind==='torpedo'&&b.vx>0&&b.x>=884&&!this.done('seal')){
          this.flag('seal');this.burst(881,321,'#ffaa66',44);sound.play('break');b.life=0
        }
        for(const e of this.foes){
          if(e.type==='Buzzy')continue;
          if(e.type==='Termitator'){
            if(b.x>=KX(225)&&b.x<=KX(233)&&b.y>=KZ(104)&&b.y<=KZ(97)){
              this.strike(e,b.kind,b.hit);b.life=0;break
            }
            continue
          }
          if(Math.abs(b.x-e.x)<48&&Math.abs(b.y-e.y)<(e.aerial?61:59)){
            this.strike(e,b.kind,b.hit);b.life=0;break
          }
        }
      }else if(this.touches(b.x,b.y,4,4)){
        if(b.rocket||b.execution)this.lose();else this.damage(b.hit);b.life=0
      }
    }
    this.shots=this.shots.filter(b=>b.life>0&&b.x>(b.timed?-310:-5)&&b.x<1005&&b.y>0&&b.y<500);
    for(const b of this.sparks){b.x+=b.dx*dt;b.y+=b.dy*dt;b.dy+=520*dt;b.life-=dt}
    this.sparks=this.sparks.filter(b=>b.life>0);
    const dead=this.foes.some(e=>e.hp<=0);this.foes=this.foes.filter(e=>e.hp>0);
    if(dead&&!this.foes.length&&!this.room.targets){
      if(this.pack.length)this.spawnWait=.61;
      else{if(!this.run.cleared.includes(this.room.id))this.run.cleared.push(this.room.id);this.tell(T('Sector clear','Сектор чист'),1)}
    }
    if(!this.foes.length&&this.pack.length&&(this.spawnWait-=dt)<=0)this.spawn()
    if(tick)this.playerRolls(frame)
  }
}
