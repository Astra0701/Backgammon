window.Anim={
 reduced:()=>document.body.classList.contains('reduce')||matchMedia('(prefers-reduced-motion: reduce)').matches,
 move(el,a,b,done){const t0=performance.now(),dur=this.reduced()?0:360;const step=t=>{const k=dur?Math.min(1,(t-t0)/dur):1,e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,lift=Math.sin(Math.PI*k)*34,s=1+Math.sin(Math.PI*k)*.08;el.setAttribute('transform',`translate(${a.x+(b.x-a.x)*e} ${a.y+(b.y-a.y)*e-lift}) scale(${s})`);k<1?requestAnimationFrame(step):done&&done();};requestAnimationFrame(step);},
 cube(die,value,spin=0){
  const front={1:[0,0],2:[0,-90],3:[-90,0],4:[90,0],5:[0,90],6:[0,180]}[value]||[0,0];
  const xSpin=spin*360,ySpin=spin*360;
  die.style.transform=`rotateX(${front[0]+xSpin}deg) rotateY(${front[1]+ySpin}deg)`;
 },
 buildDie(die){
  if(die.dataset.built==='1')return;
  die.dataset.built='1';
  // Standard pip layouts. Opposite faces: 1/6, 2/5, 3/4.
  const faces=[
   {value:'1',transform:'translateZ(calc(var(--d) / 2))'},
   {value:'6',transform:'rotateY(180deg) translateZ(calc(var(--d) / 2))'},
   {value:'2',transform:'rotateY(90deg) translateZ(calc(var(--d) / 2))'},
   {value:'5',transform:'rotateY(-90deg) translateZ(calc(var(--d) / 2))'},
   {value:'3',transform:'rotateX(90deg) translateZ(calc(var(--d) / 2))'},
   {value:'4',transform:'rotateX(-90deg) translateZ(calc(var(--d) / 2))'}
  ];
  for(const face of faces){
   const el=document.createElement('div');el.className='face';el.dataset.value=face.value;el.style.transform=face.transform;
   for(const n of face.value==='1'?'5':face.value==='2'?'19':face.value==='3'?'159':face.value==='4'?'1379':face.value==='5'?'13579':'134679'){
    const pip=document.createElement('i');pip.style.gridArea=`${Math.ceil(Number(n)/3)}/${(Number(n)-1)%3+1}`;el.append(pip);
   }
   die.append(el);
  }
 }
};
