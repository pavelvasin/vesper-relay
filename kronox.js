'use strict';
const KYO={
  1:['Battle axe','Боевой топор'],2:['Magnetic grapple','Магнитный трос'],3:['X44 torpedo','Торпеда X44'],
  5:['Cyberstyx 007','Киберстикс 007'],6:['Globos shield','Щит «Глобос»'],7:['Bio-Hypnotix','Биогипнотикс'],
  8:['Jupiter Alpha','Юпитер Альфа'],21:['POL4 radar','Радар ПОЛ4'],35:['Fortran coolant','Охладитель Фортран'],
  41:['Bionic inverter','Бионический инвертор'],64:['Multilens','Мультилинза'],99:['Turbo Mutant','Турбомутант']
};
const MachineNames=()=>T(['Cyborg','Dino','Tank'],['Киборг','Дино','Танк']);
const KRank={Djabame:30,Gromx:12,Gromlo:9,Gromalin:45,Buzzy:15,Khoelmos:112,Zlorus:53,
  XYL4:32,XYL5:34,XYLO1:101,Chic:40,Harp:55,Grouch:70,Carryl:20,Drax:30,Razor:40,Blinzx:50,Rolo:50,
  POL4:1000,Cervax:100,Blacky:150,Polyglot:5,Zombie:58,Robodroop:500,Cracouzak:200,Vopapiersvp:200,
  AK48:200,Sauron7:200,Boozl:200,Skudar:200,Gosby:1000,Termitator:5000,Double:250};
const KFLOOR=399;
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
  constructor(level=1,restore=null){
    this.run=restore?structuredClone(restore):{at:1,level,gear:[],visits:[],cleared:[],done:[],floor:1,pressure:98,revision:31,
      score:0,seed:Math.floor(Math.random()*0x7fffffff),playTime:0};
    if(!this.run.revision){
      this.run.revision=31;this.run.floor=[1,2,4,3,0][this.run.floor]??this.run.floor;this.run.pressure=this.done('pressure')?137:98;
      if(this.run.at===46||this.run.at===53)this.run.done=this.run.done.filter(k=>k!=='boots')
    }
    this.p={form:1,x:190,y:KFLOOR,dir:1,hp:100,walk:0,guard:0,inv:0,morph:0,lock:0,stun:0,attack:0};
    this.keys=new Set();this.time=0;this.menu=null;this.message='';this.until=0;
    this.enter(this.run.at,restore?Atlas[this.run.at].x:185);
  }
  has(k){return this.run.gear.includes(k)}
  done(k){return this.run.done.includes(k)}
  flag(k){if(!this.done(k))this.run.done.push(k)}
  tell(s,len=2.6){this.message=s;this.until=this.time+len}
  nextRandom(n){this.run.seed=(Math.imul(1664525,this.run.seed)+1013904223)>>>0;return Math.floor(n*this.run.seed/4294967296)}
  acquire(k){
    if(!this.has(k)){this.run.gear.push(k);this.run.score+=100;sound.play('get')}
    this.tell('KYO Z'+k+'  ·  '+T(...KYO[k]))
  }
  enter(id,x){
    const r=this.room=Atlas[id],s=this.run,p=this.p;
    if(!s.visits.includes(id))s.visits.push(id);
    this.age=0;this.dropX=r.drop&&s.cleared.includes(id)?640:null;this.shots=[];this.sparks=[];this.mode=null;this.drone=null;this.menu=null;
    this.message='';this.until=0;this.lastAction='';this.arrow=0;
    Object.assign(p,{x,y:KFLOOR,vy:0,vx:0,air:false,move:0,attack:0,stun:0,lock:0,swing:null,inv:.7,guard:0});
    this.pack=s.cleared.includes(id)?[]:[...r.foes];this.foes=[];this.spawnWait=0;
    this.spawn();
    if(id===1)this.tell(T('Kenrae online. Reach the city beyond the marsh.','Кенрай на связи. За болотами нас ждёт город.'),4);
    if(id===29)this.tell(T('Use ↑ ↓ to select a floor. Walk left or right to exit.','Выбери этаж стрелками ↑ ↓ и выйди влево или вправо.'),4);
    if(id===71)p.dir=-1;
    if(id===54&&!this.done('boots')){this.flag('boots');this.tell(T('Space boots • Hold ↑, release and steer','Космоботинки • Зажми ↑, отпусти и управляй полётом'),4)}
    if(id===91&&airState(s.pressure).raised)this.flag('pressure');
    if(r.steps)p.y=r.steps.find(([l,b])=>p.x>=l&&p.x<=b)?.[2]??KFLOOR;
    if(id===34&&x===500)p.x=310;
    if(r.sweep)this.sweepWait=1.7;
    if(r.unknown)this.tell(T('Colony detected • count unknown','Колония • число врагов неизвестно'));
    this.edgeWait=.25;this.platformX=this.ferry();
  }
  spawn(){
    if(!this.pack.length)return;
    const type=this.pack.shift(),rank=KRank[type],aerial=['Gromlo','Buzzy','Drax','Blinzx','Rolo','Cervax','Boozl','Gosby'].includes(type);
    const staticGun=['XYL4','XYL5','XYLO1','Djabame','Blacky','Robodroop','Vopapiersvp','Sauron7','AK48','Skudar','Boozl','Termitator','POL4','Cervax'].includes(type);
    const max=Math.round((rank>500?65:rank>160?42:rank>65?26:rank>20?16:10)*(1+.14*(this.run.level-1)));
    const anchor=({Djabame:772,Gromx:778,Rolo:253,Carryl:735,Blacky:847,Robodroop:772,
      Vopapiersvp:500,AK48:500,Sauron7:500,Boozl:500,Skudar:813,Polyglot:900,POL4:187})[type]||800;
    const x=this.p.x>540&&type!=='POL4'?1000-anchor:anchor;
    this.foes.push({type,rank,x,origin:x,y:aerial?244:KFLOOR-64,dir:x>this.p.x?-1:1,clock:0,aerial,staticGun,max,hp:max,
      fire:1.4,flash:0,delay:0,freeze:0,serial:0,form:1});
  }
  burst(x,y,color,n=12){
    for(let i=0;i<n;i++){
      const a=Math.random()*6.28,v=60+Math.random()*220;
      this.sparks.push({x,y,dx:v*Math.cos(a),dy:v*Math.sin(a)-55,color,life:.25+Math.random()*.33})
    }
  }
  ferry(){
    const r=this.room;if(!r.platform)return -1000;
    const [a,b]=r.holes[0];return (a+b)/2-Math.cos(this.age*2*Math.PI/r.platform)*(b-a-110)/2
  }
  hazard(h){return ((this.age+h[3])%h[2])/h[2]}
  change(n){
    const p=this.p;
    if(p.morph>0||p.stun>0||p.air||p.swing||this.drone||this.menu||p.form===n||p.charging)return;
    if(n===1&&this.room.ceiling&&p.x>304&&p.x<695)return this.tell(T('Low passage','Низкий проход'));
    if(n!==3&&this.room.id===91&&p.x>=682&&p.x<=770)return this.tell(T('Clear the hatch first','Сначала выезжай из-под затвора'));
    p.oldForm=p.form;p.form=n;p.morph=.24;p.lock=.24;p.attack=0;sound.play('switch');
    this.burst(p.x,p.y-78,'#8af5ec',22)
  }
  damage(amount){
    let p=this.p;if(p.inv>0||this.menu||p.guard>0)return;
    p.hp=Math.max(0,p.hp-Math.round(amount*(.86+this.run.level*.14)));
    p.inv=.93;p.stun=.15;sound.play('hurt');this.burst(p.x,p.y-76,'#ff6535');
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
    if(this.drone){this.drone=null;this.keys.clear();return true}
    return false
  }
  pressed(...k){return k.some(code=>this.keys.has(code))}
  key(code,down){
    if(!down){this.keys.delete(code);if(this.p.charging===code)this.releaseBoots();if(code==='down'||code==='shift')this.cycled=false;return}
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
      if(code==='use'||code==='scout')this.drone=null;
      if(code==='attack')this.dronePulse();
      return
    }
    if(['1','2','3'].includes(code)){this.change(+code);return}
    if(code==='use'){this.interact();return}
    if(code==='scout'){this.scout();return}
    if(code==='radar'){this.radar();return}
    if(this.room.boots&&this.done('boots')&&this.p.form===1&&['attack','up'].includes(code)&&!this.p.air&&!this.p.lock&&!this.p.stun){this.p.charging=code;this.p.power=0;return}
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
    return [Number(this.pressed('right','ne','se'))-Number(this.pressed('left','nw','sw')),
      Number(this.pressed('down','sw','se'))-Number(this.pressed('up','nw','ne'))]
  }
  directional(){
    let [x,y]=this.vector(),p=this.p;
    if(!x&&!y&&!this.pressed('attack'))return;
    if(!x&&y===1){if(!this.cycled){this.cycled=true;this.change(p.form%3+1)}return}
    if(p.form===1){
      if(y>0&&x===p.dir){
        if(this.room.device)return this.interact();
        return this.tell(T('Connect under an ALOG 11 or at a console','Подключайся под ALOG 11 или у пульта'))
      }
      if(y<0&&x===0)return this.action('jump');
      if(y<0&&x)return this.action(x===p.dir?'cable':'jupiter',p.dir);
      if(y>0)return this.action('fork',p.dir);
      if(x)return this.action(x===p.dir?'punch':'axe',p.dir);
      return this.action(this.has(1)?'axe':'punch',p.dir)
    }
    if(p.form===2){
      if(x&&y<0)return x===p.dir?this.scout():this.action('hypno');
      if(x&&y>0)return this.action(x===p.dir?'tail':'shield');
      if(y<0)return this.action('flame');
      return this.action(x===-p.dir?'tail':'bite')
    }
    if(y>0&&x)return x===p.dir?this.radar():this.action('torpedo');
    if(x)p.dir=x;
    return this.action('cannon',x,y)
  }
  radar(){
    if(this.p.form!==3||!this.has(21))return this.tell(T('Tank • Requires radar Z21','Танк • Нужен радар Z21'));
    sound.play('pulse');this.radarUntil=this.time+6;
    this.tell(this.done('stomach')?'POL4   ×':'Z21   /   POL4   •   '+T('Floor ','Этаж ')+(this.done('trap')?4:this.patrol()),4)
  }
  releaseBoots(){
    const p=this.p;delete p.charging;
    p.vy=-530-265*p.power;p.vx=p.dir*(400+200*p.power);
    p.air=true;p.lock=.2;sound.play('jump')
  }
  action(kind,x=0,y=0){
    const p=this.p,r=this.room;
    if(p.lock>0||p.stun>0||p.swing||p.charging||this.menu||this.drone)return;
    const gear={axe:1,cable:2,torpedo:3,shield:6,hypno:7,jupiter:8}[kind];
    if(gear&&!this.has(gear))return this.tell(T('Requires ','Нужен ')+ 'KYO Z'+gear);
    if(kind==='jump'){
      if(p.form!==1||p.air)return;
      if(r.ceiling||r.id===91&&!this.done('pressure'))return this.tell(T('Not enough headroom','Низкий потолок'));
      const boots=r.boots&&this.done('boots');
      p.vy=boots?-795:-591;p.air=true;p.vx=p.dir*(boots?600:425);p.lock=.2;sound.play('jump');
    }else if(kind==='cable'){
      if(p.form!==1)return;
      if(!r.cable&&!r.ledges.length&&r.device!=='hatch')return this.tell(T('No magnetic rail overhead','Наверху нет магнитной балки'));
      if(r.device==='hatch'&&Math.abs(p.x-r.x)<138){
        this.flag('latch');p.hook=.43;p.lock=.43;sound.play('dash');
        this.burst(r.x,109,'#ffdb70');this.tell(T('Latch released','Засов открыт'))
      }
      if(r.device==='hatch')return;
      p.dir=x||p.dir;p.swing={from:p.x,to:clamp(p.x+p.dir*713,35,965),t:0};p.lock=1.09;sound.play('dash');
    }else if(kind==='shield'){
      if(p.form!==2)return this.tell(T('Select Dino','Выбери Дино'));
      if(p.recharge>0)return this.tell(T('Shield charging','Щит заряжается'));
      p.guard=3.5;p.recharge=7;p.lock=.2;sound.play('switch')
    }else{
      if(kind==='hypno'&&p.form!==2||kind==='jupiter'&&p.form!==1)return;
      const missile=kind==='torpedo',gun=kind==='cannon',hyp=kind==='hypno';
      p.lock=({punch:.26,fork:.39,axe:.49,tail:.35,bite:.42,flame:.19,cannon:.25,torpedo:.91,hypno:.62,jupiter:.72})[kind]||.25;
      if(this.has(99))p.lock*=.76;
      p.attack=Math.min(.31,p.lock);p.animLength=p.attack;
      if(missile||gun||hyp){
        let angle=y<0?(x?-.60:-Math.PI/2):0;
        p.angle=angle;const dx=Math.cos(angle)*p.dir,dy=Math.sin(angle);
        this.shots.push({kind,x:p.x+dx*48,y:p.y-65+dy*42,vx:dx*(missile?493:735),vy:dy*735,
          life:2,hit:missile?18:hyp?9:5,owner:true});sound.play(missile?'break':'shot')
      }else{
        const reach={punch:117,axe:161,fork:217,tail:255,bite:209,flame:268,jupiter:345}[kind],dir=kind==='tail'?-p.dir:p.dir;
        sound.play(kind==='flame'||kind==='tail'?'fire':kind==='jupiter'?'pulse':'axe');
        for(let e of this.foes){
          const dx=(e.x-p.x)*dir;
          if(dx>=-46&&dx<reach+39&&Math.abs(e.y-(p.y-93))<(kind==='flame'||kind==='jupiter'?176:118))
            this.strike(e,kind,({punch:7,axe:11,fork:6,tail:7,bite:12,flame:5,jupiter:21})[kind])
        }
        if(kind==='axe'||kind==='fork')this.shots=this.shots.filter(b=>b.owner||Math.abs(b.x-p.x)>reach)
      }
    }
    this.lastAction=kind;
    if(this.foes[0]?.type==='Double'&&p.attack>0){
      const e=this.foes[0];
      (e.echo??=[]).push({at:e.clock+.62,form:p.form,kind,angle:p.angle||0})
    }
    if(this.mode?.type==='final')this.answer(kind)
  }
  strike(e,kind,amount){
    const armored={Gromx:['bite','tail','flame'],Gromlo:['fork','flame','tail','axe'],Buzzy:['flame','tail'],
      Zlorus:['bite','tail'],Gromalin:['axe','bite'],XYLO1:['axe','fork','cannon'],Chic:['axe','bite','tail'],
      Carryl:['bite','flame','tail'],Cervax:['hypno'],Cracouzak:['torpedo','jupiter'],Vopapiersvp:['axe','jupiter'],
      Termitator:['cannon','torpedo'],Boozl:['hypno'],Skudar:['jupiter'],POL4:[]};
    if(e.hp<=0)return;
    const closed=(e.type==='Sauron7'&&e.clock%3.5<2)||(e.type==='AK48'&&e.clock%3.9<2.3)||
      (e.type==='Gosby'&&Math.sin(e.clock*2)<-.22)||(e.type==='Termitator'&&e.clock%3.4<1.6)||
      (e.type==='Robodroop'&&e.clock%3<1.15)||(e.type==='Double'&&e.form===this.p.form)||(e.type==='Gromx'&&e.buried)||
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
    if(type==='POL4')return T('Siphon the core with Cyberstyx','Доберись до ядра Киберстиксом');
    if(type==='Double')return T('Change form before your reflection does','Смени форму раньше двойника');
    if(type==='Termitator')return T('Tank • Fire while the heart is open','Танк • Стреляй в открытое сердце');
    if(type==='Skudar')return 'Z8  ·  '+T('Cyborg + J','Киборг + J');
    if(type==='Cracouzak')return T('Use an X44 torpedo','Примени торпеду X44');
    if(type==='XYL5'||type==='XYLO1')return T('Tank • intercept on the upper diagonal','Танк • стреляй по диагонали вверх');
    if(type==='Blacky')return T('Shield the approach • strike the turret up close','Под прикрытием щита дойди до турели и бей в упор');
    if(['AK48','Sauron7','Robodroop'].includes(type))return T('Fire when the shield drops','Стреляй, когда исчезнет щит');
    if(type==='Gosby')return T('Strike when the ghost takes shape','Бей призрака, когда он обретёт плоть');
    if(e.aerial)return T('Catch it in Dino’s fire','Подожги цель огнём Дино');
    return T('Tank • Space to shoot. Cyborg • F to parry.','Танк • Пробел для стрельбы. Киборг • F для парирования.')
  }
  patrol(){return Math.floor(this.run.playTime/8)%5}
  floorText(){
    const f=this.run.floor;
    return T('Floor ','Этаж ')+f+'   /   '+[T('Foundry','Завод'),T('Control','Управление'),T('WX01 • Caverns','WX01 • Пещеры'),T('Silmacom','Силмаком'),T('Assessment','Экзамен'),T('Skyport','Небесный порт')][f+1]
  }
  vertical(d){
    const r=this.room;
    if(this.foes.length||this.pack.length)return;
    if(r.id===33&&!this.done('latch'))return this.tell(T('Pull the latch with your cable','Сорви засов тросом'));
    if(r.device==='return'&&!this.done('teleport'))return this.tell(T('Teleporter offline. Enable at floor 0.','Включи телепорты на этаже 0.'));
    this.enter(r[d],500)
  }
  exit(dir){
    const r=this.room,p=this.p,s=this.run;
    if(this.edgeWait>0)return;
    this.edgeWait=.32;
    let dest=dir===1?r.right:r.left;
    if(r.id===29){
      if(dir===1&&s.floor>=0&&!this.done('trap')){
        if(!this.has(21))return this.tell(T('WX01 • floor 1 ←   Install Z21','WX01 • этаж 1 ←   Установи Z21'));
        if(this.patrol()===s.floor)return this.tell(T('POL4 is outside. Wait for the patrol to move.','ПОЛ4 за дверью. Подожди, пока он уйдёт.'),.8)
      }
      dest=dir===1?[72,68,30,50,64,53][s.floor+1]:s.floor===1?28:s.floor===4?71:0;
      if(dest===71&&(!this.has(5)||!this.has(6)))return this.tell(T('Find Z5 through the caves and Z6 at the skyport','Найди Z5 за пещерами и Z6 в порту'));
      if(dest===71&&!this.done('trap'))return this.tell(T('Program the stomach chamber first','Сначала настрой зал-желудок'))
    }
    if(!dest)return this.tell(r.id===29?this.floorText():T('No exit here','Здесь нет выхода'),1);
    if((this.foes.length||this.pack.length)&&(dir>0||r.id===71&&dir<0))return this.tell(T('Clear the area','Зачисти территорию'));
    if(dir>0){
      if(r.device==='pressure'&&p.form!==3)return this.tell(T('Switch to Tank','Прими форму Танка'));
      if(r.item&&!this.has(r.item))return this.tell(T('Collect the cartridge','Подбери картридж'));
      const condition={25:'seal',48:'kafka',85:'words',86:'pipe',91:'pressure',
        106:'blind',110:'h4',112:'piano',126:'arod'}[r.id];
      if(condition&&!this.done(condition)||r.device==='isaak'&&!this.done(r.id))return this.tell(this.hint());
      if(r.id===61&&!this.has(6))return this.tell(T('Install the shield at Undo • E','Загрузи щит на терминале Undo • E'));
    }
    if(dest===29)s.floor=r.id===28||r.id===30?1:r.id===50?2:r.id===53?4:r.id===64?3:r.id===72?-1:0;
    if(s.training&&dest===6)return this.panel(T('Training complete','Тренировка пройдена'),T('Ready for Kronox?','Готов к Кроноксу?'),[[T('Start','Начать'),'restart'],[T('Main menu','В меню'),'home']],'end');
    this.enter(dest,dir>0?46:954);
    if(r.id===71)this.run.floor=4;
    if(r.id===29&&[30,53].includes(dest)&&!this.done('teleport'))this.tell(T('Return pads offline • Activate on floor 0','Порталы отключены • Включи на этаже 0'),4)
  }
  hint(){
    const r=this.room,k=r.device,p=this.p;
    if(this.until>this.time)return this.message;
    if(this.mode?.type==='final')return this.orderText();
    if(this.drone)return this.drone.blind?T('High tone • steer up    Low tone • steer down','Высокий звук — вверх, низкий — вниз'):T('Arrows to fly • Space to discharge • V to recall','Стрелки — полёт • Пробел — разряд • V — вернуть');
    if(this.foes[0])return this.weakness(this.foes[0]);
    if(r.suspended&&!this.has(2))return T('Jump for the suspended cartridge','Подпрыгни за подвешенным картриджем');
    if(r.droneId&&!this.has(r.item))return T('Hidden KYO • Dino + V on the left • Space at the relay','Тайник KYO • Дино + V слева • Пробел у реле');
    if(r.drop&&!this.has(r.drop)&&this.dropX)return T('Recover X44 from the wreck','Забери X44 из обломков');
    if(r.item&&!this.has(r.item))return 'KYO Z'+r.item+' • '+T(...KYO[r.item]);
    if(r.cable)return T('Cyborg • grapple from the edge with G','Киборг • у края забрось трос клавишей G');
    if(r.boots)return T('Cyborg • Hold ↑ to charge boots. Release to jump.','Киборг • Зажми ↑ для разгона и отпусти для прыжка.');
    if(r.platform&&k!=='alog')return T('Ride the moving platform','Переправься на движущейся платформе');
    if(r.id===29)return this.floorText()+'  ↑ ↓  ·  ← →'+(this.has(21)&&!this.done('trap')?T('    Tank + T • radar','    Танк + T • радар'):'');
    if(k==='stomach'&&this.done(k))return T('Return to the floor 0 console →','Вернись к пульту на этаже 0 →');
    if(k==='words'&&!this.done(k))return T('Polyglot • Consult Silmacom. Approach as Cyborg and press E.','Полиглот • Вспомни словарь Силмаком. Подойди Киборгом и нажми E.');
    if(k==='pair'||k==='valve')return T('At the wheel press E • watch the pressure','У вентиля нажми E • следи за давлением');
    if(k==='pressure')return this.done(k)?T('Hatch raised • Tank only →','Затвор поднят • Проедет только Танк →'):T('Back pressure • E for the circuit','Противодавление • E для схемы');
    if(r.ceiling)return T('Low clearance • Use Dino or Tank','Низкий потолок • Дино или Танк');
    if(k==='branch')return T('At the shaft use ','У шахты нажми ')+(r.up?'↑ ':'')+(r.down?'↓':'');
    if(k==='alog')return T('Stand below the station as Cyborg • E to save','Встань под станцией Киборгом • E для сохранения');
    if(k==='seal'&&!this.done(k))return T('Sakaspa armor • Tank + X44 [R]','Броня Сакас-па • Танк + X44 [R]');
    if(k==='control'&&this.done('underworld'))return T('Lift • Floor −1','Лифт • Этаж −1');
    if(k==='hatch')return this.done('latch')?T('At the shaft press ↑','У шахты нажми ↑'):T('Cyborg • G to release the latch','Киборг • G для снятия засова');
    if(k==='return')return T('Teleporter • E','Телепорт • E');
    if(['pipe','blind','stomach'].includes(k)&&!this.done(k))return T('Dino • launch Cyberstyx with V','Дино • выпусти Киберстикса клавишей V');
    if(k==='undo'&&this.has(6))return T('Globos ready • Return pad →','Щит готов • Портал возврата →');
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
    if(d==='coil'){p.vy=-828;p.vx=p.x>500?-552:552;p.air=true;return sound.play('jump')}
    if(d==='isaak'){
      this.flag(r.id);
      const i=(r.id-111)/3;
      return panel(T([
        'Isaak here. Listen for five notes. The gate responds to the same intervals on seven keys.',
        'Your double can copy every form. It needs a moment to catch up.',
        'The colony is one creature. Fire at its heart as the shell opens.',
        'A spirit guards the tower. Watch its outline. Strike when it becomes solid.',
        'AROD-7 reads our actions as commands. Return each order before its timer expires.'
      ],[
        'Это Исаак. Запомни пять нот. Чтобы открыть ворота, повтори их на семи клавишах.',
        'Двойник копирует все формы. Ему нужно мгновение, чтобы догнать тебя.',
        'Колония — единое существо. Бей в сердце, когда раскрывается панцирь.',
        'Башню охраняет дух. Следи за контуром и бей, когда он обретёт плоть.',
        'Для АРОД-7 наши действия — команды. Повторяй каждую до истечения времени.'
      ])[i],[[T('Enter pyramid','Войти в пирамиду'),null]])
    }
    if(d==='piano'&&!this.done(d))return this.piano();
    if(d==='arod'&&!this.done(d))return this.finale();
    if(d==='throne')return this.panel('AROD-8',T('AROD-7 falls silent. The throne recognizes the mind of Kenrae. The next name on the console is yours.','АРОД-7 умолкает. Трон распознаёт сознание Кенрая. На пульте загорается твоё новое имя.')+'  ·  '+s.visits.length+'/130  ·  '+s.score,[[T('Main menu','Главное меню'),'home']],'end');
    if(d==='seal')return this.tell(T('Use Tank and launch an X44 with R','Выбери Танк и запусти X44 клавишей R'));
    if(p.form!==1)return this.tell(T('Connect as Cyborg','Подключись Киборгом'));
    if(d==='alog'){
      p.hp=100;s.at=r.id;const ok=storeLocal('kronox.3',s);sound.play('get');
      return this.tell(ok?T('ALOG • Power restored and game saved','ALOG • Энергия восстановлена, игра сохранена'):T('Storage unavailable • Power restored','Нет доступа к хранилищу • Энергия восстановлена'))
    }
    if(d==='wx')return panel(T('Choose an auxiliary program. Reconnect to install another.','Выбери программу. Подключись повторно для установки следующей.'),[pick(41),pick(35),pick(21),pick(64),leave]);
    if(d==='kafka')return panel(T('Transfer flight control to Dino?','Передать Дино управление разведчиком?'),[[T('Download Z5','Загрузить Z5'),()=>{this.acquire(5);this.flag(d)}],leave]);
    if(d==='undo')return panel(T('Dino’s Globos field shields the Mutant and Cyberstyx. It holds through a transformation.','Щит Дино «Глобос» защищает Мутанта и разведчика. Поле сохраняется при смене формы.'),[pick(6),leave]);
    if(d==='archive')return panel('SILMACOM   /   C--',[
      [T('Language','Язык'),()=>panel(T('ZWYKX is permitted. Migou means enemy, Goumi means friend, Gob means eat.','Разрешено ZWYKX. Migou означает врага, Goumi — друга, Gob — еду.'),[leave])],
      ['AROD-7',()=>panel(T('Isaak built the computer. Its seat is in the fifth pyramid. Kenrae leads the resistance on Kronox. The studio Silmarils is French.','Исаак построил компьютер. Он внутри пятой пирамиды. Сопротивление Кронокса возглавляет Кенрай. Студия Silmarils из Франции.'),[leave])],
      ['POL4',()=>panel(T('POL4 is two months old. Lure him into the stomach on floor 4. Keep Z6 on the scout, fire at the latch and cut the power. Rolo ranks 50.','ПОЛ4 два месяца. Замани его в желудок этажа 4. Защити разведчика через Z6 и разряди его на засове. Ранг Роло — 50.'),[leave])],leave]);
    if(d==='exam')return this.exam(0,0);
    if(d==='control'){
      if(!this.done('exam'))return this.tell(T('Pass the floor 3 assessment','Пройди экзамен на этаже 3'));
      if(!this.done('stomach'))return panel(T('Configure the arrest chamber. Radar locates the patrol.','Настрой ловушку. Радар покажет маршрут патруля.'),[
        [T('Teleporters • on','Телепорты • вкл'),()=>this.flag('teleport')],
        [T('Open stomach chamber','Открыть зал-желудок'),()=>this.flag('open')],
        ['Spot',()=>{
          s.spot=this.patrol();
          panel('POL4   /   '+T('Tracking from floor ','Слежение с этажа ')+s.spot+T('. One floor up each tempo. After 4 comes 0. Time the trap for floor 4.','. Каждый такт вверх на этаж. После 4 идёт 0. Настрой ловушку на прибытие на этаж 4.'),[[ok,null]])
        }],
        ['Temposo',()=>{
          if(!this.done('open')||s.spot==null||!this.has(21))return this.tell(T('Open the chamber, then scan with Spot and Z21.','Открой зал и отследи ПОЛ4 через Spot и Z21.'));
          panel('Spot   /   '+s.spot+' → 4   /   '+T('Delay in tempos','Задержка в тактах'),[1,2,3,4,5].map(n=>[String(n),()=>{
            if((s.spot+n)%5===4){
              this.flag('trap');this.tell(T('POL4 diverted. Floor 4 • left.','ПОЛ4 в ловушке. Этаж 4 • налево.'))
            }else{delete s.spot;this.tell(T('Missed. Scan again.','Мимо. Повтори сканирование.'))}
          }]))
        }],leave]);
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
      if(![7,8,99].every(z=>this.has(z)))return this.tell('KYO  Z7 • Z8 • Z99');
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
      if(score===6)this.flag('exam');
      return this.panel(score+' / 6',score===6?T('Access to floor 0 control granted.','Доступ к пульту этажа 0 открыт.'):T('Review the archive on floor 2.','Повтори материал в архиве этажа 2.'),[['OK',null]])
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
    const order=['axe','fork','jump','jupiter','bite','tail','flame','cannon','torpedo','shield'];
    for(let i=order.length-1;i>0;i--){let j=this.nextRandom(i+1);[order[i],order[j]]=[order[j],order[i]]}
    this.mode={type:'final',order,index:0,remain:6};this.until=0;this.p.recharge=0
  }
  orderText(){
    const m=this.mode,key=m.order[m.index],names={axe:T('Axe','Топор'),fork:T('Fork','Вилка'),jump:T('Jump','Прыжок'),jupiter:T('Jupiter Alpha','Юпитер Альфа'),bite:T('Bite','Укус'),tail:T('Tail','Хвост'),flame:T('Flame','Огонь'),cannon:T('Cannon','Пушка'),torpedo:'X44',shield:T('Shield','Щит')};
    return 'AROD-7   /   '+(m.index+1)+' · 10     '+names[key]+'    '+m.remain.toFixed(1)
  }
  answer(kind){
    const m=this.mode;
    if(kind===m.order[m.index]){
      m.index++;m.remain=5.5-this.run.level*.6;sound.play('get');
      if(m.index===m.order.length){
        this.mode=null;this.flag('arod');this.burst(770,230,'#fff2cd',85);sound.play('win');
        this.tell(T('Core offline. Enter the throne room.','Ядро отключено. Войди в тронный зал.'))
      }
    }else{m.remain-=1.3;sound.play('bad')}
  }
  scout(){
    const r=this.room,p=this.p;
    if(p.form!==2||!this.has(5))return this.tell(T('Dino requires Z5 from Kafka','Дино нужен Z5 из терминала Кафка'));
    if(r.id===71&&!this.has(6))return this.tell(T('Get Z6 at the skyport first','Сначала найди Z6 в порту'));
    if(r.id===115)return this.tell(T('Cyberstyx refuses to face the double.','Киберстикс боится двойника.'));
    if(p.lock>0||p.air)return;
    if(r.id===71&&!this.done('stomach')&&!p.guard)return this.tell(T('Dino • Raise the Globos shield with S before launching','Дино • Перед стартом включи щит «Глобос» клавишей S'));
    const task=r.droneId?!this.has(r.item):['stomach','pipe','blind'].includes(r.device)&&!this.done(r.device);
    const walls=r.id===74?[[416,145],[622,264]]:r.id===107?[[350,322],[538,198],[704,128]]:r.id===71?[[715,188],[534,325],[350,148]]:r.id===106?[[365,195],[501,325],[692,223]]:[[395,257],[550,152],[689,304]];
    if(task&&(r.id===71?p.x<774:p.x>335))return this.tell(T('Launch from the entry side','Запусти со стороны входа'));
    this.drone={x:p.x,y:p.y-94,blind:r.id===106,task,walls:task?walls:[],target:r.id===71?[183,209]:[884,202],life:this.has(6)?35:24,buzz:0};
    this.keys.clear();sound.play('switch')
  }
  droneStep(dt){
    const d=this.drone,[x,y]=this.vector();
    let nx=clamp(d.x+x*dt*228,25,975),ny=clamp(d.y+y*dt*228,92,360),blocked=null;
    for(const [wx,wy] of d.walls){
      if(Math.abs(nx-wx)<21&&Math.abs(ny-wy)>37){
        if(Math.abs(d.x-wx)>=21)nx=d.x;
        else ny=d.y;
        blocked=wy>d.y?'↓':'↑'
      }
    }
    d.x=nx;d.y=ny;d.life-=dt;d.buzz-=dt;
    if(blocked&&d.buzz<0){
      sound.tone(blocked==='↑'?6:0);d.buzz=.25;
      if(this.has(64))this.tell(blocked,.25)
    }
    if(d.life<=0){this.drone=null;this.damage(12)}
  }
  dronePulse(){
    const d=this.drone,r=this.room;
    if(d.task&&Math.hypot(d.x-d.target[0],d.y-d.target[1])<56){
      if(r.droneId)this.acquire(r.item);else this.flag(r.device);this.drone=null;sound.play('win');this.burst(...d.target,'#60ffdf',44);
      if(r.id===71){this.foes.length=0;this.run.score+=1000;this.run.cleared.push(71);this.tell(T('POL4 neutralized. Return to the control console.','ПОЛ4 обезврежен. Возвращайся к пульту.'))}
      return
    }
    for(let e of this.foes)if(Math.hypot(e.x-d.x,e.y-d.y)<64&&e.type!=='POL4')e.freeze=1.5;
    d.life-=1;this.burst(d.x,d.y,'#69ecff',9);sound.play('pulse')
  }
  move(dt){
    const p=this.p,r=this.room;
    if(p.charging){
      p.power=Math.min(1,p.power+dt/.75);
      if(!this.pressed(p.charging))delete p.charging;
      else return
    }
    if(p.swing){
      let a=p.swing;a.t+=dt;let q=Math.min(a.t/1.09,1);
      p.x=a.from+(a.to-a.from)*(.5-.5*Math.cos(Math.PI*q));p.y=KFLOOR-108*Math.sin(Math.PI*q);
      if(q===1){p.swing=null;p.y=KFLOOR}return
    }
    const [dx]=this.vector(),was=p.y;
    let dir=this.pressed('shift','attack')||p.stun>0||p.morph>0||p.attack>0||this.drone?0:dx;
    let v=[0,260,289,171][p.form]*(r.mud?(this.has(41)?.96:.66):1)*(this.has(99)?1.23:1);
    if(dir&&!p.air)p.dir=dir;
    const moving=this.ferry(),ride=r.platform&&Math.abs(p.x-this.platformX)<96&&Math.abs(was-(KFLOOR-22))<3;
    if(ride)p.x+=moving-this.platformX;this.platformX=moving;
    if(p.air){
      if(dir)p.vx=dir*Math.max(Math.abs(p.vx),v);
      p.x+=p.vx*dt;p.vy+=1450*dt;p.y+=dt*p.vy;
    }else{
      p.x+=dir*v*dt;
      if(dir)p.walk+=dt*v*.05;
    }
    p.move=dir;
    let surface=r.holes.some(([a,b])=>p.x>a&&p.x<b)?625:(r.steps?.find(([l,b])=>p.x>=l&&p.x<=b)?.[2]??KFLOOR);
    if(r.platform&&Math.abs(p.x-moving)<=96&&was<=KFLOOR+1)surface=KFLOOR-22;
    if(r.device==='coil'&&Math.abs(p.x-r.x)<48)surface=KFLOOR;
    if(p.y>=surface&&p.vy>=0){p.y=surface;p.vy=0;p.air=false}
    else if(p.y<surface&&!p.air){p.air=true;p.vx=v*dir;p.vy=0}
    if(p.y>508){this.lose();return}
    for(const hazard of r.risks){
      const [type,x]=hazard,z=this.hazard(hazard);
      if(Math.abs(p.x-x)<(type==='press'?52:29)&&z<.43&&(type!=='fire'||p.y>KFLOOR-70)){
        if(type==='beam'&&this.has(41)&&p.form===3)continue;
        if(type==='fire'&&this.has(35)&&p.form===3)continue;
        this.damage(type==='press'?41:20)
      }
    }
    if(r.item&&!r.droneId&&Math.abs(r.x-p.x)<55&&!this.has(r.item)&&(r.suspended?p.y<319:p.y>221))this.acquire(r.item);
    if(r.drop&&this.dropX&&!this.has(r.drop)&&Math.abs(p.x-this.dropX)<66)this.acquire(r.drop);
    if(r.ceiling&&p.form===1&&p.x>304&&p.x<695){
      p.x=p.x<500?304:695;this.tell(T('Lower profile required • Dino or Tank','Низкий проход • Дино или Танк'),.65)
    }
    if(r.id===25&&!this.done('seal'))p.x=Math.min(r.x-57,p.x);
    if((r.id===86||r.id===106)&&!this.done(r.device))p.x=Math.min(310,p.x);
    if(r.id===71&&!this.done('stomach'))p.x=Math.max(785,p.x);
    if(r.device==='pressure'&&(!this.done('pressure')||p.form!==3)){
      if(p.x>=683&&p.x<=769)p.x=p.x<726?682:770;
      if(p.x>=770&&p.form!==3&&this.done('pressure')&&dir>0)this.tell(T('Only the Tank fits','Здесь проедет только Танк'),.5)
    }
    if(p.x<=16||p.x>=984){
      const side=p.x<500?-1:1;p.x=clamp(p.x,16,984);
      if(!p.air&&dir===side)this.exit(side)
    }
  }
  enemy(e,dt){
    const p=this.p;
    e.flash=Math.max(0,e.flash-dt);e.freeze-=dt;if(e.freeze>0)return;
    e.clock+=dt;let k=e.clock,face=Math.sign(p.x-e.x)||1;e.dir=face;
    const ranged=e.staticGun||['AK48','Harp','Rolo','Blinzx','Sauron7','Skudar','Grouch','Robodroop','Gosby'].includes(e.type);
    let dist=Math.abs(p.x-e.x);
    const name=e.type;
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
      e.x=clamp(e.x+face*dt*(dist>144?171:dist<105?-91:0),42,958);
      if(this.room.id!==73&&k>1.34&&!e.released){
        e.released=true;this.shots.push({x:e.x,y:e.y-72,vx:face*328,vy:0,hit:14,life:4,owner:false})
      }
    }else if(name==='Cracouzak'){
      e.x=clamp(e.x+face*dt*(dist>108?145:dist<82?-41:0),45,955);
      e.y=(this.room.id===109?305:286)+10*Math.sin(k*5)
    }else if(e.type==='Double'){
      if(p.form!==e.form){e.delay+=dt;if(e.delay>1.25){e.form=p.form;e.delay=0}}else e.delay=0;
      e.x+=clamp(1000-p.x-e.x,-222*dt,222*dt);
      e.attack=Math.max(0,(e.attack||0)-dt);
      if(e.echo?.length&&e.echo[0].at<=k){
        const a=e.echo.shift();
        if(a.form===e.form){
          e.attack=.32;e.animLength=.32;e.action=a.kind;e.angle=a.angle;
          if(['torpedo','cannon','hypno'].includes(a.kind)){
            const vx=face*Math.cos(a.angle)*431,vy=Math.sin(a.angle)*431;
            this.shots.push({x:e.x,y:e.y,vx,vy,hit:a.kind==='torpedo'?19:10,life:3,owner:false})
          }else if(dist<(a.kind==='jupiter'?340:a.kind==='flame'?260:193))this.damage(13)
        }
      }
    }else if(e.type==='Gosby'){
      e.x=500+381*Math.sin(k*1.49);e.y=245+92*Math.cos(k*2.16);e.phased=Math.sin(k*2)<-.22
    }else if(e.type==='Termitator'){
      e.x=705+78*Math.cos(k*2.4);e.y=KFLOOR-66;
    }else if(e.aerial){
      if(!e.staticGun)e.x=clamp(e.x+face*dt*(dist<65?-61:116),50,950);
      e.y=253+Math.sin(k*2.9)*52
    }else if(!e.staticGun){
      let speed=101;
      if(e.type==='Khoelmos'){speed=k%3.8<.7?318:58;e.y=KFLOOR-57-59*Math.max(0,Math.sin(4*k))}
      e.x=clamp(e.x+face*dt*speed*(dist>(ranged?282:53)?1:0),42,958);
    }
    if(e.type==='POL4'){if(!this.drone&&e.clock>3&&e.fire<=0){e.fire=1.5;this.damage(9)}}
    else if(ranged&&!e.phased&&!(name==='AK48'&&k%3.9>=2.3)&&!(name==='Vopapiersvp'&&dist>220)&&(e.fire-=dt)<=0){
      const angle=name==='Blinzx'?Math.PI/2:Math.atan2(p.y-74-e.y,p.x-e.x),speed=(e.rank>=150?284:207)+this.run.level*16;
      const spread=e.type==='Termitator'?[-.28,0,.28]:e.type==='Grouch'||e.type==='Skudar'?[-.13,.13]:[0];
      for(const a of spread)this.shots.push({x:e.x,y:e.y,vx:speed*Math.cos(angle+a),vy:speed*Math.sin(angle+a),hit:e.rank>=160?13:7,life:5,owner:false});
      e.fire=(name==='Blinzx'?.47:name==='Blacky'?.63:name==='AK48'?.32:1.85)-.08*(this.run.level-1);sound.play('pulse')
    }
    if(e.type==='POL4')e.fire-=dt;
    if(!e.phased&&!e.buried&&Math.abs(e.x-p.x)<68&&Math.abs(e.y-(p.y-70))<107&&e.clock>.5)this.damage(e.rank>=150?15:7)
  }
  update(dt){
    if(this.menu||this.command)return;
    const p=this.p;
    this.age+=dt;this.time+=dt;this.run.playTime+=dt;this.edgeWait-=dt;
    for(let k of ['morph','lock','stun','attack','inv','guard','recharge','hook'])p[k]=Math.max(0,(p[k]||0)-dt);
    if(this.mode?.type==='final'&&(this.mode.remain-=dt)<=0){this.mode.index=0;this.mode.remain=6;this.damage(21)}
    if(this.room.sweep&&(this.sweepWait-=dt)<=0){
      const reverse=this.room.id===65;
      this.shots.push({x:reverse?10:990,y:reverse?286:308,vx:reverse?260:-232,vy:0,life:5,hit:30,owner:false});
      this.sweepWait=2.35
    }
    if(this.drone)this.droneStep(dt);
    else if(this.pressed('attack','shift')&&!p.air&&!p.morph&&!p.charging)this.directional();
    if(this.menu)return;
    this.move(dt);
    if(this.menu)return;
    for(const e of this.foes)this.enemy(e,dt);
    for(const b of this.shots){
      b.x+=dt*b.vx;b.y+=dt*b.vy;b.life-=dt;
      if(b.owner){
        if(this.room.id===25&&b.kind==='torpedo'&&b.vx>0&&b.x>=884&&!this.done('seal')){
          this.flag('seal');this.burst(881,321,'#ffaa66',44);sound.play('break');b.life=0
        }
        for(const e of this.foes){
          if(Math.abs(b.x-e.x)<48&&Math.abs(b.y-e.y)<(e.aerial?61:59)){
            this.strike(e,b.kind,b.hit);b.life=0;break
          }
        }
      }else if(Math.abs(p.x-b.x)<33&&b.y<=p.y&&b.y>=p.y-(p.form===3?112:150)){
        this.damage(b.hit);b.life=0
      }
    }
    this.shots=this.shots.filter(b=>b.life>0&&b.x>-5&&b.x<1005&&b.y>0&&b.y<500);
    for(const b of this.sparks){b.x+=b.dx*dt;b.y+=b.dy*dt;b.dy+=520*dt;b.life-=dt}
    this.sparks=this.sparks.filter(b=>b.life>0);
    const dead=this.foes.some(e=>e.hp<=0);this.foes=this.foes.filter(e=>e.hp>0);
    if(dead&&!this.foes.length){
      if(this.pack.length)this.spawnWait=.61;
      else{if(!this.run.cleared.includes(this.room.id))this.run.cleared.push(this.room.id);this.tell(T('Sector clear','Сектор чист'),1)}
    }
    if(!this.foes.length&&this.pack.length&&(this.spawnWait-=dt)<=0)this.spawn()
  }
}
