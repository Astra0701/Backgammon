window.Anim = {
  reduced:() => document.body.classList.contains('reduce') || matchMedia('(prefers-reduced-motion: reduce)').matches,
  move(el,a,b,done){
    const t0=performance.now(), dur=this.reduced()?0:520;
    const step=t=>{
      const k=dur?Math.min(1,(t-t0)/dur):1, e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
      const lift=Math.sin(Math.PI*k)*55, s=1+Math.sin(Math.PI*k)*.14+(k>.85?Math.sin((k-.85)/.15*Math.PI)*-.08:0);
      el.setAttribute('transform',`translate(${a.x+(b.x-a.x)*e} ${a.y+(b.y-a.y)*e-lift}) scale(${s})`);
      k<1?requestAnimationFrame(step):done&&done();
    };
    requestAnimationFrame(step);
  },
  cube(die,v,spin){
    const r=[[0,0],[0,-90],[-90,0],[90,0],[0,90],[0,180]][v-1];
    die.style.transform=`translateZ(calc(var(--d) / -2)) rotateX(${r[0]+spin*360}deg) rotateY(${r[1]+spin*360}deg)`;
  },
  buildDie(die){
    const pips=['5','19','159','1379','13579','134679'];
    const at=['','','rotateY(90deg)','rotateX(90deg)','rotateX(-90deg)','rotateY(-90deg)','rotateY(180deg)'];
    pips.forEach((p,i)=>{
      const f=document.createElement('div'); f.className='face';
      f.style.transform=`${at[i+1]} translateZ(calc(var(--d) / 2))`;
      for(const n of p){const d=document.createElement('i');d.style.gridArea=`${Math.ceil(n/3)}/${(n-1)%3+1}`;f.append(d);}
      die.append(f);
    });
  }
};
