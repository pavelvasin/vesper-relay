import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import worker,{save,report,valid} from '../telemetry/worker.mjs';

const sqlite=new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('../telemetry/schema.sql',import.meta.url),'utf8'));
const db={
  prepare(sql){
    const q=sqlite.prepare(sql);
    return {bind(...params){return {run:()=>q.run(...params),all:()=>({results:q.all(...params)})}},
      run:()=>q.run()};
  },
  batch(queries){return queries.map(q=>q.all())}
};
const now=Date.parse('2026-12-29T12:00:00Z'), day=86400000;
const visit={id:randomUUID(),browser:randomUUID(),mode:'visit',source:'facebook',seconds:0,
           revision:1,room:0,rooms:{},won:false,ended:true};
const start={...visit,id:randomUUID(),mode:'kronox',room:1,rooms:{1:0},ended:false};
const s={...start,room:129,rooms:{1:2,129:1},seconds:300,revision:4,ended:true};
const a={...start,source:'direct',mode:'arcade',id:randomUUID(),room:3,rooms:{1:1,2:0,3:0},seconds:120,won:true,ended:true};
const b={...start,browser:randomUUID(),id:randomUUID(),source:'github',seconds:90};
for(const v of [visit,start,s,a,b])assert.ok(valid(v));
for(const v of [null,[],{...visit,id:'invalid'},{...a,room:4},{...a,rooms:{3:-1}},
  {...s,rooms:{129:0,131:0}},{...s,seconds:0.1},{...s,rooms:{129:1,garbage:1}},
  {...s,room:4},{...b,source:'https://example.org'},{...b,mode:'bad'}])assert.ok(!valid(v));
const initial=await report(db,7,now);
assert.equal(initial.starts,0);
assert.equal(initial.players,0);
assert.equal(initial.daily.length,7);
for(const v of [visit,start,s,s,start])await save(db,v,now-3*day);
await save(db,a,now-2*day);
await save(db,b,now-1000);
const stats=await report(db,7,now);
for(const [k,v] of Object.entries({players:2,visitors:2,starts:3,wins:1,completed:1,
    minutes:8.5,deaths:4,eligible:1,returned:1,facebook:1}))assert.equal(stats[k],v,k);
assert.equal(stats.rooms.find(r=>r.room===129).exits,1);
assert.equal(stats.rooms.reduce((n,r)=>n+r.exits,0),1);
assert.equal((await report(db,7,now+1801000)).rooms.reduce((n,r)=>n+r.exits,0),2);
assert.equal((await report(db,1,now)).starts,1);
assert.ok(!JSON.stringify(stats).includes(s.browser));
const env={DB:db,REPORT_KEY:randomUUID()},url='https://unit.example/';
const headers={Origin:'https://pavelvasin.github.io','Content-Type':'text/plain'};
const body=JSON.stringify({...b,id:randomUUID()});
const post=async(opts)=>worker.fetch(new Request(url+'collect',{method:'POST',body,headers:{...headers,'Content-Length':String(body.length)},...opts}),env);
assert.equal((await post({headers:{Origin:'https://another.example'}})).status,403);
assert.equal((await post({body:'{}'})).status,400);
assert.equal((await post({})).status,204);
const get=(days,key)=>worker.fetch(new Request(url+'report?days='+days,{headers:{Authorization:'Bearer '+key}}),env);
assert.equal((await get(7,'')).status,401);
assert.equal((await get(7,randomUUID())).status,401);
assert.equal((await get(7,env.REPORT_KEY)).status,200);
assert.equal((await get(111,env.REPORT_KEY)).status,400);
sqlite.close();
console.log('Analytics: deduplication, data validation, cohorts, exits, inactive timeout, report privacy and aggregation passed');
