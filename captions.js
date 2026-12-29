'use strict';
// French TEXTE.IO line IDs to English and Russian captions.
const subtitleMap={
 "3162132628": [
  "Sakaspa armored door",
  "Бронированная дверь «Сакаспа»"
 ],
 "2202157965": [
  "Destroy with an X44 torpedo",
  "Разрушается торпедой X44"
 ],
 "1948766080": [
  "Welcome to Kronox",
  "Добро пожаловать на Кронокс"
 ],
 "1707276810": [
  "Temperature 35 degrees",
  "Температура 35 градусов"
 ],
 "3508233267": [
  "Mind the drop",
  "Осторожно, впереди обрыв"
 ],
 "3159867877": [
  "We’re not amphibious",
  "Мы не умеем плавать"
 ],
 "1477907766": [
  "I hear an ominous gurgling",
  "Слышу тревожное бульканье"
 ],
 "206865730": [
  "Distance to cross 10 m",
  "До другого берега 10 м"
 ],
 "2811303025": [
  "Jump range 7 m. Use KYO Z3",
  "Длина прыжка 7 м. Используй KYO Z3"
 ],
 "1780638167": [
  "A hungry, vicious Zlorus",
  "Голодный и свирепый Злорус"
 ],
 "3362135357": [
  "Touchy, territorial and a homebody",
  "Обидчивый домосед и собственник"
 ],
 "2089168692": [
  "Infested zone. Clear it",
  "Зона заражена. Зачисти её"
 ],
 "96697175": [
  "Hostile count unknown",
  "Число врагов неизвестно"
 ],
 "2998827081": [
  "Hostiles remaining",
  "Осталось врагов"
 ],
 "269766901": [
  "Area clear",
  "Зона зачищена"
 ],
 "3895657885": [
  "Passage open",
  "Проход открыт"
 ],
 "3986565274": [
  "Wreck of an AROD-7 imperial freighter",
  "Обломки имперского грузовика АРОД-7"
 ],
 "3900333273": [
  "Passage closed",
  "Проход закрыт"
 ],
 "216471595": [
  "Area still contaminated",
  "Зона ещё заражена"
 ],
 "1757174546": [
  "POL4 has locked all entrances…",
  "ПОЛ4 заблокировал все входы…"
 ],
 "3013840519": [
  "To save, connect",
  "Для сохранения подключись"
 ],
 "3480812732": [
  "to an ALOG11 survival module",
  "к модулю выживания ALOG11"
 ],
 "1830577960": [
  "Cannot jump",
  "Прыжок невозможен"
 ],
 "3205827576": [
  "Something is blocking the way",
  "На пути препятствие"
 ],
 "4010592283": [
  "End of transmission",
  "Конец связи"
 ],
 "3128467912": [
  "The ground is sticky and slick",
  "Под ногами вязко и скользко"
 ],
 "4019189270": [
  "Our speed is 15 km/h",
  "Скорость 15 км/ч"
 ],
 "785964865": [
  "Cyberstyx online",
  "Киберстикс активирован"
 ],
 "1662013962": [
  "Disconnect Dino",
  "Отключи Дино"
 ],
 "3798592507": [
  "Command unavailable",
  "Команда недоступна"
 ],
 "1490753070": [
  "We don’t have that program",
  "У нас нет такой программы"
 ],
 "2707064742": [
  "Vital energy critical",
  "Критический запас энергии"
 ],
 "3605196711": [
  "I’m scared…",
  "Мне страшно…"
 ],
 "3956758128": [
  "Cyberstyx offline",
  "Киберстикс отключён"
 ],
 "1484882349": [
  "Reconnecting Dino",
  "Восстанавливаю связь с Дино"
 ],
 "3292771160": [
  "Cyberstyx cannot move",
  "Киберстикс не может двигаться"
 ],
 "3996920608": [
  "Lost contact with Dino",
  "Связь с Дино потеряна"
 ],
 "2769410220": [
  "Elevator to the lower level",
  "Лифт на нижний уровень"
 ],
 "2637656357": [
  "Elevator level",
  "Этаж лифта"
 ],
 "3646459267": [
  "Use Up or Down",
  "Используй вверх или вниз"
 ],
 "3295299323": [
  "A rather crude latch",
  "Довольно примитивная защёлка"
 ],
 "2417461059": [
  "Made by Ratociso Inc. in the year 40",
  "Сделано Ratociso Inc. в 40 году"
 ],
 "3794470006": [
  "We’re in the wrong position",
  "Мы стоим не там,"
 ],
 "2607161931": [
  "to connect to ALOG11",
  "где можно подключиться к ALOG11"
 ],
 "3549934640": [
  "Airlock closed",
  "Шлюз закрыт"
 ],
 "2913691343": [
  "No higher floor",
  "Выше этажей нет"
 ],
 "4208494114": [
  "No lower floor",
  "Ниже этажей нет"
 ],
 "2464517882": [
  "Welcome to the underworld",
  "Добро пожаловать в подземный мир"
 ],
 "3391795977": [
  "Welcome to level",
  "Добро пожаловать на уровень"
 ],
 "412727638": [
  "Press Fire to teleport",
  "Для телепортации нажми «Огонь»"
 ],
 "4107062807": [
  "POL4 detected in the city",
  "В городе обнаружен ПОЛ4"
 ],
 "3261601413": [
  "Located on level",
  "Обнаружен на уровне"
 ],
 "1905502848": [
  "Chilly for this time of year",
  "Прохладно для этого времени года"
 ],
 "1029960963": [
  "Thunderstorms expected this evening",
  "К вечеру возможна гроза"
 ],
 "1983394211": [
  "Oh… a nest of giant Carryls",
  "Ого… Гнездо гигантских каррилов"
 ],
 "3318123697": [
  "Great… Space boots!",
  "Ух ты… Космоботинки!"
 ],
 "1607131885": [
  "Finally, a pair in your size",
  "Наконец-то обувь твоего размера"
 ],
 "3652322234": [
  "Use Fire to set the power",
  "Нажми «Огонь», чтобы задать мощность,"
 ],
 "975595286": [
  "and Left or Right to steer",
  "и выбери направление влево или вправо"
 ],
 "2174213904": [
  "Back on dinosaur turf",
  "Снова на земле динозавров"
 ],
 "4116294242": [
  "Hey… One more go?",
  "Эй… Ещё разок?"
 ],
 "3982962425": [
  "We’re in a high-tech city",
  "Мы в технологическом городе,"
 ],
 "1244963285": [
  "ruled by POL4 the Stalker",
  "где правит Странник ПОЛ4"
 ],
 "3637911498": [
  "Teleporter offline",
  "Телепорт не работает"
 ],
 "1094668273": [
  "Regenerating",
  "Восстановление"
 ],
 "396939305": [
  "Saving",
  "Сохранение"
 ],
 "315235939": [
  "Looks like a steel mill",
  "Похоже, это сталелитейный завод"
 ],
 "440118974": [
  "A coil spring…",
  "Витая пружина…"
 ],
 "1082031226": [
  "On to new adventures!",
  "Вперёд, к новым приключениям!"
 ],
 "1212746782": [
  "Compressing…",
  "Сжатие…"
 ],
 "443453475": [
  "Sniff… I smell a KYO cartridge",
  "Чую… Здесь пахнет картриджем KYO"
 ],
 "2901230375": [
  "Switch to Cyborg to connect",
  "Для подключения выбери Киборга"
 ],
 "3582235242": [
  "I swear…",
  "Клянусь…"
 ],
 "3690626145": [
  "I didn’t touch anything…",
  "Я ничего не трогал…"
 ],
 "2546515395": [
  "A familiar smell…",
  "Знакомый запах…"
 ],
 "1291487556": [
  "Wrong position",
  "Мы не на том месте"
 ],
 "3596900843": [
  "Move over, big Dino",
  "Подвинься, большой Дино"
 ],
 "4114322174": [
  "Is this a bug?",
  "Это ошибка?"
 ],
 "2696892439": [
  "We’re stuck",
  "Мы застряли"
 ],
 "2072313665": [
  "I can’t see a thing",
  "Ничего не видно"
 ],
 "80188181": [
  "H4 teleporter",
  "Телепорт H4"
 ],
 "3955251686": [
  "Access to Kheops 15000",
  "Доступ к Хеопсу 15000"
 ],
 "4037437223": [
  "Cannot deploy cable",
  "Невозможно выпустить трос"
 ],
 "3256200341": [
  "Cyberstyx won’t come out",
  "Киберстикс не хочет вылетать"
 ],
 "1714253937": [
  "She’s afraid of the double",
  "Она боится двойника"
 ],
 "1994480893": [
  "Training complete",
  "Тренировка окончена"
 ],
 "3821900530": [
  "Oh… A bubble!",
  "Ой… Пузырёк!"
 ],
 "2827185896": [
  "KYO Z99 · Turbo Mutant",
  "KYO Z99 · Турбомутант"
 ],
 "3793428831": [
  "I am Isaak, creator of AROD-7",
  "Я Исаак, создатель АРОД-7"
 ],
 "1707708722": [
  "You must face the five pyramids",
  "Тебе предстоит пройти пять пирамид"
 ],
 "16352050": [
  "The first is a trial of sound",
  "В первой тебя ждёт испытание звуком"
 ],
 "4143277360": [
  "Listen carefully…",
  "Прислушайся…"
 ],
 "2361530043": [
  "You’re strong, screaming metal…",
  "Ты силён, ревущий металл…"
 ],
 "1548506843": [
  "But now you must face…",
  "Но сейчас ты сразишься…"
 ],
 "1929971081": [
  "someone just as strong…",
  "с кем-то столь же сильным…"
 ],
 "1453723820": [
  "Remember who you are…",
  "И помни, кто ты…"
 ],
 "4010607118": [
  "Stubborn, you old heap of metal…",
  "Ну и упрямец ты, груда железа…"
 ],
 "2289422817": [
  "In this third pyramid",
  "В третьей пирамиде"
 ],
 "1696651018": [
  "you must find the weak point",
  "тебе нужно найти уязвимое место"
 ],
 "56331316": [
  "Do you like little termites?",
  "Любишь маленьких термитов?"
 ],
 "669214377": [
  "Brave, you dying metal…",
  "Ты храбр, угасающий металл…"
 ],
 "3873615119": [
  "Are you afraid of spirits?",
  "Боишься призраков?"
 ],
 "2294316044": [
  "This one is formidable",
  "Этот особенно опасен"
 ],
 "2709382351": [
  "A spirit with a mean punch…",
  "Этот дух больно бьёт…"
 ],
 "2441659178": [
  "Magnificent, bellowing metal…",
  "Великолепно, грохочущий металл…"
 ],
 "1589001968": [
  "This is the final pyramid…",
  "Это последняя пирамида…"
 ],
 "3164241610": [
  "AROD-7 is waiting to kill you…",
  "АРОД-7 ждёт, чтобы убить тебя…"
 ],
 "2017958850": [
  "Understand him and you will win",
  "Поймёшь его — победишь"
 ],
 "4109761466": [
  "Gromx · Rank 12",
  "Громкс · Ранг 12"
 ],
 "3972012337": [
  "Bullets ineffective. Use Dino",
  "Пули бесполезны. Используй Дино"
 ],
 "3441982292": [
  "Gromalin · Rank 45",
  "Громалин · Ранг 45"
 ],
 "1483584690": [
  "Spiritual leader of the Gromx",
  "Духовный вождь громксов"
 ],
 "2224423033": [
  "Gromlo · Rank 9",
  "Громло · Ранг 9"
 ],
 "3461742992": [
  "Its hide is very valuable",
  "Его шкура очень ценится"
 ],
 "1145228390": [
  "Buzzy · Rank 15",
  "Баззи · Ранг 15"
 ],
 "2007044760": [
  "Use fire against the swarm",
  "Примени огонь против роя"
 ],
 "1838199070": [
  "Khoelmos · Rank 112",
  "Хоэльмос · Ранг 112"
 ],
 "3447598486": [
  "A fearsome Gromx predator",
  "Грозный охотник на громксов"
 ],
 "2449257506": [
  "XYL4 · Rank 32",
  "XYL4 · Ранг 32"
 ],
 "1226678255": [
  "Basic swamp sentinel",
  "Обычный страж болот"
 ],
 "1938723331": [
  "XYL5 · Rank 34",
  "XYL5 · Ранг 34"
 ],
 "1007140471": [
  "An advanced XYL4",
  "Улучшенный XYL4"
 ],
 "2879550071": [
  "XYLO1 · Rank 101",
  "XYLO1 · Ранг 101"
 ],
 "4000956928": [
  "Armed with an X44 torpedo launcher",
  "Вооружён торпедной установкой X44"
 ],
 "1777995920": [
  "KYO Z1 · Battle axe",
  "KYO Z1 · Боевой топор"
 ],
 "3483282350": [
  "Impact 5 · Speed 10 · Use →",
  "Урон 5 · Скорость 10 · Применение →"
 ],
 "1874596612": [
  "KYO Z2 · Magnetic grappling hook",
  "KYO Z2 · Магнитный крюк"
 ],
 "1878166581": [
  "Range 15 m · Use →",
  "Длина 15 м · Применение →"
 ],
 "1059178347": [
  "KYO Z3 · X44 torpedo launcher",
  "KYO Z3 · Торпедная установка X44"
 ],
 "3577723850": [
  "Unlimited torpedoes · Use →",
  "Торпеды без ограничений · Применение →"
 ],
 "2765514184": [
  "Chic 0.1 · Rank 40",
  "Чик 0.1 · Ранг 40"
 ],
 "3992471690": [
  "Bullets and torpedoes ineffective",
  "Пули и торпеды бесполезны"
 ],
 "2663304756": [
  "Harp 0.1 · Rank 55",
  "Харп 0.1 · Ранг 55"
 ],
 "1291786261": [
  "Little brother of Chic 0.1",
  "Младший брат Чика 0.1"
 ],
 "1010767950": [
  "Grouch 0.1 · Rank 70",
  "Грауч 0.1 · Ранг 70"
 ],
 "4244604752": [
  "Leader of the Marx 0.1 brothers",
  "Глава братьев Маркс 0.1"
 ],
 "693283387": [
  "Giant Carryl · Rank 20",
  "Гигантский каррил · Ранг 20"
 ],
 "2727404910": [
  "Dino form recommended",
  "Рекомендуется форма Дино"
 ],
 "1642498948": [
  "Drax · Rank 30",
  "Дракс · Ранг 30"
 ],
 "1313231507": [
  "Electronic bloodsucker",
  "Электронный кровосос"
 ],
 "180810870": [
  "Razor · Rank 40",
  "Рейзор · Ранг 40"
 ],
 "2623709652": [
  "Chrome-loving rodent",
  "Грызун, обожающий хром"
 ],
 "2875245850": [
  "Blinzx · Rank 50",
  "Блинзкс · Ранг 50"
 ],
 "2241484472": [
  "Beach-cleaning bomber",
  "Бомбардировщик для зачистки пляжей"
 ],
 "3702389543": [
  "Rolo · Rank 50",
  "Роло · Ранг 50"
 ],
 "2379990224": [
  "Programmed in C--",
  "Запрограммирован на C--"
 ],
 "2491760036": [
  "POL4 · Rank 1000",
  "ПОЛ4 · Ранг 1000"
 ],
 "635636936": [
  "The current Stalker",
  "Нынешний Странник"
 ],
 "1172863691": [
  "ALOG11 survival module detected",
  "Обнаружен модуль выживания ALOG11"
 ],
 "3848866352": [
  "Reminder · Connect as Cyborg",
  "Напоминание · Подключись Киборгом"
 ],
 "1322472898": [
  "Cervax · Rank 100",
  "Цервакс · Ранг 100"
 ],
 "4103649628": [
  "A match for KYO Z7",
  "Подходит KYO Z7"
 ],
 "2037680090": [
  "Blacky · Rank 150",
  "Блэки · Ранг 150"
 ],
 "3126706819": [
  "© Ratociso Inc.",
  "© Ratociso Inc."
 ],
 "2153177983": [
  "Polyglot · Rank 5",
  "Полиглот · Ранг 5"
 ],
 "153478521": [
  "See the 91 Ratociso Inc. catalog",
  "Смотри каталог Ratociso Inc. за 91 год"
 ],
 "1783702784": [
  "Zombie slave · Gravedigger class",
  "Зомби-раб · Класс могильщиков"
 ],
 "359425949": [
  "From the Shoshone galaxy",
  "Из галактики Шошон"
 ],
 "2981038041": [
  "From the planet Pelée",
  "С планеты Пеле"
 ],
 "1882646537": [
  "From the suburbs",
  "Из пригорода"
 ],
 "2283599637": [
  "From a black hole",
  "Из чёрной дыры"
 ],
 "926731387": [
  "From Vanbeethovenia",
  "Из Ванбетховении"
 ],
 "14888997": [
  "Robodroop · Rank 500",
  "Рободруп · Ранг 500"
 ],
 "3010978185": [
  "Overseer of zombie slaves",
  "Надзиратель за зомби-рабами"
 ],
 "1645970679": [
  "Cracouzak · Rank 200",
  "Кракузак · Ранг 200"
 ],
 "3611257276": [
  "Extremely tough shell",
  "Очень прочный панцирь"
 ],
 "395832924": [
  "KYO Z7 · Bio-Hypnotix",
  "KYO Z7 · Биогипнотикс"
 ],
 "719292435": [
  "Anti-Cervax model · Use →",
  "Модель против Цервакса · Применение →"
 ],
 "2410564295": [
  "Vopapiersvp · Rank 200",
  "Вопапьерсвп · Ранг 200"
 ],
 "1263611105": [
  "AK-48 · Rank 200",
  "АК-48 · Ранг 200"
 ],
 "415356198": [
  "Must stop to reload",
  "Иногда останавливается для перезарядки"
 ],
 "4229406263": [
  "Sauron7 · Rank 200",
  "Саурон7 · Ранг 200"
 ],
 "1701781759": [
  "Occasionally drops his guard",
  "Иногда теряет бдительность"
 ],
 "3881387038": [
  "Boozl · Rank 200",
  "Бузл · Ранг 200"
 ],
 "3851153735": [
  "Cervax-type sentry",
  "Страж типа Цервакс"
 ],
 "1605645310": [
  "Skudar · Rank 200",
  "Скудар · Ранг 200"
 ],
 "1544524777": [
  "Personal guard of AROD-7",
  "Личный страж АРОД-7"
 ],
 "4133624709": [
  "Gosby · Rank 1000",
  "Госби · Ранг 1000"
 ],
 "138918982": [
  "Prefers pyramids to castles",
  "Предпочитает пирамиды замкам"
 ],
 "1210346906": [
  "Termitator · Rank 5000",
  "Термитатор · Ранг 5000"
 ],
 "336270120": [
  "Multiple combat forms",
  "Несколько боевых форм"
 ],
 "3723892971": [
  "AROD-7",
  "АРОД-7"
 ],
 "2442045502": [
  "It really is him…",
  "Это и правда он…"
 ],
 "2258551411": [
  "Djabame · Rank 30",
  "Джабам · Ранг 30"
 ],
 "2217208679": [
  "Descendant of Djabamus Amphibius",
  "Потомок Джабамуса Амфибиуса"
 ],
 "4109637880": [
  "KYO Z8 · Jupiter Alpha",
  "KYO Z8 · Юпитер Альфа"
 ],
 "44590603": [
  "Impact 15 · Speed 50 · Use →",
  "Урон 15 · Скорость 50 · Применение →"
 ],
 "2999458727": [
  "WX01 download terminal",
  "Терминал загрузки WX01"
 ],
 "1652815682": [
  "KYO cartridge catalog",
  "Каталог картриджей KYO"
 ],
 "402096834": [
  "Z41 · Z35 · Z21 · Z64 · Exit",
  "Z41 · Z35 · Z21 · Z64 · Выход"
 ],
 "62": [
  "→",
  "→"
 ],
 "1129534692": [
  "KYO Z41 · Auto bionic inverter",
  "KYO Z41 · Автоинвертор бионики"
 ],
 "521372405": [
  "KYO Z35 · Auto Fortran alcohol",
  "KYO Z35 · Спирт Фортрана, авто"
 ],
 "1805593291": [
  "KYO Z21 · POL4 detector radar",
  "KYO Z21 · Радар поиска ПОЛ4"
 ],
 "4098203691": [
  "KYO Z64 · Auto multiple lenses",
  "KYO Z64 · Набор линз, авто"
 ],
 "1347726046": [
  "Download?  Yes / No",
  "Загрузить?  Да / Нет"
 ],
 "29659703": [
  "Use in Tank form →",
  "Применение в форме Танка →"
 ],
 "2999390185": [
  "Undo download terminal",
  "Терминал загрузки Undo"
 ],
 "2777161889": [
  "Kafka download terminal",
  "Терминал загрузки Kafka"
 ],
 "315904353": [
  "KYO Z6 · Globos 4.9 shield",
  "KYO Z6 · Щит Глобос 4.9"
 ],
 "3459415170": [
  "KYO Z5 · Cyberstyx 007 scout",
  "KYO Z5 · Разведчик Киберстикс 007"
 ],
 "1432849002": [
  "Use in Dino form →",
  "Применение в форме Дино →"
 ],
 "4172740795": [
  "Silmacom database access",
  "Доступ к базе данных Силмаком"
 ],
 "1470364261": [
  "Language · AROD-7 · City · Exit",
  "Язык · АРОД-7 · Город · Выход"
 ],
 "574969121": [
  "Official language · C--",
  "Официальный язык · C--"
 ],
 "1002177553": [
  "Bug code · C-- to Human · Exit",
  "Код Bug · Словарь C-- · Выход"
 ],
 "4037337878": [
  "Permitted insults in Bug code",
  "Разрешённые ругательства на языке Bug"
 ],
 "3288079391": [
  "Borgula · Human · ZWYKX · Djabame · Syntax error · Alea",
  "Боргула · Человек · ZWYKX · Джабам · Ошибка синтаксиса · Алеа"
 ],
 "1875938615": [
  "Gob = eat · Migou = enemy · Goumi = friend",
  "Гоб = есть · Мигу = враг · Гуми = друг"
 ],
 "3505489516": [
  "ZZZ = sleep · Mona = female · Namo = male",
  "ZZZ = спать · Мона = самка · Намо = самец"
 ],
 "2325928323": [
  "AROD-7 · Created by Isaak in Goban 91",
  "АРОД-7 · Создан Исааком в Гобане 91"
 ],
 "1739327764": [
  "Prayer · Top secret · Exit",
  "Молитва · Совершенно секретно · Выход"
 ],
 "307332052": [
  "00 Grand Controller · 01 Big Compiler",
  "00 Великий контролёр · 01 Большой компилятор"
 ],
 "3551188905": [
  "10 Mega Compressor · 11 Computer King",
  "10 Мегасжиматель · 11 Король-компьютер"
 ],
 "3906241838": [
  "AROD-7 is installed at Kheops 15000",
  "АРОД-7 установлен в Хеопсе 15000"
 ],
 "2267643205": [
  "in the fifth and final pyramid",
  "в пятой и последней пирамиде"
 ],
 "3035535205": [
  "The Stalker rules the City",
  "Городом правит Странник"
 ],
 "37310498": [
  "Power · Description · Exit",
  "Власть · Описание · Выход"
 ],
 "2774882504": [
  "The Stalker controls access below",
  "Странник управляет доступом вниз"
 ],
 "2443351212": [
  "Kill the Stalker to become the next one",
  "Убийца Странника занимает его место"
 ],
 "4106350659": [
  "Current Stalker · POL4, two months old",
  "Нынешний Странник · ПОЛ4, два месяца"
 ],
 "2634041983": [
  "Eliminate in the stomach room with KYO Z5 and Z6",
  "Устранить в зале-желудке с помощью KYO Z5 и Z6"
 ],
 "734269673": [
  "Master control panel",
  "Главная панель управления"
 ],
 "2527": [
  "On",
  "Вкл."
 ],
 "78159": [
  "Off",
  "Выкл."
 ],
 "2955550948": [
  "Teleporters · Stomach room",
  "Телепорты · Зал-желудок"
 ],
 "1986351945": [
  "Spot · Temposo · Exit",
  "Спот · Темпосо · Выход"
 ],
 "4169685751": [
  "Stalker candidate assessment",
  "Испытание кандидатов в Странники"
 ],
 "2454453065": [
  "1/6 · Who leads the rebels?",
  "1/6 · Кто возглавляет повстанцев?"
 ],
 "2854659833": [
  "Isaak · AROD-7 · Kenrae",
  "Исаак · АРОД-7 · Кенрай"
 ],
 "1516317608": [
  "2/6 · Which is allowed in Bug code?",
  "2/6 · Что разрешено на языке Bug?"
 ],
 "3091360851": [
  "WYKXZ · ZWYKX · WKYXZ",
  "WYKXZ · ZWYKX · WKYXZ"
 ],
 "1491758615": [
  "3/6 · What nationality is Silmarils?",
  "3/6 · Из какой страны Silmarils?"
 ],
 "342850727": [
  "French · English · German",
  "Франция · Англия · Германия"
 ],
 "361421983": [
  "4/6 · Which planet are we on?",
  "4/6 · На какой мы планете?"
 ],
 "1935147137": [
  "Borgula · Kronox · Kheops",
  "Боргула · Кронокс · Хеопс"
 ],
 "1103756400": [
  "5/6 · What rank is a Rolo?",
  "5/6 · Какой ранг у Роло?"
 ],
 "2734189274": [
  "50 · 70 · 80",
  "50 · 70 · 80"
 ],
 "3349558929": [
  "6/6 · How old is POL4?",
  "6/6 · Сколько лет ПОЛ4?"
 ],
 "3323558759": [
  "2 months · 2 years · 2 eras",
  "2 месяца · 2 года · 2 эпохи"
 ],
 "1708486539": [
  "Test score",
  "Результат"
 ],
 "79264326": [
  "out of 6",
  "из 6"
 ],
 "3856360292": [
  "Test failed",
  "Испытание не пройдено"
 ],
 "2590844574": [
  "Congratulations, you qualify",
  "Поздравляем, вы прошли отбор"
 ],
 "3197291844": [
  "Stalker console only",
  "Панель только для Странника"
 ],
 "3006140544": [
  "You are not authorized",
  "У вас нет доступа"
 ],
 "3849599400": [
  "Verification · Get the back of the",
  "Проверка · Возьмите обратную сторону"
 ],
 "3204952387": [
  "game box, then press Fire…",
  "коробки игры и нажмите «Огонь»…"
 ],
 "4293149792": [
  "Enter the indicated word and line",
  "Введите указанное слово из строки"
 ],
 "3671672195": [
  "Elevator to the underworld",
  "Лифт в подземный мир"
 ],
 "1963729175": [
  "Confirm?  Yes / No",
  "Подтвердить?  Да / Нет"
 ],
 "2246945920": [
  "Continue training?",
  "Продолжить тренировку?"
 ],
 "1947918427": [
  "Go up to level",
  "Подняться на уровень"
 ],
 "63": [
  "?",
  "?"
 ],
 "2114273123": [
  "Open this valve?",
  "Открыть этот вентиль?"
 ],
 "1389249535": [
  "Close this valve?",
  "Закрыть этот вентиль?"
 ],
 "2975126864": [
  "Which way do you want to go?",
  "В какую сторону идти?"
 ],
 "3430209844": [
  "Left · Right",
  "Влево · Вправо"
 ],
 "91": [
  "[",
  "["
 ],
 "2275458706": [
  "Connect?  Yes / No",
  "Подключиться?  Да / Нет"
 ],
 "3995804607": [
  "Loading KYO.ADA",
  "Загрузка KYO.ADA"
 ],
 "850734645": [
  "Molecular reconstruction underway",
  "Идёт молекулярная реконструкция"
 ],
 "454910398": [
  "Decompression in 5 tempos",
  "Распаковка через 5 темпов"
 ],
 "1756235372": [
  "1 tempo",
  "1 темп"
 ],
 "1310762118": [
  "2 tempos",
  "2 темпа"
 ],
 "2724931877": [
  "3 tempos",
  "3 темпа"
 ],
 "2869818948": [
  "4 tempos",
  "4 темпа"
 ],
 "3166863897": [
  "Insert disk B",
  "Вставьте дискету B"
 ],
 "3166863896": [
  "Insert disk A",
  "Вставьте дискету A"
 ],
 "3013661431": [
  "Then press Return",
  "Затем нажмите Enter"
 ],
 "4294672159": [
  "Loading…",
  "Загрузка…"
 ]
};

let captionGroup=[],captionTime=-100;
function renderCaptions(){
  $('subtitles').textContent=captionGroup.map(pair=>T(...pair)).join('  ·  ');
}
window.onGameLine=raw=>{
  const s=raw.trim(),now=performance.now();
  let id=0;
  for(let ch of s)id=(Math.imul(id,31)+ch.charCodeAt(0))>>>0;
  let pair=subtitleMap[id];
  if(!pair&&/^\d+$/.test(s)&&now-captionTime<110&&captionGroup.length)pair=[s,s];
  if(!pair||!s)return;
  if(now-captionTime>240)captionGroup=[];
  if(!captionGroup.includes(pair))captionGroup.push(pair);
  captionGroup=captionGroup.slice(-3);captionTime=now;renderCaptions();
};
