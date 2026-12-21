window.Anim={
 reduced:()=>document.body.classList.contains('reduce')||matchMedia('(prefers-reduced-motion: reduce)').matches,
 move(el,a,b,done){const t0=performance.now(),dur=this.reduced()?0:360;const step=t=>{const k=dur?Math.min(1,(t-t0)/dur):1,e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,lift=Math.sin(Math.PI*k)*34,s=1+Math.sin(Math.PI*k)*.08;el.setAttribute('transform',`translate(${a.x+(b.x-a.x)*e} ${a.y+(b.y-a.y)*e-lift}) scale(${s})`);k<1?requestAnimationFrame(step):done&&done();};requestAnimationFrame(step);},
 cube(die,value,spin=0){
  const face={1:[0,0],2:[0,-90],3:[-90,0],4:[90,0],5:[0,90],6:[0,180]}[value]||[0,0];
  const targetX=face[0],targetY=face[1];
  if(die._rollFrame)cancelAnimationFrame(die._rollFrame);
  if(!spin||this.reduced()){
   die.style.transform=`rotateX(${targetX}deg) rotateY(${targetY}deg)`;
   die._rx=targetX;die._ry=targetY;return;
  }
  const startX=Number.isFinite(die._rx)?die._rx:0,startY=Number.isFinite(die._ry)?die._ry:0;
  const endX=targetX+360*(2+(spin%3)),endY=targetY+360*(3+(spin%2));
  const started=performance.now(),duration=760;
  const frame=now=>{
   const t=Math.min(1,(now-started)/duration),ease=1-Math.pow(1-t,3);
   const rx=startX+(endX-startX)*ease,ry=startY+(endY-startY)*ease;
   die.style.transform=`rotateX(${rx}deg) rotateY(${ry}deg)`;
   if(t<1)die._rollFrame=requestAnimationFrame(frame);
   else{die.style.transform=`rotateX(${targetX}deg) rotateY(${targetY}deg)`;die._rx=targetX;die._ry=targetY;die._rollFrame=0;}
  };
  die._rollFrame=requestAnimationFrame(frame);
 },
 buildDie(die){
  if(die.dataset.built==='1')return;
  die.dataset.built='1';
  const faces=[
   {value:'1',transform:'translateZ(var(--half))'},
   {value:'6',transform:'rotateY(180deg) translateZ(var(--half))'},
   {value:'2',transform:'rotateY(90deg) translateZ(var(--half))'},
   {value:'5',transform:'rotateY(-90deg) translateZ(var(--half))'},
   {value:'3',transform:'rotateX(90deg) translateZ(var(--half))'},
   {value:'4',transform:'rotateX(-90deg) translateZ(var(--half))'}
  ];
  for(const face of faces){
   const el=document.createElement('div');el.className='face';el.dataset.value=face.value;el.style.transform=face.transform;
   const layout={'1':'5','2':'19','3':'159','4':'1379','5':'13579','6':'134679'}[face.value];
   for(const n of layout){
    const pip=document.createElement('i');
    pip.style.gridArea=`${Math.ceil(Number(n)/3)} / ${(Number(n)-1)%3+1}`;
    el.append(pip);
   }
   die.append(el);
  }
 }
};
