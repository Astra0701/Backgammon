window.Anim={
 reduced:()=>document.body.classList.contains('reduce')||matchMedia('(prefers-reduced-motion: reduce)').matches,
 move(el,a,b,done){const t0=performance.now(),dur=this.reduced()?0:360;const step=t=>{const k=dur?Math.min(1,(t-t0)/dur):1,e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,lift=Math.sin(Math.PI*k)*34,s=1+Math.sin(Math.PI*k)*.08;el.setAttribute('transform',`translate(${a.x+(b.x-a.x)*e} ${a.y+(b.y-a.y)*e-lift}) scale(${s})`);k<1?requestAnimationFrame(step):done&&done();};requestAnimationFrame(step);},
 cube(die,v,spin){const r=[[0,0],[0,-90],[-90,0],[90,0],[0,90],[0,180]][v-1];die.style.transform=`translateZ(calc(var(--d) / -2)) rotateX(${r[0]+spin*360}deg) rotateY(${r[1]+spin*360}deg)`;},
 buildDie(die){
  if(die.dataset.built==='1')return;
  die.dataset.built='1';
  // Opposite faces add to seven: front 1, left 2, bottom 3, top 4, right 5, back 6.
  const faces=[
   {value:'5',transform:'translateZ(calc(var(--d) / 2))'},
   {value:'134679',transform:'rotateY(180deg) translateZ(calc(var(--d) / 2))'},
   {value:'19',transform:'rotateY(-90deg) translateZ(calc(var(--d) / 2))'},
   {value:'1379',transform:'rotateX(90deg) translateZ(calc(var(--d) / 2))'},
   {value:'159',transform:'rotateX(-90deg) translateZ(calc(var(--d) / 2))'},
   {value:'13579',transform:'rotateY(90deg) translateZ(calc(var(--d) / 2))'}
  ];
  for(const face of faces){
   const el=document.createElement('div');el.className='face';el.style.transform=face.transform;
   for(const n of face.value){const pip=document.createElement('i');pip.style.gridArea=`${Math.ceil(Number(n)/3)}/${(Number(n)-1)%3+1}`;el.append(pip);}
   die.append(el);
  }
 }
};
