'use strict';
(() => {
  const el = id => document.getElementById(id);
  const text = (id, value) => { el(id).textContent = value; };
  const n = x => Number.isFinite(x) && x > 0 ? x : 0;
  const fmt = (x, decimals = 0) => n(x).toLocaleString('ru-RU', {maximumFractionDigits:decimals});
  const date = (d, opts = {day:'numeric',month:'short'}) =>
    new Date(d).toLocaleDateString('ru-RU', {...opts,timeZone:'UTC'});
  const clock = d => new Date(d).toLocaleTimeString('ru-RU', {hour:'2-digit',minute:'2-digit',timeZone:'UTC'});
  const duration = x => {
    const m = Math.round(n(x));
    if (x > 0 && !m) return '< 1 мин';
    if (m < 60) return m + ' мин';
    return fmt(Math.floor(m / 60)) + ' ч' + (m % 60 ? ' ' + m % 60 + ' мин' : '');
  };
  const make = (tag, content, className) => {
    const node = document.createElement(tag);
    if (content !== null) node.textContent = content;
    if (className) node.className = className;
    return node;
  };
  function selected(group, attribute, value) {
    el(group).querySelectorAll('button').forEach(button =>
      button.setAttribute('aria-pressed', button.dataset[attribute] === String(value)));
  }
  let data, period = 7, mode = 'kronox', sort = 'exits', order = -1, page = 0;
  let days = [], index = 0;

  function overview(d) {
    text('players', fmt(d.players));
    text('visitors', 'Открыли страницу · ' + fmt(d.visitors));
    text('starts', fmt(d.starts));
    text('frequency', 'На игрока · ' + (d.players ? fmt(d.starts / d.players, 1) : '—'));
    text('minutes', duration(d.minutes));
    text('average', 'На запуск · ' + (d.starts ? duration(d.minutes / d.starts) : '—'));
    text('completed', fmt(d.completed));
    text('wins', 'Всего побед · ' + fmt(d.wins));
    const start = new Date(d.since);
    const end = new Date(d.asOf);
    const first = start.toISOString().slice(0,10);
    const last = end.toISOString().slice(0,10);
    const range = (first === last ? '' : date(start) + ' – ') +
      date(end, {day:'numeric',month:'short',year:'numeric'});
    text('range', range + ' · UTC');
    days = d.daily.filter(day => day.date >= first && day.date <= last)
      .sort((a,b) => a.date.localeCompare(b.date));
    index = Math.max(0,days.length - 1);
    drawChart();
  }

  function drawChart() {
    const chart = el('chart');
    chart.replaceChildren();
    if (!days.length || !days.some(d => d.players || d.starts || d.visitors)) {
      el('reading').replaceChildren();
      chart.append(make('p','Пока нет посещений за выбранный период.','empty'));
      return;
    }
    if (!chart.clientWidth) return;
    if (!el('reading').childNodes.length) text('reading','…');
    const width = chart.clientWidth, height = chart.clientHeight;
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    chart.append(svg);
    function draw(tag, attrs, label) {
      const node = document.createElementNS(svg.namespaceURI,tag);
      for (const prop in attrs) node.setAttribute(prop, attrs[prop]);
      if (label != null) node.textContent = label;
      svg.append(node);
      return node;
    }
    const last = days.length - 1;
    const max = Math.max(1,...days.flatMap(d => [n(d.players),n(d.starts)]));
    const scale = Math.pow(10, Math.floor(Math.log10(max / 4)));
    const step = Math.max(1,[1,2,5,10].find(v => v * scale >= max / 4) * scale);
    const ceil = Math.ceil(max / step) * step;
    const left = fmt(ceil).length * 7 + 15, right = width - 17, base = height - 28;
    const x = i => last ? left + i / last * (right - left) : (left + right) / 2;
    const y = val => base - n(val) / ceil * (base - 18);
    for (let i=0; i<=ceil; i+=step) {
      draw('line',{x1:left,y1:y(i),x2:right,y2:y(i),class:'gridline'});
      draw('text',{x:left - 9,y:y(i)+4,'text-anchor':'end'},fmt(i));
    }
    const tickCount = Math.min(last,Math.max(1,Math.floor((right-left) / 62)));
    for (let j=0; j<=tickCount; j++) {
      const i = tickCount ? Math.round(last * j / tickCount) : 0;
      draw('text',{x:x(i),y:height-4,'text-anchor':'middle'},
        date(days[i].date,{day:'2-digit',month:'2-digit'}));
    }
    const defs = draw('defs',{});
    const gradient = draw('linearGradient',{id:'fade',x1:0,y1:0,x2:0,y2:1});
    defs.append(gradient);
    for (const [offset,opacity] of [[0,.24],[1,.015]]) {
      gradient.append(draw('stop',{offset,'stop-color':'var(--teal)','stop-opacity':opacity}));
    }
    for (const [key,color] of [['starts','var(--orange)'],['players','var(--teal)']]) {
      if (last) {
        const line = 'M' + days.map((d,i) => x(i) + ',' + y(d[key])).join(' L');
        if (key === 'players') draw('path',{d:line+' V'+base+' H'+left+' Z',fill:'url(#fade)'});
        draw('path',{d:line,fill:'none',stroke:color,'stroke-width':key==='starts'?3.8:2.25,'stroke-linejoin':'round'});
      } else {
        const offset = key === 'starts' ? 6 : -46;
        draw('rect',{x:x(0)+offset,y:y(days[0][key]),width:40,height:base-y(days[0][key]),rx:4,fill:color});
        draw('text',{x:x(0)+offset+20,y:y(days[0][key])-3,'text-anchor':'middle'},fmt(days[0][key]));
      }
    }
    const guide = draw('line',{y1:8,y2:base,stroke:'#aacacb','stroke-dasharray':'3 4'});
    const points = ['starts','players'].map((_,i)=>draw('circle',{fill:'var(--panel)',stroke:i?'var(--teal)':'var(--orange)','stroke-width':2.5,r:i?4:6}));
    if (!last) [guide,...points].forEach(node=>node.remove());
    svg.setAttribute('role',last?'slider':'img');
    svg.setAttribute('aria-label','Дневная статистика');
    if (last) {
      svg.setAttribute('tabindex',0);
      svg.setAttribute('aria-valuemin',1);
      svg.setAttribute('aria-valuemax',days.length);
      svg.setAttribute('aria-orientation','horizontal');
    }
    function focusDay(next) {
      index = Math.min(last,Math.max(0,next));
      const d = days[index];
      const line = [date(d.date),'Игроки '+fmt(d.players),'Запуски '+fmt(d.starts),
        'Посетители '+fmt(d.visitors),duration(d.minutes)];
      el('reading').replaceChildren(...line.map((s,i)=>make(i?'span':'b',s)));
      if (!last) {
        svg.setAttribute('aria-label',line.join(', '));
        return;
      }
      svg.setAttribute('aria-valuenow',index+1);
      svg.setAttribute('aria-valuetext',line.join(', '));
      guide.setAttribute('x1',x(index));
      guide.setAttribute('x2',x(index));
      points.forEach((point,i)=>{
        point.setAttribute('cx',x(index));
        point.setAttribute('cy',y(i?d.players:d.starts));
      });
    }
    focusDay(index);
    if (!last) return;
    function pick(e) {
      const hit = e.clientX - svg.getBoundingClientRect().left;
      const next = Math.round(last * (hit-left) / (right-left));
      if (next !== index) focusDay(next);
    }
    svg.onpointerdown = svg.onpointermove = pick;
    svg.onkeydown = e => {
      const target = {ArrowLeft:index-1,ArrowDown:index-1,ArrowRight:index+1,ArrowUp:index+1,Home:0,End:last}[e.key];
      if (typeof target === 'number') {e.preventDefault(); focusDay(target);}
    };
  }
  new ResizeObserver(() => {if (data) drawChart();}).observe(el('chart'));

  function breakdown(d) {
    const src = el('sources');
    src.replaceChildren();
    const sources = {facebook:'Facebook',github:'GitHub',direct:'Прямые переходы',other:'Другие сайты'};
    for (const [key,label] of Object.entries(sources)) {
      const value = n(key === 'facebook' ? d.facebook : d.sources.find(s=>s.source===key)?.players);
      const row = make('div',null,'source'), cap = make('p',label);
      cap.append(make('b',fmt(value)));
      const bar = make('div',null,'track'), fill = make('span');
      fill.style.width = (d.players ? Math.min(100,value/d.players*100) : 0) + '%';
      bar.append(fill);
      row.append(cap,bar);
      src.append(row);
    }
    const modes = el('modes');
    modes.replaceChildren();
    const header = make('div',null,'modeRow muted');
    header.append(...['Режим','Игроки','Запуски','Победы','Время'].map(s=>make('span',s)));
    modes.append(header);
    for (const key of ['kronox','arcade']) {
      const m = d.modes.find(item=>item.mode===key) || {};
      const row = make('div',null,'modeRow');
      const first = key === 'kronox';
      row.append(make('span',first?'Кронокс':'Аркада',first?'modeLabel':'modeLabel second'),
        ...[fmt(m.players),fmt(m.starts),fmt(m.wins),duration(m.minutes)].map(s=>make('span',s)));
      modes.append(row);
      if (first) {
        const ratio = d.starts ? n(m.starts)/d.starts : 0;
        el('ratio').style.width = ratio*100+'%';
        el('ratio').parentNode.classList.toggle('split',d.starts>0);
        el('ratio').parentNode.title = d.starts ? 'Кронокс '+fmt(ratio*100,1)+'% · Аркада '+fmt((1-ratio)*100,1)+'%' : '';
      }
    }
    const rate = d.eligible ? n(d.returned)/d.eligible*100 : 0;
    text('percent',d.eligible ? fmt(rate)+'%' : '—');
    el('percent').parentNode.style.setProperty('--progress',rate+'%');
    text('cohort',d.eligible ? 'Снова играли '+fmt(d.returned)+' из '+fmt(d.eligible)+' новых игроков.' : 'Пока недостаточно данных о новых игроках.');
  }

  function drawRooms() {
    const rows = data.rooms.filter(r => r.mode===mode && (r.players || r.deaths || r.exits))
      .sort((a,b)=>order*(a[sort]-b[sort]) || a.room-b.room);
    const count = rows.length, first = page * 10, end = Math.min(first+10,count);
    const kronox = mode === 'kronox';
    const keys = ['players','deaths','exits'];
    const maxima = keys.map(k=>Math.max(1,...rows.map(row=>n(row[k]))));
    const arcade = ['Затопленный берег','Живой город','Хеопс 15000'];
    document.querySelector('[data-sort=room]').textContent = kronox ? 'Экран' : 'Этап';
    text('coverage',(kronox ? 'Посещено экранов · '+count+' из 130' : 'Посещено этапов · '+count+' из 3') +
      '   /   Гибелей в обоих режимах · '+fmt(data.deaths));
    document.querySelectorAll('[data-sort]').forEach(button=>{
      if (button.dataset.sort === sort) button.parentNode.setAttribute('aria-sort',order>0?'ascending':'descending');
      else button.parentNode.removeAttribute('aria-sort');
    });
    el('rooms').replaceChildren();
    for (const row of rows.slice(first,end)) {
      const name = kronox ? (typeof Atlas!=='undefined' && Atlas[row.room]?.name[1]) : arcade[row.room-1];
      const tr = make('tr'), label = make('td');
      label.append(make('small',String(row.room).padStart(kronox?3:2,'0')),name||'');
      tr.append(label);
      keys.forEach((key,i)=>{
        const td = make('td'), cell = make('div',null,'cell'), bar = make('span');
        bar.style.width = n(row[key])/maxima[i]*100+'%';
        cell.append(bar,make('b',fmt(row[key])));
        td.append(cell);
        tr.append(td);
      });
      el('rooms').append(tr);
    }
    el('noRooms').hidden = !!count;
    el('page').parentNode.hidden = count <= 10;
    text('page', (first+1)+'–'+end+' из '+count);
    el('prev').disabled = !first;
    el('next').disabled = end >= count;
  }

  async function refresh(requested) {
    const controls = document.querySelectorAll('#period button,#refresh,#retry');
    controls.forEach(btn=>{btn.disabled=true;});
    el('status').className = '';
    text('status','Загрузка…');
    el('alert').hidden = true;
    el('loading').hidden = !!data;
    try {
      const result = await window.readVesperStats(requested);
      if (!result || ![result.daily,result.modes,result.rooms,result.sources].every(Array.isArray) ||
          !Number.isFinite(result.players) || !Number.isFinite(Date.parse(result.asOf)) || !Number.isFinite(Date.parse(result.since))) {
        throw new Error('Invalid report');
      }
      data = result;
      period = requested;
      page = 0;
      selected('period','days',period);
      el('report').hidden = false;
      overview(data);
      breakdown(data);
      drawRooms();
      text('status','Обновлено в '+clock(data.asOf)+' UTC');
      el('status').className = 'ready';
    } catch {
      el('alert').hidden = false;
      el('status').className = 'failed';
      text('status','Нет связи');
      text('reason',data ? 'Показаны данные за прошлый запрос на '+date(data.asOf)+' в '+clock(data.asOf)+' UTC.' : 'Проверьте подключение и доступ к отчёту.');
      el('retry').onclick = ()=>refresh(requested);
    } finally {
      el('loading').hidden = true;
      controls.forEach(btn=>{btn.disabled=false;});
    }
  }

  document.querySelectorAll('[data-days]').forEach(btn=>btn.onclick=()=>refresh(Number(btn.dataset.days)));
  document.querySelectorAll('[data-sort]').forEach(btn=>btn.onclick=()=>{
    const key = btn.dataset.sort;
    order = key === sort ? -order : key === 'room' ? 1 : -1;
    sort = key;
    page = 0;
    drawRooms();
  });
  document.querySelectorAll('[data-mode]').forEach(btn=>btn.onclick=()=>{
    mode = btn.dataset.mode;
    page = 0;
    selected('mode','mode',mode);
    drawRooms();
  });
  el('prev').onclick = ()=>{page--; drawRooms();};
  el('next').onclick = ()=>{page++; drawRooms();};
  el('refresh').onclick = ()=>refresh(period);
  refresh(period);
})();
