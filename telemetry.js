// Optional browser-only statistics. Offline files, localhost, mirrors and
// preview crawlers never contact the collector. No dependency on the game RNG.
(() => {
  'use strict';
  if(location.origin!=='https://pavelvasin.github.io'||!location.pathname.startsWith('/vesper-relay/')||
    navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||!crypto.randomUUID)return;
  const endpoint='https://vesper-relay-stats.infraviolet.workers.dev/collect';
  const choice='vr.stats.consent.1',identity='vr.stats.browser.1';
  let allowed=null,browser=null,current=null,elapsed=0,tick=null,active=false,timer=0;
  function source(){
    const q=new URLSearchParams(location.search);
    const tag=(q.get('utm_source')||'').toLowerCase();
    let host='';
    try{host=new URL(document.referrer).hostname.toLowerCase()}catch{}
    if(['facebook','fb','facebook.com'].includes(tag)||q.has('fbclid')||
       /(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(host))return 'facebook';
    if(tag==='github'||host==='github.com')return 'github';
    return host&&host!==location.hostname||tag?'other':'direct';
  }
  function message(mode,room){
    return {id:crypto.randomUUID(),browser,mode,source:source(),room,rooms:room?{[room]:0}:{},
      revision:0,seconds:0,won:false,ended:!room};
  }
  function send(data){
    if(!allowed||!data)return;
    data.revision++;
    // No page URL, click id, keystrokes, save data or referrer is transmitted.
    try{
      fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
        keepalive:true,body:JSON.stringify(data)}).catch(()=>{});
    }catch{}
  }
  function clock(){
    const now=performance.now();
    if(tick!==null)elapsed+=Math.max(0,now-tick);
    tick=active&&current&&!current.won&&!document.hidden?now:null;
    if(current)current.seconds=Math.min(604800,Math.floor(elapsed/1000));
  }
  function flush(){
    clearTimeout(timer);timer=0;
    if(!current)return;
    clock();
    send(current);
  }
  const api={
    play(mode,room){
      if(current)api.end();
      elapsed=0;active=true;tick=null;current=message(mode,room);flush();
    },
    room(room){
      if(!current||current.won||current.room===room)return;
      current.room=room;current.rooms[room]??=0;
      if(!timer)timer=setTimeout(flush,5000);
    },
    active(value){
      if(!current||value===active)return;
      active=value;
      if(!value&&!current.won)flush();else clock();
    },
    death(){if(current&&!current.won)current.rooms[current.room]++},
    win(){if(current&&!current.won){current.won=true;flush()}},
    end(){if(current){active=false;current.ended=true;flush();current=null;tick=null}}
  };
  function set(value,remember=true){
    if(remember)try{localStorage.setItem(choice,value?'yes':'no')}catch{}
    allowed=value;
    if(!allowed){
      globalThis.VesperStats=undefined;
      clearTimeout(timer);timer=0;browser=null;current=null;tick=null;active=false;
      try{localStorage.removeItem(identity)}catch{}
      return;
    }
    let saved;
    try{saved=JSON.parse(localStorage.getItem(identity))}catch{}
    if(!saved||typeof saved.id!=='string'||saved.id.length!==36||!(saved.until>Date.now())){
      saved={id:crypto.randomUUID(),until:Date.now()+60*86400000};
      try{localStorage.setItem(identity,JSON.stringify(saved))}catch{}
    }
    browser=saved.id;
    globalThis.VesperStats=api;
    send(message('visit',0));
  }
  globalThis.VesperPrivacy={get value(){return allowed},set};
  try{
    const saved=localStorage.getItem(choice);
    if(saved==='yes'||saved==='no')set(saved==='yes',false);
  }catch{}
  addEventListener('storage',e=>{
    if((e.key===choice||e.key===null)&&e.newValue!=='yes'&&allowed)set(false,false);
  });
  setInterval(()=>{if(current&&active&&!document.hidden&&!current.won)flush()},45000);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&active)flush();else clock();
  });
  addEventListener('pagehide',e=>{if(e.persisted)flush();else api.end()});
  addEventListener('pageshow',clock);
})();
