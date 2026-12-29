'use strict';
// Native screen graph. IDs refer to places, never to the order of play.
// The four non-horizontal passages are modelled independently of the lift.
// The horizontal scale is 320 units across. Heights are measured up from the stage base.
// Each pair is [first column, elevation], and a null elevation is a void.
// Adjacent collision boxes are merged into walkable runs. Roofs are independent.
const KX=x=>x*3.125, KZ=z=>436-(z<0?.61:2.2)*z;
const KGround=(room,x)=>room.decks.find(([l,r])=>x>=l&&x<r)?.[2]??625;
function shapeKronox(rooms){
  const areas={};
  function floor(ids,...profile){for(const id of ids)areas[id]=profile}
  floor([1,9,18],24);
  floor([2],24,120,16);floor([6],16,134,24,198,16);
  floor([7],16,20,8,40,0,60,-8,70,-16,80,-24,100,-32,120,-40,140,-48,220,-32,230,-24,240,-16,250,-8,260,0,280,8,300,16);
  floor([8],16,136,24);floor([10],24,56,16);
  floor([12,17],16,296,24);
  floor([13],24,120,null,232,24);floor([14],24,9,null,134,24,198,null,296,24);
  floor([15],24,76,null,236,24);floor([16],24,25,16);
  floor([19],24,26,16,134,24,198,16,248,24);
  floor([20],24,120,4);floor([21],4,175,61);
  floor([22],61,100,32);floor([23],32,111,null,117,74);
  floor([24],74,136,9);floor([25],9);
  floor([34],null,95,60,275,52,299,44);floor([35],44);
  floor([36],44,77,2);floor([37],2,196,81);floor([38],81,55,2,263,46);
  floor([39],46,55,38);floor([40],38,22,30);
  floor([41],30,117,2);floor([42],2);floor([43],2,215,98);floor([44],98,12,2);
  floor([45],61,88,null,167,36);floor([46],36,56,null,119,59,232,null,279,45);
  floor([47],45);floor([53],21);
  floor([54],21,40,null);floor([63],null,280,21);
  floor([55],21,146,null,148,69);floor([56],69,72,null,184,20);
  floor([57],20);floor([58],20,39,54,120,20,199,83,280,20);
  floor([59],20,120,null,259,86);floor([60],86,40,null,119,35);
  floor([74],13,232,71);floor([75],71,102,28,209,76);
  floor([76],76,37,19,95,50,136,77,206,6,256,95);floor([77],95,110,13);
  floor([80],13,136,43,208,13);
  floor([82],13,119,38,168,13,216,102);
  floor([83],102,137,13,202,39);floor([84],39);
  floor([85],39,16,13,296,36);floor([86],36,58,13,186,36,266,13);
  floor([87],13,94,42);floor([88],42,243,13);
  floor([92,97],39,36,65,202,39);floor([101],39,68,65,234,39);
  floor([110],13,107,39);floor([129],24,72,16);floor([130],16,88,24);
  const roofs={
    8:[[144,320,118,146]],9:[[0,320,118,146]],10:[[128,320,140,154]],11:[[0,240,139,158]],
    15:[[182,320,145,160]],16:[[0,128,145,159]],22:[[248,320,153,160]],23:[[0,260,153,160]],
    24:[[177,320,90,95]],25:[[0,320,90,95]],29:[[0,320,151,160]],33:[[115,205,119,157]],
    34:[[0,320,146,160]],35:[[0,320,146,160]],36:[[0,146,146,160],[146,320,83,160]],
    37:[[0,85,81,156],[85,320,158,160]],38:[[0,320,158,160]],
    39:[[0,14,156,159],[14,47,140,160],[47,85,125,160],[85,263,112,160],[263,320,90,160]],
    40:[[0,320,90,160]],41:[[0,54,98,147],[54,150,158,160],[150,320,67,84]],
    42:[[0,45,71,84],[45,320,72,76],[213,308,80,160]],
    43:[[0,27,77,160],[27,169,77,83]],44:[[124,320,75,160]],
    72:[[34,302,151,160]],74:[[65,320,151,160]],75:[[0,320,151,160]],76:[[0,150,151,160]],
    108:[[259,320,121,131]],109:[[0,320,121,131]],110:[[0,320,121,131]]
  };
  for(let id=101;id<=105;id++)roofs[id]=[[0,320,147,160]];
  for(const r of Object.values(rooms)){
    const id=r.id,p=areas[id]||[id>=111&&id<=128?7:id>=92&&id<=105?39:id>=72&&id<=110?13:16];
    r.decks=[];r.holes=[];r.ledges=[];delete r.steps;delete r.ceiling;
    for(let i=0;i<p.length;i+=2){
      const x=KX(p[i-1]||0),end=KX(p[i+1]||320);
      if(p[i]==null)r.holes.push([x,end]);
      else r.decks.push([x,end,KZ(p[i]+1)-(r.id===7?38:0)])
    }
    for(const [l,b,z,top] of roofs[id]||[])r.ledges.push([KX(l),KX(b),KZ(z),KZ(top)]);
    if(id!==59)delete r.platform;
  }
  // The submerged bed has collision, but the Mutant cannot breathe there.
  rooms[7].water=[KX(140),KX(220),KZ(-47)-38];
  rooms[8].targets=[[239,93,2]];
  rooms[9].targets=[[7,97,1],[111,103,2,8],[199,99,1],[294,96,2]];
  rooms[59].platform=3.84;
  // The spring, the first pair of hydraulic controls and the launch zones are separate.
  rooms[82].x=KX(143);
  rooms[74].x=KX(96);rooms[107].x=KX(194);
  rooms[74].launch=[69,144];rooms[107].launch=[182,206];
  for(const [id,vents] of [[72,[143,235]],[77,[159,255]],[86,[95,159,287]]])
    rooms[id].risks=vents.map(x=>['fire',KX(x),18*.06,0]);
  rooms[91].x=KX(256);
  rooms[106].x=KX(190);
}
// Guide rails of the blind pipe in local coordinates [left,right,bottom,top].
const KDuct=[[63,113,99,102],[63,113,80,83],[110,113,102,169],[109,136,155,159],
 [135,169,70,159],[103,113,53,80],[111,198,50,53],[194,204,50,84],
 [197,244,81,84],[160,214,100,169],[208,237,155,159],[236,239,130,169],
 [236,270,83,114],[265,300,82,85],[239,303,130,133],[294,303,101,130],[172,211,-10,52]];


const Atlas=(()=>{
  const rooms={};
  const route=(ids,zone)=>{
    ids.forEach((id,i)=>rooms[id]={id,zone,left:ids[i-1]||0,right:ids[i+1]||0,
      foes:[],holes:[],ledges:[],risks:[],name:['',''],x:500});
  };
  const range=(start,end)=>Array.from({length:end-start+1},(_,i)=>start+i);
  route([1,129,130,...range(2,25)],'marsh');
  route(range(26,33),'city');
  route(range(34,49),'city');
  route([50,51,52],'city');route([53,54,63,...range(55,62)],'city');
  route([64,65,66,67],'city');route([68,69,70],'city');route([71],'city');
  route(range(72,91),'forge');route(range(92,96),'forge');route(range(97,100),'forge');
  route(range(101,105),'forge');route(range(106,110),'forge');
  route([127,...range(111,126),128],'kheops');
  function link(i,edges){Object.assign(rooms[i],edges)}
  link(25,{right:26});link(26,{left:25});link(29,{left:0,right:0});
  link(30,{left:29});link(33,{up:34});link(34,{left:33,down:33});link(49,{down:29});link(62,{down:29});
  for(const id of [50,53,64,68,72])link(id,{left:29});
  link(71,{right:29});
  link(87,{up:92,down:101});link(88,{up:97});link(92,{down:87});link(97,{down:88});link(101,{down:87});
  link(91,{right:106});link(106,{left:91});link(110,{right:127});link(127,{left:0});
  for(const id of [111,114,117,120,123])link(id,{left:0});
  // Each chamber has its own encounter order, equipment and terrain.
  const scene=(id,en,ru,obj={},enemies='')=>{
    const r=rooms[id];Object.assign(r,obj,{name:[en,ru]});
    for(const part of enemies.split(' ').filter(Boolean)){
      const [type,n]=part.split('*');for(let k=0;k<(+n||1);k++)r.foes.push(type)
    }
  };
  const station=x=>({device:'alog',x});
  const beam=(x,period,offset=0)=>['beam',x,period,offset];
  const press=(x,period,offset=0)=>['press',x,period,offset];
  const item=(num,x)=>({item:num,x});
  scene(1,'Landing site','Место высадки',{x:193});
  scene(129,'Amphibian bank','Заводь Джабамэ',{},'Djabame');
  scene(130,'The lost axe','Потерянный топор',item(1,553));
  scene(2,'First burrow','Первая нора',{},'Gromx');
  scene(3,'Breeding ground','Гнездовье',{},'Gromx*3');
  scene(4,'The canopy','Кроны деревьев',{},'Gromlo*2');
  scene(5,'Four shadows','Четыре тени',{},'Gromx Gromx Gromlo Gromx');
  scene(6,'Shelter in the reeds','Укрытие в камышах',station(500));
  scene(7,'Drowned trail','Затопленная тропа',{});
  scene(8,'Pollinators','Опылители',{},'Buzzy');
  scene(9,'Under the gantry','Под эстакадой',{},'Buzzy');
  scene(10,'Imperial wreck','Обломки фрегата',{});
  scene(11,'Magnetic coupler','Магнитный захват',{...item(2,397),suspended:true});
  scene(12,'The hunter','Охотник',{},'Khoelmos');
  scene(13,'Sinking roots','Зыбкие корни',{});
  scene(14,'Deep water','Глубокая вода',{});
  scene(15,'The broken frame','Разлом',{cable:true});
  scene(16,'Burrow colony','Колония',{},'Gromx Gromlo Gromx');
  scene(17,'Hunting party','Облава',{},'Gromlo Gromx Gromx Gromlo Gromlo Gromx');
  scene(18,'The elder','Старейшина',{},'Gromalin');
  scene(19,'The last grove','Последняя роща',station(500));
  scene(20,'Tar shallows','Смоляная отмель',{mud:true},'Zlorus');
  scene(21,'To the watchtowers','К дозорным башням',{mud:true},'Zlorus');
  scene(22,'Lower sentinel','Нижний часовой',{},'XYL4');
  scene(23,'Ridge sentinel','Часовой на гребне',{},'XYL5');
  scene(24,'Crossing the viaduct','Переход по эстакаде',{});
  scene(25,'Sakaspa','Сакас-па',{device:'seal',x:897,drop:3},'XYLO1');
  scene(26,'City perimeter','Периметр города',{});
  scene(27,'Glass plaza','Стеклянная площадь',{},'Harp');
  scene(28,'WX01 • Utilities','WX01 • Утилиты',{device:'wx'});
  scene(29,'Central lift','Центральный лифт',{device:'lift'});
  scene(30,'Patrol grid','Маршрут патруля',{patrol:true});
  scene(31,'Hex corridor','Соты',{risks:[press(156,3),press(419,2.75),press(647,3.2),press(918,3.5)]});
  scene(32,'The airlock','Шлюз',{sweep:true});
  scene(33,'Latch shaft','Шахта с засовом',{device:'hatch'});
  scene(34,'Carryl nest','Гнездо кэррилов',{zone:'cave'},'Carryl');
  scene(35,'Chitin gallery','Хитиновая галерея',{zone:'cave'},'Carryl*6');
  scene(36,'Blood current','Ток крови',{zone:'cave'},'Drax');
  scene(37,'The throat','Гортань',{zone:'cave',mud:true},'Drax');
  scene(38,'Parasite chamber','Логово паразитов',{zone:'cave'},'Drax*6');
  scene(39,'Chrome teeth','Хромовые зубы',{zone:'cave'},'Razor');
  scene(40,'The warrens','Подземные ходы',{zone:'cave'},'Razor*8');
  scene(41,'Adhesion','Сцепление',{zone:'cave',mud:true});
  scene(42,'Unmarked colony','Слепая колония',{zone:'cave',unknown:true},'Razor Carryl Drax Razor Drax Carryl');
  scene(43,'Pressure tunnel','Тесный проход',{zone:'cave'});
  scene(44,'The climb','Подъём',{zone:'cave'});
  scene(45,'Sky bridge','Небесный мост',{});
  scene(46,'High refuge','Высотное убежище',{...station(541)});
  scene(47,'Chic’s terrace','Терраса Чика',{},'Chic');
  scene(48,'Kafka • Scout','Кафка • Разведчик',{device:'kafka'});
  scene(49,'Return pad A','Портал возврата А',{device:'return'});
  scene(50,'Rolo district','Квартал Роло',{},'Rolo');
  scene(51,'Flying patrol','Воздушный патруль',{},'Rolo*6');
  scene(52,'Silmacom • Archives','Силмаком • Архив',{device:'archive'});
  scene(53,'Balcony','Балкон',station(593));
  scene(54,'Space boots','Космоботинки',{boots:true,sky:1});
  scene(63,'Counterflow','Встречный поток',{boots:true,sky:-1});
  scene(55,'Upper quay','Верхняя пристань',{});
  scene(56,'Bomb run','Бомбардир',{},'Blinzx');
  scene(57,'Three sorties','Три вылета',{},'Blinzx*3');
  scene(58,'Two piers','Два причала',{});
  scene(59,'Transit spine','Переход',{platform:2.8,sky:1});
  scene(60,'Harp’s runway','Полоса Харпа',{}, 'Harp');
  scene(61,'Master control','Главный пульт',{device:'master',x:597});
  scene(62,'Return pad B','Портал возврата Б',{device:'return'});
  scene(64,'The columns','Колоннада',{});
  scene(65,'Crossfire','Перекрёстный огонь',{sweep:true});
  scene(66,'The eldest brother','Старший брат',{},'Grouch');
  scene(67,'Stalker exam','Экзамен Странника',{device:'exam'});
  scene(68,'The intersection','Перекрёсток',{});
  scene(69,'Stalker’s retinue','Свита Странника',{},'Chic');
  scene(70,'Stalker console','Пульт Странника',{device:'control'});
  scene(71,'Stomach chamber','Зал-желудок',{device:'stomach'},'POL4');
  scene(72,'Steelworks','Сталелитейный цех',{});
  scene(73,'Shoshone shift','Смена Шошонов',{},'Zombie');
  scene(74,'Bio-Hypnotix','Биогипнотикс',{...item(7,700),device:'cache',droneId:'z7'});
  scene(75,'Service well','Сервисный колодец',{});
  scene(76,'Molten lines','Расплав',{});
  scene(77,'Furnace mouth','Топка',{});
  scene(78,'Black hole shift','Смена чёрной дыры',{},'Zombie*2');
  scene(79,'Cervax','Цервакс',{},'Cervax');
  scene(80,'Service hatch','Служебный люк',station(536));
  scene(81,'Blacky’s turret','Турель Блэки',{},'Blacky');
  scene(82,'Coil spring','Пружина',{device:'coil',x:357});
  scene(83,'Piston hall','Поршневой зал',{risks:[press(498,2.8)]});
  scene(84,'Condenser','Конденсатор',{risks:[press(665,3.6,.9)]});
  scene(85,'Polyglot','Полиглот',{device:'words',x:691});
  scene(86,'Fire jets','Огненные форсунки',{});
  scene(87,'Manifold A','Коллектор А',{device:'branch'});
  scene(88,'Manifold B','Коллектор Б',{device:'branch'});
  scene(89,'Pressure guard','Страж давления',{},'Cervax');
  scene(90,'Main valves','Магистральные вентили',{device:'pair',pair:[322,772],x:322});
  scene(91,'Pneumatic gate','Пневмозатвор',{device:'pressure',x:726});
  scene(92,'North catwalk','Северный мостик',{device:'branch'});
  scene(93,'Scrap crew','Сборщики лома',{},'Zombie*2');
  scene(94,'Robodroop','Рободруп',{},'Robodroop');
  scene(95,'Valve A1','Вентиль A1',{device:'valve',bit:2,x:522});
  scene(96,'Valve A2','Вентиль A2',{device:'valve',bit:3,x:353});
  scene(97,'Upper catwalk','Верхний мостик',{device:'branch'});
  scene(98,'Pelée shift','Смена Пеле',{},'Zombie*3');
  scene(99,'Valve B1','Вентиль B1',{device:'valve',bit:4,x:572});
  scene(100,'Valve B2','Вентиль B2',{device:'valve',bit:5,x:672});
  scene(101,'Lower catwalk','Нижний мостик',{device:'branch'});
  scene(102,'Vanbeethovenia shift','Смена Ванбетховении',{},'Zombie*2');
  scene(103,'Armored nest','Панцирное гнездо',{},'Cracouzak');
  scene(104,'Valve C1','Вентиль C1',{device:'valve',bit:6,x:72});
  scene(105,'Air reservoir • C2','Ресивер • C2',{device:'valve',bit:7,x:144});
  scene(106,'Blind conduit','Слепой трубопровод',{device:'blind',x:226});
  scene(107,'Blindfold','Колпак',{device:'cache',droneId:'cap'});
  scene(108,'Colony gate','Ворота колонии',{device:'bulkhead',x:KX(278)});
  scene(109,'Shell patrol','Панцирный патруль',{},'Cracouzak*3');
  scene(110,'H4 • Transit','Н4 • Переход',{device:'h4'});
  scene(127,'Kheops 15000','Хеопс 15000',station(500));
  scene(111,'I • The voice of Isaak','I • Голос Исаака',{device:'isaak'});
  scene(112,'I • Resonance','I • Резонанс',{device:'piano'});
  scene(113,'I • Customs','I • Дозор',{},'Vopapiersvp');
  scene(114,'II • Reflection','II • Отражение',{device:'isaak'});
  scene(115,'II • The double','II • Двойник',{},'Double');
  scene(116,'II • Reload','II • Перезарядка',{},'AK48');
  scene(117,'III • The weak point','III • Слабое место',{device:'isaak'});
  scene(118,'III • Colony heart','III • Сердце колонии',{},'Termitator');
  scene(119,'III • The watcher','III • Наблюдатель',{},'Sauron7');
  scene(120,'IV • Afterimage','IV • Послесвечение',{device:'isaak'});
  scene(121,'IV • Ghost','IV • Призрак',{},'Gosby');
  scene(122,'IV • The tower','IV • Башня',{},'Boozl');
  scene(123,'V • The last order','V • Последний приказ',{device:'isaak'});
  scene(124,'V • Life support','V • Жизнеобеспечение',station(500));
  scene(125,'V • Personal guard','V • Личная гвардия',{},'Skudar');
  scene(126,'V • The bubble','V • Пузырь',{device:'bubble',x:500});
  scene(128,'V • AROD-7','V • АРОД-7',{device:'arod',x:730});
  for(const id of [78,93,98,102])rooms[id].foes=['Zombie'];
  for(const id of [36,38])rooms[id].mud=true;
  for(const id of [92,97,101])rooms[id].x=id===101?485:397;
  for(const id of [111,114,117,120,123])rooms[id].x=412;
  shapeKronox(rooms);
  return rooms
})();
