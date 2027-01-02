import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {valid} from '../telemetry/worker.mjs';

const source=process.argv.includes('--minified')?'../web/telemetry.min.js':'../telemetry.js';
const code=readFileSync(new URL(source,import.meta.url),'utf8');
function page({origin='https://pavelvasin.github.io',search='',referrer='',navigator={},items=new Map()}={}){
  const sent=[],callbacks={};
  let now=0;
  const listen=(ev,fn)=>{callbacks[ev]=fn};
  const env=vm.createContext({
    location:{origin,pathname:'/vesper-relay/',hostname:'pavelvasin.github.io',search},
    navigator,crypto:webcrypto,performance:{now:()=>now},
    document:{hidden:false,addEventListener:listen,referrer},addEventListener:listen,
    localStorage:{getItem:k=>items.get(k),setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)},
    setInterval:f=>{callbacks.beat=f},setTimeout:f=>{callbacks.soon=f;return 1},clearTimeout:()=>{},
    fetch:(url,params)=>{sent.push({url,params,data:JSON.parse(params.body)});return Promise.resolve()},
    URL,URLSearchParams
  });
  vm.runInContext(code,env);
  return {env,items,sent,callbacks,advance:ms=>now+=ms};
}
for(const options of [{origin:'file://'},{origin:'http://localhost:8080'},{navigator:{globalPrivacyControl:true}},{navigator:{doNotTrack:'1'}}]){
  const p=page(options);
  assert.equal(p.sent.length,0);
  assert.equal(p.env.VesperPrivacy,undefined);
}
const {sent,env,callbacks,advance,items}=page({search:'?fbclid=privateValue&utm_source=facebook',referrer:'https://facebook.com/someone'});
assert.equal(sent.length,0);assert.equal(items.size,0);
env.VesperPrivacy.set(false);assert.equal(sent.length,0);
env.VesperPrivacy.set(true);
const api=env.VesperStats;
assert.equal(sent[0].data.mode,'visit');
api.play('kronox',1);advance(10000);api.room(129);api.death();api.active(false);
advance(20000);callbacks.beat();api.active(true);advance(4000);env.document.hidden=true;
callbacks.visibilitychange();advance(15000);env.document.hidden=false;callbacks.visibilitychange();
advance(2000);api.win();api.end();
const last=sent.at(-1).data;
assert.equal(last.seconds,16);assert.ok(last.won&&last.ended);
assert.deepEqual(last.rooms,{1:0,129:1});
for(const {data,params} of sent){
  assert.ok(valid(data));assert.equal(data.source,'facebook');
  assert.ok(!params.body.includes('privateValue')&&!params.body.includes('someone'));
  assert.equal(params.credentials,'omit');assert.equal(params.referrerPolicy,'no-referrer');
}
const p2=page({items,referrer:'https://github.com/pavelvasin'});
assert.equal(p2.sent[0].data.browser,last.browser);assert.equal(p2.sent[0].data.source,'github');
p2.env.VesperPrivacy.set(false);
assert.equal(p2.env.VesperStats,undefined);
assert.equal(items.has('vr.stats.browser.1'),false);
assert.equal(page({items}).sent.length,0);
console.log('Collector: consent, offline, privacy, source categories, active time, returning ID passed');
