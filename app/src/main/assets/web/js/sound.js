// Physically modelled board sounds: each impact is a noise transient plus damped wood/bone resonances.
window.Sound=(()=>{
 let ctx,out,bank;
 function hit(modes,noise,len){
  const sr=ctx.sampleRate,b=ctx.createBuffer(1,sr*len|0,sr),d=b.getChannelData(0);
  const m=modes.map(([f,a,t])=>[f*(.94+Math.random()*.12),a,t]);let lp=0;
  for(let i=0;i<d.length;i++){const t=i/sr;lp+=.55*(Math.random()*2-1-lp);
   let v=lp*noise*Math.exp(-t/.0035);for(const[f,a,tau]of m)v+=a*Math.exp(-t/tau)*Math.sin(6.2832*f*t);
   d[i]=v*Math.min(1,i/24)*.5;}
  return b;
 }
 const many=(...a)=>Array.from({length:5},()=>hit(...a));
 function init(){
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  out=ctx.createDynamicsCompressor();out.connect(ctx.destination);
  bank={checker:many([[185,.5,.028],[420,.3,.018],[1150,.45,.011],[2450,.25,.006]],.9,.14),
   stack:many([[760,.25,.012],[1900,.5,.009],[3300,.35,.006],[5200,.15,.003]],.8,.09),
   die:many([[240,.3,.022],[1350,.35,.008],[2900,.4,.005],[4600,.2,.003]],1,.09)};
 }
 function at(name,delay,vol){
  const s=ctx.createBufferSource(),g=ctx.createGain(),list=bank[name];
  s.buffer=list[Math.random()*list.length|0];s.playbackRate.value=.95+Math.random()*.1;
  g.gain.value=vol;s.connect(g);g.connect(out);s.start(ctx.currentTime+delay);
 }
 function play(kind){
  try{if(!ctx)init();if(ctx.state==='suspended')ctx.resume();
   if(kind==='dice'){
    for(let t=0;t<.3;t+=.028+Math.random()*.03)at('die',t,.12+Math.random()*.18); // shaking in the hand
    [0,.07].forEach((o,i)=>{[[.6,.9],[.74,.5],[.84,.28],[.9,.15]].forEach(([t,v])=>at('die',t+o+Math.random()*.015,v*(i?.8:1)));});
   }else if(kind==='move')at('checker',0,.9);
   else if(kind==='stack'){at('stack',0,.8);at('checker',.012,.35);}
   else if(kind==='hit'){at('stack',0,1);at('checker',.02,.8);at('stack',.085,.35);}
   else at('stack',0,.22); // picking up a checker
  }catch(e){}
 }
 return{play};
})();
