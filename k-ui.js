'use strict';
let expedition=null,kSignature='',kPanel=null;
function kStart(level,save,training=false){
  previousModal='';closeModal();clearKeys();
  expedition=new Kronox(level,save);kSignature='';kPanel=null;
  if(training)expedition.run.training=true;
  state='kronox';redrawUI();KPaint.draw(expedition)
}
function kBriefing(){
  const s=KSave(),label=T('Level','Уровень');
  return (s?mainButton('restoreK',T('Resume at ALOG','Продолжить с ALOG')+'   /   '+T(...Atlas[s.at].name)):'')+
    '<p>'+T('Kenrae, your mind is linked to the Mutant. Cross the marshes, find POL4 in the city and reach the five pyramids. The colonies depend on you.','Кенрай, твоё сознание связано с Мутантом. Преодолей болота, найди ПОЛ4 в городе и доберись до пяти пирамид. От тебя зависит судьба колоний.')+'</p>'+
    '<div class="eyebrow">'+T('New expedition  /  difficulty','Новая экспедиция  /  сложность')+'</div><nav class="k-select">'+[1,2,3].map(i=>btn('level'+i,label+' '+i,'','',i===1&&!s?'primary':'subtle')).join('')+'</nav>'+
    '<div class="row">'+btn('guide',labels().guide,'book')+btn('training',T('Training','Тренировка'),'keys')+'</div><p class="hint">'+T('One save slot. Only connecting to an ALOG station replaces your last save.','Один слот. Сохранение заменяется только при подключении к ALOG.')+'</p>'
}
function arcadePanel(){
  const more=save&&!save.clear;
  return '<p>'+T('Three regions and five trials. Arcade has its own controls and checkpoints.','Три зоны и пять испытаний. В аркаде свои клавиши и контрольные точки.')+'</p><nav class="menu">'+
    (more?mainButton('continue',T('Continue','Продолжить')+' · '+sectors()[save.level])+btn('new',labels().restart,'again'):mainButton('new',labels().restart))+btn('guide',labels().guide,'book')+'</nav>'
}
function kHandbook(tab){
  const nav=T(['Controls','Machines','Equipment','Mission'],['Управление','Машины','Снаряжение','Задание']).map((n,i)=>btn('tab'+i,n,'','',tab===i?'on':'')).join('');
  let copy='';
  if(tab===0){
    const keys=[
      ['← ↑ ↓ →',T('Walk, steer, use a lift','Движение, управление разведчиком и лифтом')],
      ['1 2 3   /   F1 F2 F3',MachineNames().join('  /  ')],
      ['Shift + ← ↑ ↓ →',T('Directional action. Q and W aim diagonally up, Z and C down.','Действие по направлению. Q и W — диагонали вверх, Z и C — вниз.')],
      [T('Space','Пробел'),T('Attack, confirm, discharge the scout','Атака, подтверждение, разряд разведчика')],
      ['E / Enter',T('Use terminal, confirm or recall scout','Пульт, подтверждение, возврат разведчика')],
      ['↑ / Shift + ↑',T('Leap forward as Cyborg','Прыжок Киборга вперёд')],
      ['I / KYO',T('Inspect cartridges','Осмотреть картриджи')],
      ['Esc',T('Back or pause','Назад или пауза')]
    ];
    copy=keys.map(([a,b])=>'<div class="row"><span>'+b+'</span><b>'+a+'</b></div>').join('')+'<p>'+T('Face right and hold Shift. Q / W give cable / Jupiter or scout / hypnosis. Z / C give console / fork, tail / shield or radar / X44. Cyborg uses ← for punch and → for axe. Facing left or installing Z41 reverses each pair. Shift + ↓ cycles forms.','Лицом вправо зажми Shift. Q / W дают трос и «Юпитер» либо разведчика и гипноз. Z / C дают пульт и вилку, хвост и щит или радар и X44. У Киборга ← кулак, → топор. Поворот влево и установка Z41 меняют пары местами. Shift + ↓ меняет форму.')+'</p>'
  }
  if(tab===0)copy+='<h2>002  /  Gromx</h2><p>'+T('Drop down from the ledge. Press 2 for Dino, face the burrow and stand on the amber mark. When it turns turquoise, hold Space. Two bites take down the first Gromx. Back up if its head slips under your jaw. Press B to hit an enemy behind you with the tail.','Спустись с уступа. Нажми 2, разверни Дино к норе и встань на янтарную метку. Когда она станет бирюзовой, зажми Пробел. Первому Громксу хватит двух укусов. Если он под челюстью, отступи. Удар хвостом по врагу за спиной — B.')+'</p>';
  if(tab===1){
    const notes=T([
      '↑ jumps. Jump into the boots, steer with ← → and pulse Space for thrust. P punches, F extends the fork. After Z1, Space swings the axe. Deflect incoming rounds at close range. On 015, jump and press G in the air to catch the rail. J releases Jupiter Alpha. E connects to consoles and saves immediately at ALOG. Hold Shift + End for a gradual recharge.',
      'Space lunges forward. Hold Shift + ↑ for fire or B to ignite the tail behind you. V deploys Cyberstyx. Use the arrows. Touch switches and fly back to Dino. Outside missions, Space discharges and V recalls. In blind pipes high tones mean up, low tones down. S raises Globos. Stay still while flying the scout. Walking, attacking or changing form lowers the shield. H fires Bio-Hypnotix.',
      'Shift and a direction aim in five positions. R launches an X44. T scans for POL4 with radar Z21. Z41 swaps left and right, including diagonals. Use Shift + ↑ for a vertical shot.'
    ],[
      '↑ — прыжок. Прыгни к ботинкам, управляй стрелками ← → и нажимай пробел для тяги. P — кулак. F — вилка. После Z1 пробелом бей топором. Вблизи можно сбивать снаряды. На 015 подпрыгни и нажми G в воздухе, чтобы зацепиться тросом за балку. J активирует «Юпитер Альфа». E подключает к пультам и сразу сохраняет игру у ALOG. Для постепенной зарядки удерживай Shift + End.',
      'Пробел — выпад с укусом. Shift + ↑ — огненное дыхание, B — выстрел из хвоста. V выпускает Киберстикса. Управляй стрелками. Коснись датчика и вернись к Дино. Вне заданий пробел даёт разряд, V возвращает. В глухих трубах высокий тон ведёт вверх, низкий вниз. S включает щит. Он защищает Дино, пока летит разведчик. Движение, атака или смена формы снимают защиту. H — биогипноз.',
      'Shift с направлением задаёт одно из пяти положений пушки. R — торпеда X44, T включает радар ПОЛ4 с модулем Z21. Z41 меняет лево и право, включая диагонали. Shift + ↑ стреляет вертикально.'
    ]);
    copy=notes.map((n,i)=>'<div class="k-model"><canvas width="510" height="376" data-machine="'+(i+1)+'"></canvas><div><b>0'+(i+1)+' &nbsp; '+MachineNames()[i]+'</b><p>'+n+'</p></div></div>').join('')
  }
  if(tab===2){
    copy='<div class="cartridges">'+Object.entries(KYO).map(([id,title])=>{
      const installed=state==='kronox'&&expedition.has(+id);
      return `<div class="module${installed?' fitted':''}" style="--ink:${Instruments.tint(+id)}">
        <canvas width="176" height="200" data-kyo="${id}"></canvas>
        <div><b>Z${id}${installed?' <span aria-label="'+T('installed','установлен')+'">✓</span>':''}</b>${T(...title)}</div></div>`
    }).join('')+'</div>';
    copy+='<p>'+T('Z8 • Fire two Tank shells into the second hive from the left on 009. Pick up Jupiter Alpha before leaving the marsh. The hood on 107 is a trap. Change form to shed it.','Z8 • На 009 дважды выстрели из Танка во второй улей слева. Подбери «Юпитер Альфа» до выхода с болот. Колпак на 107 — ловушка. Смени форму, чтобы сбросить его.')+'</p>';
    copy+='<p>'+T('048 • Stop under Kafka as Cyborg. Confirm the connection, then download Z5. On 074, face right under the dispenser as Dino. Press V and fly to the sensor at the upper left. Z7 falls from the dispenser. Approach the tail from behind to dock. If the cartridge missed you, walk over it. H fires Z7.','048 • Остановись Киборгом под Кафкой. Подтверди подключение, затем загрузку Z5. На 074 встань Дино под раздатчиком лицом вправо. Нажми V и лети к датчику вверху слева. Из раздатчика выпадет Z7. Подлети к хвосту сзади для стыковки. Если картридж упал мимо, подбери его с пола. H — выстрел из Z7.')+'</p>';
    copy+='<p>'+T('WX01 installs four modules. Use T in Tank form for the Z21 patrol scan. Check after returning to the lift. Z41 reverses horizontal controls on the three bodies. Cyberstyx keeps normal controls. Z64 reveals the scout inside the pipe.','WX01 устанавливает четыре модуля. Для поиска ПОЛ4 включи Z21 клавишей T в форме Танка. Повтори проверку после возвращения в лифт. Z41 меняет местами лево и право у трёх форм. У разведчика управление обычное. Z64 показывает его внутри трубы.')+'</p>'
  }
  if(tab===3)copy='<h2>AROD-7</h2><p>'+T('Isaak built a governor to protect distant settlers. When the machine turned on them, Kenrae volunteered to pilot a shapeshifting body on Kronox. His first objective is the city beyond the Sakaspa gate. Search the wreck for equipment.','Исаак создал машину для защиты далёких колоний. Когда она выступила против людей, Кенрай вызвался управлять боевым трансформером на Кроноксе. Сначала нужно добраться до города за воротами Сакас-па. Ищи снаряжение среди обломков.')+'</p><h2>ALOG 11</h2><p>'+T('In Cyborg form, stand beneath the hovering module and press E. This restores power and saves the expedition on this device. When a room branches, use the lift or stand by the shaft and press ↑ or ↓. In the foundry, check the air lock with E. The four pairs M, A, B and C each have two wheels. A filled circle means open. On 112, stand still at the keyboard as Cyborg. Mute the sound for visual cues. AROD-7 chooses a new signal after each response. Dino can use either fire breath or tail fire for the flame signal.','Встань Киборгом под парящим модулем и нажми E. Запас энергии восстановится, а игра сохранится на этом устройстве. На развилках пользуйся лифтом или встань у шахты и нажми ↑ или ↓. На заводе проверь пневмозатвор клавишей E. В каждой паре M, A, B и C по два вентиля. Закрашенный кружок означает «открыто». На экране 112 остановись у клавиш в форме Киборга. Для световых подсказок отключи звук. АРОД-7 выбирает сигнал после каждого ответа. На сигнал огня Дино может выдохнуть пламя или выстрелить из хвоста.')+'</p>';
  if(tab===3)copy+='<h2>020 / 021</h2><p>'+T('Jump from the bank as Zlorus approaches. Ride into the next screen, then jump from its back to the high bank.','Прыгни с берега на спину встречного Злоруса. Доедь до следующего экрана и прыгни с его спины на высокий берег.')+'</p><h2>024 / 025</h2><p>'+T('Take the upper bridge into Sakaspa. Retrieve X44, go back left, drop down and return beneath the bridge. Fire a torpedo with R.','Войди в Сакас-па по верхнему мосту. Возьми X44, вернись влево, спустись и пройди под мостом. Выпусти торпеду клавишей R.')+'</p>';
  if(tab===3)copy+='<h2>008 / 009</h2><p>'+T('Only Dino’s breath kills the bees. Face them and press Shift + ↑. Only Tank shells destroy the hives. Move under each hive until its sights turn turquoise, then fire with Shift + ↑. Each hexagon takes one hit. Bees can block shells and return while a hive survives. The second hive from the left on 009 holds Z8.','Только огонь Дино убивает пчёл. Повернись к ним и нажми Shift + ↑. Ульи разрушают только снаряды Танка. Подъедь под улей до появления бирюзового прицела и стреляй по Shift + ↑. На каждую соту нужен один выстрел. Пчёлы перехватывают снаряды и могут вернуться, пока цел хотя бы один улей. На 009 во втором улье слева спрятан Z8.')+'</p><h2>065</h2><p>'+T('Visit Kafka on 048 through the hatch on 033. From the left side of 065, launch Cyberstyx with Dino and V. Fly through the gap between charges and touch the switch on the right wall. Fly back behind Dino and dock at the tail. On the return trip from 066, touch the switch yourself.','Пройди через люк 033 к Кафке на 048 за Z5. На 065 останься слева, выбери Дино и выпусти разведчика клавишей V. Пролети между зарядами и коснись кнопки на правой стене. Вернись за спину Дино и пристыкуйся у хвоста. На обратном пути с 066 коснись кнопки самим роботом.')+'</p>';
  if(tab===3)copy+='<h2>032 / 033</h2><p>'+T('Face right and launch an X44 torpedo at the gun. On 033, move the Tank below the lock and fire straight up with Shift + ↑. Stay on the plate, switch to Cyborg and use G.','Разверни Танк вправо и выпусти торпеду X44 по орудию. На 033 встань под замком и выстрели вертикально вверх с помощью Shift + ↑. Оставаясь на плите, переключись на Киборга и нажми G.')+'</p>';
  if(tab===3)copy+='<h2>POL4</h2><p>'+T('Floor 1 has Kafka and Z5. A perfect exam on 3 allows a Z6 download. On 4, switch on the stomach and apply. Spot lights rooms 61 and 62. Temposo reduces game speed to 60% everywhere. Go left on floor 0, raise Globos and fly to the upper left switch. Wait for POL4 to fall through the floor.', 'На этаже 1 у Кафки есть Z5. Сдай экзамен без ошибок на этаже 3 и загрузи Z6. На этаже 4 включи зал-желудок и примени настройки. Spot управляет освещением залов 61 и 62. Temposo снижает скорость игры до 60% во всех залах. Выйди влево на этаже 0, включи «Глобос» и лети к левому верхнему выключателю. Дождись падения ПОЛ4.')+'</p>';
  return '<div class="tabs">'+nav+'</div><div class="manual">'+copy+'</div>'
}
function kKey(e,down){
  const map={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyE:'use',KeyP:'punch',KeyT:'radar',Enter:'use',
    ShiftLeft:'shift',ShiftRight:'shift',Space:'attack',KeyB:'tail',KeyV:'scout',KeyR:'torpedo',KeyS:'shield',KeyH:'hypno',KeyJ:'jupiter',
    KeyG:'cable',KeyF:'fork',KeyQ:'nw',KeyW:'ne',KeyZ:'sw',KeyC:'se',Home:'nw',PageUp:'ne',End:'sw',PageDown:'se',
    Numpad7:'nw',Numpad9:'ne',Numpad1:'sw',Numpad3:'se',Numpad4:'left',Numpad6:'right',Numpad8:'up',Numpad2:'down',NumpadEnter:'use'};
  let k=map[e.code]||(/^(F[1-3]|Digit[1-7])$/.test(e.code)?e.code.slice(-1):'');
  if(!k)return;
  e.preventDefault();if(!e.repeat)expedition.key(k,down)
}
function kHUD(){
  const v=expedition,p=v.p,f=p.form,sel=v.menu,l=labels();
  if(v.command){
    const command=v.command;v.command='';
    if(command==='home')return exitToMenu();
    return kStart(v.run.level,command==='load'?KSave():null)
  }
  const mask=[f,pref.lang,pref.mute,v.drone?.task?2:v.drone?1:0,v.run.gear.length,!!v.room.targets].join('/');
  if(mask!==kSignature){
    kSignature=mask;
    const kit=$('k-kit');
    kit.title=T('KYO cartridges  [I]','Картриджи KYO  [I]');kit.setAttribute('aria-label',kit.title);
    put('k-head',square('guide',l.guide,'book')+square('mute',T('Sound','Звук'),pref.mute?'mute':'sound')+square('full',T('Fullscreen','Во весь экран'),'full')+square('pause',l.pause,'pause'));
    const forms=MachineNames().map((n,i)=>btn('km'+(i+1),'<b>'+(i+1)+'</b>'+formIcon([0,2,1][i])+n,'','',f===i+1?'picked':'')).join('');
    const acts=v.drone?.task?['← ↑ ↓ →',T('Touch sensor • dock','К датчику и назад')]:v.drone?['← ↑ ↓ →','Space · 007','V']:v.room.targets&&f!==1?[f===2?T('Shift + ↑  •  Burn bees','Shift + ↑  •  Сжечь пчёл'):T('Shift + ↑  •  Shoot hive','Shift + ↑  •  Разбить улей')]:f===1?['↑ '+T('Jump','Прыжок'),'F '+T('Fork','Вилка'),v.has(8)?'J • Z8':v.has(2)?'G • Z2':T('Space','Пробел')]:f===2?[T('Space • Bite','Пробел • Укус'),'Shift+↑',['B',v.has(5)?'V':'',v.has(6)?'S':'',v.has(7)?'H':''].filter(Boolean).join(' ')]:[v.has(41)?'Shift + ↖':'Shift + ↗','R • X44',v.has(21)?'T • Z21':'Space'];
    put('k-bar','<div>'+forms+'</div><span>'+acts.join(' &nbsp; · &nbsp; ')+'</span>'+btn('k-use','E &nbsp; '+T('Use','Применить')))
  }
  if(sel!==kPanel||(!sel&&!$('k-overlay').hidden)){
    kPanel=sel;$('k-overlay').hidden=!sel;
    if(sel?.playback)sel.started=performance.now();
    if(!sel)put('k-overlay','');
    else{
      const option=(n,i)=>{
        const id=Number(n.match(/\bZ(\d+)\b/)?.[1]);
        const art=Instruments.ids.includes(id)?'<canvas data-kyo="'+id+'" width="132" height="154"></canvas>':'';
        return btn('option'+i,art+n)
      };
      const transfer=sel.loading?'<div class="k-link"><canvas data-kyo="'+(sel.kind==='exam'?6:5)+'" width="176" height="200"></canvas><div><div class="k-readout"><span></span><b></b></div><progress max="100" value="0" aria-label="'+sel.copy+'"></progress></div></div>':'';
      const help=!sel.loading&&['kafka','exam','valve','manifold'].includes(sel.kind)?'<div class="k-confirm">'+T('Shift or Enter to confirm','Shift или Enter для подтверждения')+'</div>':'';
      put('k-overlay','<section role="dialog" aria-modal="true" class="panel k-terminal '+sel.kind+'"><div class="eyebrow">KRONOX &nbsp; / &nbsp; '+String(v.room.id).padStart(3,'0')+'</div><h1>'+sel.title+'</h1><p>'+sel.copy+'</p>'+transfer+'<nav>'+sel.options.map(([n],i)=>option(n,i)).join('')+'</nav>'+help+'</section>');
      Instruments.showcase()
    }
  }
  if(sel){
    if(sel.loading){
      const bar=$('k-overlay').querySelector('progress'),pct=Math.floor(100*(sel.progress||0));
      bar.value=pct;
      const row=bar.previousElementSibling;
      row.firstElementChild.textContent=v.pressed('shift')?T('Release Shift','Отпусти Shift'):T('Downloading','Загрузка');
      row.lastElementChild.textContent=pct+'%';
      return
    }
    const t=sel.playback&&(pref.mute||!pref.effects)?(performance.now()-sel.started-180)/530:-1;
    const note=t>=0&&t%1<.74?v.notes[Math.floor(t)]:-1;
    $('k-overlay').querySelectorAll('button').forEach((b,i)=>{
      b.classList.toggle('picked',i===sel.cursor);
      b.classList.toggle('sounding',i===note)
    })
  }
}
function kCycle(dt){
  bank+=dt;
  while(bank>=1/120){expedition.update(1/120);bank-=1/120}
  sound.kronox(expedition);
  KPaint.draw(expedition);kHUD()
}
