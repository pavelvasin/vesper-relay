'use strict';
// Small procedural score. The chord clock follows the game clock, even after pause.
const sound = (() => {
  let ctx,master,score,fx,noise,next=0,beat=0;
  function levels(){
    if(!ctx)return;
    master.gain.setTargetAtTime(pref.mute?0:.55,ctx.currentTime,.02);
    score.gain.value=pref.music/100; fx.gain.value=pref.effects/100;
  }
  function start(){
    if(!window.AudioContext)return;
    if(!ctx){
      ctx=new AudioContext(); master=ctx.createGain();score=ctx.createGain();fx=ctx.createGain();
      const limiter=ctx.createDynamicsCompressor();
      score.connect(master);fx.connect(master);master.connect(limiter);limiter.connect(ctx.destination);
      noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);let n=noise.getChannelData(0);
      for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1;
      levels();
    }
    if(ctx.state==='suspended')ctx.resume();
  }
  function note(f,to,dur,vol,type='sine',delay=0,music=false,attack=.008){
    if(!ctx||pref.mute)return;
    let t=ctx.currentTime+delay, g=ctx.createGain(),o;
    if(type==='noise'){
      o=ctx.createBufferSource();o.buffer=noise;
      const filter=ctx.createBiquadFilter();filter.frequency.setValueAtTime(f,t);
      filter.frequency.exponentialRampToValueAtTime(to,t+dur);o.connect(filter);filter.connect(g);
    } else {
      o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to||f,t+dur);o.connect(g);
    }
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    g.connect(music?score:fx);o.start(t);o.stop(t+dur+.02);
  }
  function play(id){
    if(!ctx||pref.mute)return;
    switch(id){
      case 'note0':case 'note1':case 'note2':{let hz=[293.66,440,587.32][Number(id[4])];note(hz,hz,1.1,.33);break}
      case 'tap':note(540,820,.11,.08);break;
      case 'jump':note(100,430,.24,.17,'triangle');note(680,1550,.2,.12,'noise');break;
      case 'dash':note(1900,230,.32,.46,'noise');note(490,49,.27,.12);break;
      case 'axe':note(4400,180,.18,.43,'noise');note(120,28,.15,.21);break;
      case 'fire':note(1200,2450,.23,.28,'noise');break;
      case 'shot':note(700,60,.22,.18,'triangle');note(122,28,.21,.46);note(3000,160,.13,.28,'noise');break;
      case 'pulse':note(600,110,.31,.08,'sawtooth');break;
      case 'switch':for(let i=0;i<3;i++)note(220+110*i,400+120*i,.14,.095,'triangle',i*.042);note(2600,460,.22,.18,'noise');break;
      case 'break':note(140,26,.45,.45);note(4700,70,.55,.6,'noise');break;
      case 'hurt':note(180,42,.29,.26,'sawtooth');note(2700,100,.32,.5,'noise');break;
      case 'get':case 'win':[293.66,440,587.32,880,1174.64].slice(0,id==='get'?3:5).forEach((f,i)=>note(f,f,.85,.18,'sine',i*.115));break;
      case 'bad':note(120,80,.3,.23,'triangle');break;
    }
  }
  function tick(t,battle,level){
    if(!ctx||t<next)return;
    next=t+(battle?.23:.345);
    const k=beat++%64,b=[73.416,55,65.406,49][(Math.floor(k/16)+level)%4];
    if(k%16===0)for(const ratio of [1,1.005,1.5,2,3,4.5])note(b*ratio,b*ratio*1.003,6,.09,'sine',0,true,.82);
    if(k%4===0)note(112,31,.5,battle?.28:.14,'sine',0,true);
    if(k%4===2)note(2700,280,.35,.035,'noise',0,true);
    if(k%2===0||battle){
      const f=b*[4,6,8,9,6,4,3,6,4,6,9,12,8,6,4,3][(battle?k:k/2)%16];
      note(f,f,1.6,.06,'triangle',0,true,.035);note(f*2,f*2,2,.024,'sine',.135,true);
    }
  }
  return {play,start,levels,tick,tone(i,delay=0){note([261.63,293.66,329.63,349.23,392,440,493.88][i],null,.58,.29,"sine",delay)},reset(){next=0;},pause(){if(ctx)ctx.suspend()}};
})();
