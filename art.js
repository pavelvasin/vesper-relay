'use strict';
// Decode only after a campaign is selected. Manual pages request their own
// sheets independently. A failed image can be retried without replaying a load.
const GameArt=(()=>{
  const pending=new Map(), done=new Set();
  let listener=null;
  function load(name,output){
    if(pending.has(name))return pending.get(name);
    const job=new Promise(resolve=>{
      const make=typeof output==='function';
      const image=make?new Image():output;
      const settle=ok=>{
        image.onload=image.onerror=null;
        if(ok)done.add(name);
        else pending.delete(name);
        resolve(ok);
        listener?.();
      };
      image.onload=()=>{
        try{if(make)output(image);settle(true)}
        catch{settle(false)}
      };
      image.onerror=()=>settle(false);
      image.src=globalThis.VesperEmbedded?.[name]||'web/'+name+'.webp';
    });
    pending.set(name,job);
    return job;
  }
  const background=()=>['coast','forest','tower'].map(name=>load(name,$(name)));
  function warm(mode){
    const jobs=[Terrain.ready,Armor.ready,Instruments.shared,ArcadeArt.shared];
    jobs.push(mode==='kronox'?Instruments.nest:ArcadeArt.platforms);
    return Promise.all(jobs).then(groups=>groups.flat().every(Boolean));
  }
  // 17 shared images plus either the Kronox nest or the Arcade platforms.
  const count=mode=>done.size-Number(done.has(mode==='kronox'?'breakers':'hive'));
  return {load,background,warm,count,total:18,listen(fn){listener=fn}};
})();
