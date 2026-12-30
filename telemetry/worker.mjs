import {timingSafeEqual} from 'node:crypto';

const site='https://pavelvasin.github.io';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const inRange=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const dayAt=t=>new Date(t).toISOString().slice(0,10);
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const cors={...headers,'Access-Control-Allow-Origin':site,'Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin'};
const empty=(status,h=headers)=>new Response(null,{status,headers:h});

export function valid(s){
  if(!s||typeof s!=='object'||typeof s.id!=='string'||typeof s.browser!=='string'||
    !uuid.test(s.id)||!uuid.test(s.browser)||!['direct','facebook','github','other'].includes(s.source)||
    !['visit','kronox','arcade'].includes(s.mode)||!inRange(s.revision,1,1e7)||
    !inRange(s.seconds,0,604800)||typeof s.ended!=='boolean'||typeof s.won!=='boolean'||
    !s.rooms||typeof s.rooms!=='object'||Array.isArray(s.rooms))return false;
  const limit=s.mode==='kronox'?130:3;
  if(s.mode==='visit')return s.room===0&&!s.won&&!s.seconds&&!Object.keys(s.rooms).length;
  return inRange(s.room,1,limit)&&Object.hasOwn(s.rooms,s.room)&&
    Object.entries(s.rooms).every(([n,d])=>String(+n)===n&&inRange(+n,1,limit)&&inRange(d,0,10000));
}

// Late heartbeats, replays and simultaneous pagehide/visibilitychange must not
// count an extra play or replace a newer version of the same snapshot.
export async function save(db,s,now){
  const deaths=Object.values(s.rooms).reduce((sum,n)=>sum+n,0);
  await db.prepare(`INSERT INTO runs
     (id,browser,source,mode,day,updated,revision,seconds,last_room,rooms,deaths,won,ended)
     VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET updated=excluded.updated, revision=excluded.revision,
       seconds=excluded.seconds,last_room=excluded.last_room,rooms=excluded.rooms,
       deaths=excluded.deaths,won=excluded.won,ended=excluded.ended
     WHERE runs.browser=excluded.browser AND runs.mode=excluded.mode AND runs.ended=0
       AND runs.revision < excluded.revision AND runs.seconds<=excluded.seconds
       AND runs.deaths<=excluded.deaths AND runs.won<=excluded.won`)
    .bind(s.id,s.browser,s.source,s.mode,dayAt(now),Math.floor(now/1000),s.revision,
      s.seconds,s.room,JSON.stringify(s.rooms),deaths,+s.won,+s.ended).run();
}

export async function report(db,days,now){
  const since=dayAt(now-(days-1)*86400000),date=dayAt(now);
  const q=(sql,...args)=>db.prepare(sql).bind(...args);
  const counts=`COUNT(DISTINCT browser) visitors,
       COUNT(DISTINCT CASE WHEN mode!='visit' THEN browser END) players,
       COALESCE(SUM(mode!='visit'),0) starts,COALESCE(SUM(seconds),0)/60.0 minutes`;
  const [total,series,modes,sources,rooms,cohort]=await db.batch([
    q(`SELECT ${counts},COUNT(DISTINCT CASE WHEN won THEN browser END) completed,
       COALESCE(SUM(won),0) wins,COALESCE(SUM(deaths),0) deaths,
       COUNT(DISTINCT CASE WHEN source='facebook' AND mode!='visit' THEN browser END) facebook
       FROM runs WHERE day>=?`,since),
    q(`SELECT day AS date,${counts} FROM runs WHERE day>=? GROUP BY day ORDER BY day`,since),
    q(`SELECT mode,COUNT(DISTINCT browser) players,COUNT(*) starts,SUM(won) wins,
       SUM(seconds)/60.0 minutes FROM runs WHERE day>=? AND mode!='visit' GROUP BY mode`,since),
    q(`SELECT source,COUNT(DISTINCT browser) players FROM runs
       WHERE day>=? AND mode!='visit' GROUP BY source`,since),
    q(`SELECT mode,CAST(j.key AS INTEGER) room,COUNT(DISTINCT browser) players,
       SUM(j.value) deaths,
       SUM(CASE WHEN last_room=CAST(j.key AS INTEGER) AND won=0 AND (ended=1 OR updated<=?) THEN 1 ELSE 0 END) exits
       FROM runs,json_each(runs.rooms) j WHERE day>=? AND mode!='visit'
       GROUP BY mode,j.key ORDER BY mode,room`,Math.floor(now/1000)-1800,since),
    q(`WITH seen AS (SELECT DISTINCT browser, day FROM runs WHERE mode!='visit'),
       firsts AS (SELECT browser, MIN(day) d FROM seen GROUP BY browser)
       SELECT COUNT(*) eligible,COUNT(s.browser) returned FROM firsts f LEFT JOIN seen s
       ON f.browser=s.browser AND s.day=date(f.d,'+1 day')
       WHERE f.d>=? AND date(f.d,'+1 day')<?`,since,date),
  ]);
  const daily=Array.from({length:days},(_,i)=>{
    const date=dayAt(now-(days-1-i)*86400000);
    return series.results.find(v=>v.date===date)||{date,visitors:0,players:0,starts:0,minutes:0};
  });
  return {asOf:new Date(now).toISOString(),since,...total.results[0],...cohort.results[0],daily,
    modes:['kronox','arcade'].map(mode=>modes.results.find(v=>v.mode===mode)||{mode,players:0,starts:0,wins:0,minutes:0}),
    sources:sources.results, rooms:rooms.results};
}

async function collect(req,db){
  if(req.headers.get('Origin')!==site)return empty(403);
  if(req.method==='OPTIONS')return empty(204,cors);
  if(req.method!=='POST')return empty(405,cors);
  if(!/^text\/plain(;|$)/i.test(req.headers.get('Content-Type')||''))return empty(415,cors);
  const size=Number(req.headers.get('Content-Length'));
  if(!size||size>4096)return empty(413,cors);
  const body=await req.text();
  if(body.length>4096)return empty(413,cors);
  let snapshot;
  try{snapshot=JSON.parse(body)}catch{return empty(400,cors)}
  if(!valid(snapshot))return empty(400,cors);
  await save(db,snapshot,Date.now());
  return empty(204,cors);
}

function authorized(req,key){
  if(!key||key.length<32)return false;
  const enc=new TextEncoder(),given=enc.encode(req.headers.get('Authorization')||'');
  const expected=enc.encode('Bearer '+key);
  return given.length===expected.length && timingSafeEqual(given,expected);
}

export default {
  async fetch(req,env){
    const url=new URL(req.url);
    if(url.pathname==='/collect')return collect(req,env.DB);
    if(url.pathname==='/report'){
      if(req.method!=='GET')return empty(405);
      if(!authorized(req,env.REPORT_KEY))return empty(401);
      const days=Number(url.searchParams.get('days'));
      if(![1,7,30].includes(days))return empty(400);
      return Response.json(await report(env.DB,days,Date.now()),{headers});
    }
    if(url.pathname==='/')return Response.redirect(url.origin+'/stats/',302);
    const asset=await env.ASSETS.fetch(req);
    const result=new Response(asset.body,asset);
    result.headers.set('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    result.headers.set('Referrer-Policy','no-referrer');
    result.headers.set('X-Robots-Tag','noindex, nofollow');
    return result;
  },
  async scheduled(event,env){
    await env.DB.prepare("DELETE FROM runs WHERE day < date('now','-59 days')").run();
  }
};
