'use strict';
const paths={
  sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
  mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m-6 0 6-6',
  full:'M3 9V4h6m6 0h6v5m0 6v5h-6M3 15v5h6',
  gear:'M3 6h7m4 0h7M3 12h12m4 0h2M3 18h2m4 0h12 M10 4v4h4V4zM15 10v4h4v-4zM5 16v4h4v-4z',
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  monitor:'M3 4h18v13H3zM8 21h8m-4-4v4M7 8l3 2-3 3m6 0h4',
  next:'M3 12h17m-6-7 7 7-7 7',prev:'M21 12H4m6-7-7 7 7 7',
  close:'M5 5l14 14M5 19 19 5',pause:'M8 4v16M16 4v16',
  home:'M3 10l9-7 9 7v11h-6v-8H9v8H3z',
  again:'M4 5v6h6M4 11a8 8 0 1 1 2 7',
  keys:'M2 5h20v14H2zM5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M8 15h8'
};
const icon=n=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[n]}"/></svg>`;
const silhouettes=[
 'M9 22 18 7 40 2 57 11 52 15 32 15 20 24ZM26 23 36 18H55L50 31 39 40 31 39 27 30 47 25 30 26ZM9 26 19 25 24 31 20 36 11 33Z',
 'M3 28 12 22H46L58 28 50 38H10ZM13 30V34H47V30ZM16 19 22 10H35L39 13H60V18H37L35 20Z',
 'M1 12 18 20 33 14 40 4H54L62 11 60 16 47 14 43 17 59 20 57 24H46L37 21 34 27 28 30 30 39H24L19 30 13 38H7L14 25ZM44 8 47 11 50 8Z'
];
const formIcon=i=>`<svg viewBox="0 0 64 42" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${silhouettes[i]}"/></svg>`;
const brand=`<svg class="brand" role="img" aria-label="Vesper Relay" viewBox="0 0 536 155">
<g transform="translate(13 1) skewX(-9)" fill="#fff3db" fill-rule="evenodd">
<path d="M0 0H24L42 55 64 0H88L54 82H28Z"/>
<path id="vrE" d="M95 0H167V18H117V32H159V49H117V64H168V82H95Z"/>
<path d="M192 0H258L250 18H200L199 31H243L255 43V69L242 82H174L182 64H232V50H190L177 38V13Z"/>
<path d="M265 0H332L345 13V45L332 58H288V82H265ZM288 18V40H319L323 36V22L319 18Z"/>
<use href="#vrE" x="260"/>
<path d="M438 0H505L518 13V42L505 54H499L522 82H494L474 55H461V82H438ZM461 18V38H491L496 34V22L492 18Z"/>
</g><g transform="translate(5 102) skewX(-9)" fill="#ff7440" fill-rule="evenodd">
<path d="M3 0H45L53 8V25L45 32H40L55 51H37L25 34H17V51H3ZM17 11V23H37L40 20V14L37 11Z"/>
<path d="M71 0H117V11H85V20H112V31H85V40H118V51H71ZM138 0H152V39H183V51H138ZM219 0H237L257 51H241L238 42H216L212 51H197ZM220 31H234L227 11ZM263 0H280L293 20 307 0H323L300 33V51H286V33Z"/>
<path d="M349 20H519V24H349ZM349 29H495V32H349Z"/></g></svg>`;
const btn=(act,title,ico='',extra='',cls='')=>`<button type="button" data-go="${act}" class="${cls}">${ico?icon(ico):''}${title}${extra}</button>`;
const square=(act,title,ico)=>`<button type="button" class="sq" title="${title}" aria-label="${title}" data-go="${act}">${icon(ico)}</button>`;
const mainButton=(act,title)=>btn(act,title,'',icon('next'),'primary');
const keyNames=()=>T(['Left','Right','Jump / fly up','Attack','Dash','Cyberstyx 007','Cycle forms'],['Влево','Вправо','Прыжок / полёт вверх','Атака','Рывок','Киберстикс 007','Смена формы']);
const keyText=k=>k.replace(/^Key|^Digit/,'').replace('ShiftLeft','Shift').replace('Space',T('Space','Пробел')).replace('Arrow','');
const key=k=>`<kbd>${keyText(pref.keys[k]||k)}</kbd>`;
const langs=()=>`<div class="langs">${['en','ru'].map(s=>btn(s,s.toUpperCase(),'','',s===pref.lang?'on':'')).join('')}</div>`;
const labels=()=>({knew:T('Kronox','Кронокс'),arcade:T('Arcade campaign','Аркада'),guide:T('Field manual','Руководство'),prefs:T('Settings','Настройки'),keys:T('Key bindings','Клавиши'),restart:T('New game','Новая игра'),home:T('Main menu','Главное меню'),back:T('Back','Назад'),pause:T('Pause','Пауза'),resume:T('Resume','Продолжить'),again:T('Restart checkpoint','С контрольной точки'),close:T('Close','Закрыть')});
let tab=0,bind='',previousModal='';
let lastCharge=-1,lastHud='',lastHint='',lastToast='',lastRoute='',lastForm=-1;
// Observe UI transitions without touching either simulation or the saved game.
// Arcade checkpoints replace world, while a fresh expedition replaces expedition.
let observedGame=null;
function reportGameEvent(name,...args){
  try{globalThis.VesperStats?.[name]?.(...args)}catch{/* Analytics never interrupts play. */}
}
function syncGameStats(){
  if(!globalThis.VesperStats){observedGame=null;return}
  const arcade=state==='play'||(state==='intro'||state==='end')&&observedGame?.run==='arcade';
  const run=arcade?'arcade':state==='kronox'&&!expedition.run.training?expedition:null;
  if(observedGame&&observedGame.run!==run){
    reportGameEvent('end');observedGame=null;
  }
  if(!run)return;
  // A chapter briefing is not a visit until the player deploys.
  const room=arcade?(state==='intro'?observedGame.room:world.run.level+1):expedition.room.id;
  if(!observedGame){
    observedGame={run,room,dead:false,won:false,active:true};
    reportGameEvent('play',arcade?'arcade':'kronox',room);
  }
  const prev=observedGame;
  const dead=arcade?!!world.dead:!expedition.p.hp;
  const won=arcade?!!world.won||state==='end':expedition.menu?.kind==='end'&&expedition.done('arod');
  const active=!modal&&!dead&&!won&&state!=='intro';
  if(prev.room!==room)reportGameEvent('room',room);
  if(dead&&!prev.dead)reportGameEvent('death');
  if(won&&!prev.won)reportGameEvent('win');
  if(active!==prev.active)reportGameEvent('active',active);
  prev.room=room;prev.dead=dead;prev.won=won;prev.active=active;
}
function put(id,html){$(id).innerHTML=html}
function story(){
  state='intro';clearKeys();redrawUI();
}
function chapter(){
  let i=world.run.level;
  const report=T([
    'Isaak built AROD-7 to keep the colonies safe. Now it dictates our every move. I’m Kenrae, leader of the revolt. My mind is linked to your three forms. Together we’ll cross Kronox and cut the machine’s control.',
    'I can hear the colonists through the city walls. Their voices power the Vesper Relay. POL4, the Stalker, has sealed every exit. Defeat him to take his place and gain access to the pyramids.',
    'Kheops 15000. Five pyramids guard AROD-7. Listen to Isaak’s melody, face your double, find the swarm’s weak point and outwit the spirit. In the last pyramid, cut AROD-7 out of the relay. Keep life support running.'
  ],[
    'Исаак создал АРОД-7 для защиты колоний. Теперь машина диктует нам каждый шаг. Я Кенрай, глава восстания. Моё сознание связано с тремя твоими формами. Вместе мы пересечём Кронокс и освободим колонии.',
    'Сквозь стены я слышу голоса колонистов. Они питают ретранслятор «Веспер». Странник ПОЛ4 перекрыл все выходы. Победи его, чтобы занять его место и получить доступ к пирамидам.',
    'Хеопс 15000. Пять пирамид охраняют АРОД-7. Запомни мелодию Исаака, одолей двойника, найди слабое место роя и перехитри призрака. В пятой пирамиде отключи АРОД-7 от сети. Сохрани жизнеобеспечение колоний.'
  ]);
  return `<section class="intro"><div class="eyebrow">${T('Kronox','Кронокс')} &nbsp;/&nbsp; 0${i+1} &nbsp; • &nbsp; ${T('Kenrae','Кенрай')}</div><h1>${sectors()[i]}</h1><p>${report[i]}</p>${mainButton('deploy',T('Deploy','Вперёд'))}</section>`;
}
function finish(){
  const g=world.run,full=g.cores.length===6;
  return `<section class="intro"><div class="eyebrow">KYO &nbsp; ${g.cores.length} / 6 &nbsp; • &nbsp; ${Math.floor(g.time/60)}:${String(Math.floor(g.time%60)).padStart(2,'0')}</div><h1>${T('Kronox is free','Кронокс свободен')}</h1><p>${T('AROD-7 falls silent. For the first time in a generation, each colony answers in its own voice. Kenrae breaks the mind link.','АРОД-7 замолкает. Впервые за целое поколение каждая колония отвечает своим голосом. Кенрай разрывает связь.')} ${full?T('The six cartridges spark. A new voice speaks from the empty armor. “I’m still here.”','Шесть картриджей вспыхивают. Из пустой брони доносится новый голос. «Я всё ещё здесь».'):T('The Mutant waits on the shore, listening to the tide.','Мутант остаётся на берегу, слушая прибой.')}</p>${mainButton('home',labels().home)}</section>`;
}
function analyticsChoice(){
  return `<div class="stats-actions">${btn('stats-yes',T('Allow','Разрешить'))}${btn('stats-no',T('Decline','Отказаться'))}</div>`;
}
function analyticsCard(){
  if(globalThis.VesperPrivacy?.value!==null)return '';
  return `<aside class="stats-notice">
    <strong>${T('Share gameplay stats?','Делиться статистикой?')}</strong>
    <small>${T('Help us tune the game. Optional, with a random browser ID.','Помогите улучшить игру. По желанию, со случайным ID браузера.')}</small>
    ${analyticsChoice()}${btn('stats-info',T('What is shared?','Какие данные?'))}</aside>`;
}
function redrawUI(){
  syncGameStats();
  const l=labels(),play=state==='play',home=state==='home';
  document.documentElement.lang=pref.lang;
  document.body.classList.toggle('calm',pref.calm);
  document.body.classList.toggle('titleScreen',home||state==='intro'||state==='end');
  const active=state==='kronox';
  $('art').hidden=play||active;$('k-stage').hidden=!active;$('tools').hidden=active;$('scene').hidden=active;
  if(typeof resize==='function')resize();
  if(!active)KPaint.release?.();
  if(active){kSignature='';kHUD()}
  $('hud').hidden=!play;
  put('tools',(play?square('guide',l.guide,'book'):langs())+
    square('mute',pref.mute?T('Unmute','Включить звук'):T('Mute','Выключить звук'),pref.mute?'mute':'sound')+
    (document.fullscreenEnabled||window.webkit?.messageHandlers?.fullscreen?square('full',T('Full screen','Во весь экран'),'full'):'')+
    (play?square('pause',l.pause,'pause'):''));
  const cont=save&&!save.clear;
  put('ui',home?`<section class="home"><div class="strap">${T('Kronox   /   Expedition','Кронокс   /   Экспедиция')}</div>${brand}<nav class="menu">
    ${mainButton('knew',T('Play Kronox','Играть на Кроноксе'))}
    ${btn('arcade',l.arcade,'monitor','<span class="tag">'+(cont?T('SAVED','СОХР.'):'02')+'</span>')}
    ${btn('guide',l.guide,'book') }
    ${btn('prefs',l.prefs,'gear')}</nav></section>
    <div class="foot"><i></i>${T('KRONOX   /   130 SCREENS','КРОНОКС   /   130 ЭКРАНОВ')} &nbsp; · &nbsp; V3.10</div>${analyticsCard()}`:
    state==='intro'?chapter():state==='end'?finish():'');
  if(play){
    lastHud=lastHint=lastToast=lastRoute=null;lastForm=-1;
    put('touch',`<div>${touchBtn('left','←')+touchBtn('right','→')+touchBtn('down','↓')}</div><div>${touchBtn('bug','007')+touchBtn('dash','»')+touchBtn('jump','↑')+touchBtn('attack','✧')}</div>`);
    hud();drawWorld();
  }
  if(modal)drawPanel();
}
function touchBtn(id,text){return `<button data-touch="${id}" aria-label="${id}">${text}</button>`}
function how(){
  const coarse=matchMedia('(pointer:coarse)').matches;
  const k=id=>coarse?({jump:'↑',attack:'✧',bug:'007',dash:'»',left:'←',right:'→'})[id]||id:key(id);
  const g=world,p=g.p,gate=closestGate(),d=gate?gate.x-p.x:Infinity;
  if(g.sentinel){
    const s=g.sentinel;
    if(s.kind==='echo')return T('The double mirrors your form. Turn and fire.','Двойник копирует твою форму. Развернись и стреляй.');
    if(s.kind==='swarm')return T('Strike the core between bursts','Бей по ядру между залпами');
    if(s.kind==='ghost')return T('Track the spirit as it teleports','Следи за перемещениями призрака');
    if(s.fire<.63&&s.cycle%2===0)return k('dash')+' '+T('Dodge the charge','Уклонись от броска');
    return (s.x>p.x?'→ ':'← ')+T('Face the guardian · Attack when the shield drops','Лицом к стражу · Атакуй, когда щит исчезнет');
  }
  if(g.boss?.beam>0)return k('jump')+'  '+T('Jump over the sweep!','Перепрыгни луч!');
  if(g.drone)return T('Fly through the lit rings in order','Пролети по порядку через светящиеся кольца')+'  ·  '+k('jump')+' '+k('right')+'  ·  '+k('bug')+' '+T('recall','возврат');
  if(d<(gate?.type==='bug'?278:315)){
    if(gate.music&&d<155)return gate.playback===-1?T('Repeat · Form + ','Повтори · Форма + ')+k('attack')+' &nbsp; '+k('bug')+' '+T('Replay','Ещё раз'):T('Memorize the tones and numbers','Запомни звуки и цифры');
    if(gate.type==='code')return d>=155?T('Approach Isaak’s lock','Подойди к замку Исаака'):T('Match each number with a form, then tap ','Выбирай форму по номеру и каждый раз жми ')+k('attack');
    let f=gate.type==='metal'?1:2;
    return (coarse?'':key(String(f+1))+' ')+forms()[f]+'  ·  '+(gate.type==='bug'?k('bug')+' '+T('Launch Cyberstyx','Выпустить Киберстикса'):k('attack')+' '+(f===1?T('Blast the seal','Разбей заслон'):T('Melt the ice','Растопи лёд')));
  }
  if(!pref.help||g.won)return '';
  if(g.units.some(u=>guarding(u)&&abs(u.x-p.x)<287&&u.dir*(p.x-u.x)>0))return T('Blue shield • breathe fire or dash through','Синий щит • бей огнём или рывком');
  if(g.boss)return T('Tank · Aim toward the core and hold ','Танк · Повернись к ядру и удерживай ')+k('attack');
  if(g.map.gaps.some(([x,z])=>p.x>x-180&&p.x<z&&z-x>220))return k('jump')+' '+T('Jump, then ','Прыжок, затем ')+k('dash')+' '+T('dash in midair','рывок в воздухе');
  if(!g.run.level){
    if(p.x<420)return k('left')+' '+k('right')+' '+T('Move','Идти')+' &nbsp; '+k('jump')+' '+T('Jump','Прыжок')+' &nbsp; '+k('attack')+' '+T('Attack','Атака');
    if(p.x<910)return k('attack')+' '+T('Hold to strike or deflect shots','Удерживай для атаки и отражения выстрелов');
    if(p.x<1110)return k('jump')+' '+T('Jump across the gap','Перепрыгни пропасть');
    if(p.x<1560)return (coarse?'':key('2')+' ')+forms()[1]+'  ·  '+k('attack')+' '+T('Fire at the drone','Стреляй по дрону');
    if(p.x<1830)return T('Collect KYO above for extra armor','Картриджи KYO наверху усиливают броню');
  }
  return '';
}
function hud(){
  const p=world.p,g=world,r=g.run;
  const sig=[p.hp,p.form,maxHP(),pref.lang].join('/');
  if(sig!==lastHud){
    lastHud=sig;lastCharge=-1;
    put('status',formIcon(p.form)+`<div><small><span>${forms()[p.form].toUpperCase()}</span> ${p.hp}/${maxHP()}</small><div class="life">${Array.from({length:maxHP()},(_,i)=>'<i class="'+(i<p.hp?(p.hp<=2?'low':'live'):'')+'"></i>').join('')}</div><div class="charge"><i id="arcade-charge"></i></div></div>`);
  }
  const charge=Math.round(100*clamp(1-p.cool/(r.cores.length?.62:.84),0,1));
  if(charge!==lastCharge){
    lastCharge=charge;$('arcade-charge').style.width=charge+'%';
  }
  if(lastForm!==p.form){
    lastForm=p.form;put('actions',forms().map((f,i)=>`<button class="${p.form===i?'on':''}" data-go="f${i}" title="${f}" aria-label="${f}">${i+1} ${formIcon(i)}</button>`).join(''));
  }
  const enemyBoss=g.boss||g.sentinel;
  const progress=Math.floor(100*(p.x/g.map.end)),route=progress+'-'+r.cores.length+'-'+r.secrets.length+'-'+enemyBoss?.hp;
  if(lastRoute!==route){
    lastRoute=route;put('route',`<small><span>0${r.level+1} / ${sectors()[r.level]}</span><span>KYO ${r.cores.length}/6 &nbsp; ✚ ${r.secrets.length}/6</span></small><div class="charge"><i style="width:${progress}%"></i></div>`);
    $('boss').hidden=!enemyBoss||!!g.won;
    if(enemyBoss)put('boss',`${T({crab:'CRACOUZAK',moth:'POL4',echo:'II  /  DOUBLE',swarm:'III  /  TERMITATOR',ghost:'IV  /  GOSBY',boss:'V  /  AROD-7'},{crab:'КРАКУЗАК',moth:'ПОЛ4',echo:'II  /  ДВОЙНИК',swarm:'III  /  ТЕРМИТАТОР',ghost:'IV  /  ГОСБИ',boss:'V  /  АРОД-7'})[enemyBoss.kind]}<span>${Math.max(0,Math.ceil(enemyBoss.hp))} / ${enemyBoss.max} HP</span><div class="charge"><i style="width:${Math.max(0,100*enemyBoss.hp/enemyBoss.max)}%"></i></div>`);
  }
  let hint=how();if(lastHint!==hint){lastHint=hint;put('tip',hint);$('tip').hidden=!hint}
  const s=noticeTime>0?notice:'';if(s!==lastToast){lastToast=s;$('toast').textContent=s;$('toast').hidden=!s}
}
function guide(){
  if(state!=='play'&&previousModal!=='arcade')return kHandbook(tab);
  const all=T(['Controls','Forms','Mission'],['Управление','Формы','Задание']);
  const nav=all.map((v,i)=>btn('tab'+i,v,'','',tab===i?'on':'')).join('');
  let html='';
  if(tab===0)html=Object.keys(defaults).map((v,i)=>`<div class="row"><span>${keyNames()[i]}</span><span>${key(v)}</span></div>`).join('')+
    `<div class="row"><span>${T('Choose a form','Выбрать форму')}</span><span>${key('1')+key('2')+key('3')}</span></div>
    <p>${T('Arrow keys also move and jump. Hold the left mouse button to attack. Combine a jump with a dash for long gaps. The orange bar shows dash readiness. Esc pauses the game.','Стрелки тоже управляют движением и прыжком. Удерживай левую кнопку мыши для атаки. Для длинного прыжка сделай рывок в воздухе. Оранжевая полоска показывает его готовность. Esc ставит игру на паузу.')}</p>${btn('keys',labels().keys,'keys','','subtle')}`;
  if(tab===1){
    const texts=T([
      'Close combat. The energy axe reflects shots back at enemies. Dash straight through a machine to damage it without taking a hit.',
      'Long-range plasma cannon. Face the target and hold attack to track aerial threats. Blast the striped steel doors. Shoot guards when their blue shield drops.',
      'Fastest form. Fire breath melts glacial ice. At a green hive gate, launch Cyberstyx and fly through each lit ring in order. Climb over the gate to the last ring. Press the same key to recall it.'
    ],[
      'Ближний бой. Взмах энергетического топора отражает снаряды. Рывок сквозь противника наносит ему урон, а тебя защищает.',
      'Дальнобойная плазменная пушка. Повернись к цели и удерживай атаку, чтобы навестись на воздушного врага. Разбивает полосатые стальные двери. Стреляй, когда у стража гаснет синий щит.',
      'Самая быстрая форма. Огненное дыхание плавит лёд. У зелёной стены с сотами выпусти Киберстикса и пролети через светящиеся кольца по порядку. Последнее кольцо за стеной. Повторное нажатие вернёт дрона.'
    ]);
    html=forms().map((s,i)=>`<div class="formrow">${formIcon(i)}<div><b>${i+1} &nbsp; ${s}</b>${texts[i]}</div></div>`).join('')+
    `<p>${T('At Isaak’s numbered locks, get close. Select each form in order and tap attack once per number.','У замка Исаака подойди вплотную. Выбирай формы по цифрам слева направо. После каждой цифры один раз нажми атаку.')}</p>`;
  }
  if(tab===2)html=`<h2>${T('A signal from Kronox','Сигнал с Кронокса')}</h2><p>${T('Grand Master Isaak built a governing computer to protect the colonies. In pursuit of peace, AROD-7 turned them into prisons. Kenrae, leader of the resistance, links his mind to a shapeshifting combat machine. Their mission begins on the coast of Kronox. Find the relay, pass Isaak’s tests and silence the computer.','Великий мастер Исаак создал управляющий компьютер для защиты колоний. Во имя мира АРОД-7 превратил их в тюрьмы. Вождь сопротивления Кенрай соединил разум с боевой машиной, способной менять форму. На берегу Кронокса начинается их путь к ретранслятору. Пройди испытания Исаака и останови компьютер.')}</p><h2>ALOG &nbsp; / &nbsp; KYO</h2><p>${T('Move right. ALOG stations automatically save a checkpoint and repair all armor. Every two KYO cartridges add an armor segment. Cartridges 1, 3 and 5 speed up dash recovery, improve dash damage and add a second cannon shot. Collect all six for the final message. A small repair kit restores one segment. Look for supply chests on high ledges. Each fully repairs you and grants three seconds of protection. Every pair adds another armor segment. Watch for warning lights at vents and laser traps.','Двигайся вправо. Станции ALOG автоматически сохраняют прогресс и восстанавливают броню. Каждые два картриджа KYO добавляют сегмент брони. Первый ускоряет перезарядку рывка, третий усиливает удар при рывке, пятый даёт двойной выстрел. Собери все шесть для последнего сообщения. Аптечки чинят один сегмент. Ищи на верхних уступах большие контейнеры. Каждый полностью чинит броню и даёт три секунды защиты. Каждая пара добавляет сегмент брони. Следи за сигнальными огнями у ловушек.')}</p>`;
  return `<div class="tabs">${nav}</div><div class="manual">${html}</div>`;
}
function options(){
  const row=(label,val)=>`<div class="opt row"><span>${label}</span>${val}</div>`;
  const vol=(label,id)=>row(label,`<input type="range" aria-label="${label}" data-pref="${id}" value="${pref[id]}" min="0" max="100">`);
  const flip=k=>btn(k,pref[k]?T('On','Вкл.'):T('Off','Выкл.'));
  let s=row(T('Language','Язык'),langs())+row(T('Arcade difficulty','Сложность аркады'),`<select aria-label="${T('Difficulty','Сложность')}" data-pref="diff">${T(['Story','Standard','Veteran'],['Сюжет','Обычная','Ветеран']).map((n,i)=>'<option value="'+i+'" '+(i===pref.diff?'selected':'')+'>'+n+'</option>').join('')}</select>`);
  if(globalThis.VesperPrivacy)s+=row(T('Gameplay statistics','Статистика игры'),
    btn('stats-info',VesperPrivacy.value?T('On','Вкл.'):T('Off','Выкл.')));
  return '<p></p>'+s+vol(T('Kronox music','Музыка Кронокса'),'kMusic')+vol(T('Arcade music','Музыка аркады'),'music')+vol(T('Effects','Эффекты'),'effects')+
  row(T('Mute all','Выключить звук'),flip('mute'))+row(T('Reduce motion','Меньше движения'),flip('calm'))+
  row(T('Arcade hints','Подсказки аркады'),flip('help'))+row(T('Arcade controls','Управление аркадой'),btn('keys',T('Customize','Изменить'),'keys'));
}
function showModal(name,from='',page=0){
  if(!modal){clearKeys();for(let id of ['tools','ui','hud','k-stage'])$(id).inert=true;if(state==='kronox')expedition.keys.clear();if(state==='play'||state==='kronox')sound.pause()}
  if(name==='guide')tab=page;
  modal=name;previousModal=from;bind='';syncGameStats();drawPanel();
}
function closeModal(){
  if(modal==='loading'){
    GameArt.listen(null);waiting=null;
  }
  if(bind){bind='';drawPanel();return}
  if(previousModal){
    const back=previousModal;showModal(back,back==='prefs'||back==='guide'?((state==='play'||state==='kronox')?'pause':''):'');return;
  }
  for(let id of ['tools','ui','hud','k-stage'])$(id).inert=false;
  modal='';previousModal='';$('veil').hidden=$('dialog').hidden=true;
  put('dialog','');clearKeys();
  if(state==='play'||state==='kronox')sound.start();
}
// Only a user-initiated launch waits for art. Until it is ready, simulation,
// save writes and play statistics have not begun. Escape cancels that launch.
let waiting=null;
function waitForArt(mode,command){
  if(GameArt.count(mode)===GameArt.total)return false;
  const request=waiting={mode,command};
  showModal('loading',modal);
  const progress=()=>{
    const meter=$('load-meter');
    if(!meter)return;
    meter.value=GameArt.count(mode);
    $('load-n').textContent=meter.value+' / '+GameArt.total;
  };
  GameArt.listen(progress);progress();
  GameArt.warm(mode).then(ok=>{
    if(request!==waiting||modal!=='loading')return;
    GameArt.listen(null);
    if(!ok){request.failed=true;drawPanel();return}
    previousModal='';closeModal();
    action(command,true);
  });
  return true;
}
function drawPanel(){
  let l=labels(),body='',big=false,title=l[modal]||'';
  if(modal==='pause')body=`<nav class="menu">${mainButton('resume',l.resume)}${btn('guide',l.guide,'book')}${btn('prefs',l.prefs,'gear')}${state==='kronox'?(KSave()?btn('restoreK',T('Return to ALOG','Вернуться к ALOG'),'again'):''):btn('again',l.again,'again')}${btn('home',l.home,'home')}</nav>`;
  if(modal==='loading'){
    title=waiting.mode==='kronox'?l.knew:l.arcade;
    body=waiting.failed?
      '<p>'+T('Some artwork did not load. Check your connection and try again.','Не удалось загрузить графику. Проверь соединение и повтори попытку.')+'</p>'+mainButton('retry-art',T('Retry','Повторить')):
      '<p class="row">'+T('Loading art','Загрузка графики')+'<span id="load-n"></span></p><progress id="load-meter" max="'+GameArt.total+'" value="0"></progress>';
  }
  if(modal==='prefs')body=options();
  if(modal==='stats-info'){
    title=T('Gameplay statistics','Статистика игры');
    body='<p>'+T('With your permission we count visits, referral category, sessions, active time, modes, screens reached, defeats, wins and next-day returns.',
      'С вашего разрешения мы учитываем посещения, источник перехода, запуски, активное время, режимы, посещённые экраны, поражения, победы и возвраты на следующий день.')+
      '</p><p>'+T('A random browser ID links visits for up to 60 days. Game reports are stored on Cloudflare for up to 60 days. They contain no names, IP addresses, links or save files.',
      'Случайный ID браузера связывает визиты до 60 дней. Сводки хранятся в Cloudflare до 60 дней. В них нет имён, IP-адресов, ссылок и сохранений.')+
      '</p><p>'+T('Both choices let you play. You can change your decision in Settings. Declining stops future reports and removes the ID.',
      'Можно играть при любом выборе. Изменить его можно в настройках. При отказе отправка прекратится, а ID удалится.')+'</p>'+analyticsChoice();
  }
  if(modal==='knew')body=kBriefing();
  if(modal==='arcade')body=arcadePanel();
  if(modal==='guide'){big=true;body=guide()}
  if(modal==='keys')body='<p></p>'+Object.keys(defaults).map((v,i)=>`<div class="opt row">${keyNames()[i]}${btn('key-'+v,bind===v?T('Press a key','Нажми клавишу'):keyText(pref.keys[v]),'','',bind===v?'record':'')}</div>`).join('')+btn('reset',T('Restore defaults','Сбросить'),'again','','subtle');
  if(modal==='restart')body=`<p>${T('Replace your campaign checkpoint and start on the coast?','Заменить сохранение кампании и начать с берега?')}</p>${mainButton('confirm',l.restart)}`;
  $('veil').hidden=$('dialog').hidden=false;
  put('dialog',`<section role="dialog" aria-modal="true" aria-label="${title}" class="panel ${big?'big':''}"><div class="row"><div><div class="eyebrow">Vesper Relay</div><h1>${title}</h1></div>${square('back',previousModal?l.back:l.close,previousModal?'prev':'close')}</div>${body}</section>`);
  const models=document.querySelectorAll('canvas[data-machine]');
  if(models.length)Armor.models.then(()=>models.forEach(el=>{
    if(el.isConnected)Armor.exhibit(el,Number(el.dataset.machine));
  }));
  if(modal==='guide'&&tab===2)Instruments.showcase();
}
function exitToMenu(){
  sound.leave();state='home';previousModal='';bind='';closeModal();redrawUI();
}
function action(a,loaded=false){
  if(a==='retry-art'){
    const {command}=waiting;
    closeModal();return action(command);
  }
  if(a==='stats-info')return showModal(a,modal);
  if(a==='stats-yes'||a==='stats-no'){
    globalThis.VesperPrivacy?.set(a==='stats-yes');
    if(modal==='stats-info')closeModal();
    redrawUI();return;
  }
  if(!loaded&&(!modal||state!=='kronox'&&state!=='play')){sound.start();sound.play('tap')}
  if(typeof GameArt!=='undefined'&&!loaded){
    if(a==='knew'||a==='arcade')GameArt.warm(a==='knew'?'kronox':'arcade');
    if((/^level[123]$/.test(a)||a==='training'||a==='restoreK')&&waitForArt('kronox',a))return;
    if((a==='deploy'||a==='continue')&&waitForArt('arcade',a))return;
  }
  if(a==='en'||a==='ru'||['mute','help','calm','reset'].includes(a)){
    if(a==='reset')pref.keys={...defaults};
    else if(a.length===2)pref.lang=a;
    else pref[a]=!pref[a];
    storeLocal('options',pref);sound.levels();redrawUI();return;
  }
  if(a==='full'){
    if(window.webkit?.messageHandlers?.fullscreen)window.webkit.messageHandlers.fullscreen.postMessage(true);
    else if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});
  }
  if(a==='kit'&&state==='kronox'&&!modal)return showModal('guide','',2);
  if(a==='pause')showModal('pause');
  if(a==='knew'||a==='arcade')showModal(a);
  if(a==='restoreK')return kStart(1,KSave());
  if(a==='training')return kStart(1,null,true);
  if(/^level[123]$/.test(a))return kStart(+a.slice(-1));
  if(state==='kronox'&&!modal){
    if(/^km[123]$/.test(a))expedition.change(+a.slice(-1));
    if(a==='k-use')expedition.interact();
    if(a.startsWith('option'))expedition.select(+a.slice(6))
  }
  if(a==='resume'||a==='back')closeModal();
  if(['guide','prefs','keys'].includes(a))showModal(a,modal);
  if(a==='new'&&save&&!save.clear){showModal('restart','arcade');return}
  if(a==='new'||a==='confirm'){previousModal='';closeModal();spawn(newState());story()}
  if(a==='deploy')playFrom(world.run);
  if(a==='continue'&&save){closeModal();playFrom(save)}
  if(a==='again'){closeModal();playFrom(save)}
  if(a==='home')exitToMenu();
  if(a.startsWith('tab')){tab=+a.slice(3);drawPanel()}
  if(a.startsWith('key-')){bind=a.slice(4);drawPanel()}
  if(/^f[012]$/.test(a)&&state==='play'&&!modal)changeForm(+a[1]);
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-go]');
  if(el)action(el.dataset.go);
  else if(e.target===$('dialog'))closeModal();
});
document.addEventListener('input',e=>{
  let k=e.target.dataset.pref;if(!k)return;
  pref[k]=Number(e.target.value);storeLocal('options',pref);sound.levels();
});
function keyboard(e,down){
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const code=e.code;
  if(bind&&down){
    e.preventDefault();
    if(code==='Escape'){bind='';drawPanel();return}
    if(!/^(Key[A-Z]|Space|Shift(Left|Right)|Enter|Backspace|Digit[4-9])$/.test(code)||code==='KeyS'){document.querySelector('.record').textContent=T('Reserved · try another','Занята · выбери другую');return}
    const clash=Object.keys(pref.keys).find(k=>pref.keys[k]===code);
    if(clash)pref.keys[clash]=pref.keys[bind];pref.keys[bind]=code;bind='';storeLocal('options',pref);drawPanel();return;
  }
  if(down&&!e.repeat&&code==='Escape'){
    e.preventDefault();
    if(modal)closeModal();else if(state==='kronox'){if(!expedition.cancel())showModal('pause')}else if(state==='play')showModal('pause');else if(state!=='home')exitToMenu();
    return;
  }
  if(state==='kronox'&&down&&!e.repeat&&code==='KeyI'&&(!modal||modal==='guide'&&tab===2)){
    e.preventDefault();return modal?closeModal():action('kit')
  }
  if(!modal&&state==='kronox'){kKey(e,down);return}
  if(modal||state!=='play'){
    if(!down||e.repeat||['SELECT','INPUT'].includes(e.target.tagName))return;
    const buttons=[...document.querySelectorAll(modal?'#dialog button':'#ui button')];
    if(['ArrowDown','ArrowUp'].includes(code)){
      e.preventDefault();let i=buttons.indexOf(document.activeElement);
      buttons[(i+(code==='ArrowUp'?-1:1)+buttons.length)%buttons.length]?.focus();return;
    }
    if((code==='Enter'||code==='Space')&&e.target.tagName!=='BUTTON'){
      e.preventDefault();const button=buttons.find(b=>b.classList.contains('primary'));if(button)button.click();
    }
    return;
  }
  const fixed={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyS:'down',F1:'f0',F2:'f1',F3:'f2',Digit1:'f0',Digit2:'f1',Digit3:'f2'};
  const k=fixed[code]||Object.keys(pref.keys).find(n=>pref.keys[n]===code);
  if(k){e.preventDefault();if(!e.repeat)trigger(k,down)}
}
window.addEventListener('keydown',e=>keyboard(e,true));window.addEventListener('keyup',e=>keyboard(e,false));
const pointers=new Map();
window.addEventListener('pointerdown',e=>{
  if(state!=='play'||modal||e.button!==0)return;
  const touch=e.target.closest('[data-touch]')?.dataset.touch;
  if(!touch&&(e.target.closest('button')||e.pointerType==='touch'))return;
  const k=touch||'attack';trigger(k,true);pointers.set(e.pointerId,k);
  e.target.setPointerCapture?.(e.pointerId);
});
function releasePointer(e){const k=pointers.get(e.pointerId);if(k)trigger(k,false);pointers.delete(e.pointerId)}
window.addEventListener('pointerup',releasePointer);window.addEventListener('pointercancel',releasePointer);
function pauseIfNeeded(){
  if(modal==='loading')closeModal();
  if(!modal&&(state==='play'||state==='kronox'))showModal('pause');
  clearKeys();
}
window.addEventListener('blur',pauseIfNeeded);document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseIfNeeded()});
let last=performance.now(),bank=0;
function frame(now){
  const delta=clamp((now-last)/1000,0,.09);last=now;
  if(!modal){
    t+=delta;
    if(state==='play'){
      bank+=delta;
      while(bank>=1/120&&state==='play'){step(1/120);bank-=1/120}
      if(state==='play'){drawWorld();hud()}
    }else if(state==='kronox'){kCycle(delta)}else if(!pref.calm){dust(now)}
    syncGameStats();
  }
  if(modal==='guide'&&tab===1&&!pref.calm)document.querySelectorAll('canvas[data-machine]').forEach(el=>Armor.exhibit(el,Number(el.dataset.machine),now/1000));
  requestAnimationFrame(frame);
}
redrawUI();requestAnimationFrame(frame);
