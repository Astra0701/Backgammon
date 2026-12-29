window.Anim = {
  reduced:() => document.body.classList.contains('reduce') || matchMedia('(prefers-reduced-motion: reduce)').matches,
  // Hand-like carry: smooth acceleration, an arc with a shadow left on the board, then a short settle.
  move(el,a,b,done,sound='move'){
    if(this.reduced()){el.setAttribute('transform',`translate(${b.x} ${b.y})`);window.nardSound&&window.nardSound(sound);done&&done();return;}
    const dist=Math.hypot(b.x-a.x,b.y-a.y), dur=Math.min(680,330+dist*.42), high=Math.min(70,24+dist*.09);
    const shadow=document.createElementNS('http://www.w3.org/2000/svg','ellipse');
    for(const[k,v]of[['rx',29],['ry',27],['fill','#000']])shadow.setAttribute(k,v);
    shadow.style.pointerEvents='none';el.parentNode.append(shadow,el);
    const t0=performance.now();let landed=false;
    const step=t=>{
      const k=Math.max(0,Math.min(1,(t-t0)/dur)), e=k*k*k*(10+k*(6*k-15));
      const lift=Math.pow(Math.sin(Math.PI*k),.8)*high, q=lift/high;
      const x=a.x+(b.x-a.x)*e, y=a.y+(b.y-a.y)*e;
      el.setAttribute('transform',`translate(${x} ${y-lift}) scale(${1+q*.13})`);
      shadow.setAttribute('cx',x+4+q*10);shadow.setAttribute('cy',y+5+q*8);shadow.setAttribute('opacity',.38-q*.16);
      if(k<1)return requestAnimationFrame(step);
      shadow.remove();
      if(!landed){landed=true;window.nardSound&&window.nardSound(sound);
        el.isConnected&&el.animate&&el.firstChild.animate([{transform:'translate(0,-3px)'},{transform:'translate(0,1px)'},{transform:'none'}],{duration:110,easing:'ease-out'});}
      done&&done();
    };
    requestAnimationFrame(step);
  },
  cube(die,v,roll,i=0){
    const r=[[0,0],[0,-90],[-90,0],[90,0],[0,90],[0,180]][v-1];
    const cube=die.querySelector('.cube'), from=die.angle||[0,0];
    const turns=(a,n)=>360*(Math.floor(a/360)+n);
    const to=roll?[r[0]+turns(from[0],2+i),r[1]+turns(from[1],3-i)]:r;
    const pose=(x,y,z)=>`translateZ(calc(var(--d) / -2)) rotateX(-17deg) rotateY(${i?-19:19}deg) rotateZ(${z}deg) rotateX(${x}deg) rotateY(${y}deg)`;
    die.getAnimations({subtree:true}).forEach(a=>a.cancel());
    die.angle=to; cube.style.transform=pose(to[0],to[1],0);
    if(!roll||this.reduced())return;
    const opt={duration:920+i*80}, side=i?1:-1;
    cube.animate([{transform:pose(from[0],from[1],0),easing:'cubic-bezier(.3,.5,.4,1)'},
      {transform:pose((from[0]+to[0])/2,(from[1]+to[1])/2,side*(25+Math.random()*30)),offset:.42,easing:'cubic-bezier(.25,.6,.3,1)'},
      {transform:pose(to[0],to[1],0)}],opt);
    const up='cubic-bezier(.2,.7,.4,1)', down='cubic-bezier(.6,0,.8,.4)';
    const at=(x,y,o,e)=>({transform:`translate(calc(var(--d) * ${x*side}),calc(var(--d) * ${y}))`,offset:o,easing:e});
    die.querySelector('.body').animate([at(0,0,0,up),at(.16,-.7,.33,down),at(.1,0,.66,up),at(.04,-.16,.8,down),at(0,0,1)],opt);
    const sh=(k,o)=>({transform:`scale(${k})`,opacity:k,offset:o});
    die.querySelector('.shadow').animate([sh(1,0),sh(.45,.33),sh(1,.66),sh(.85,.8),sh(1,1)],opt);
  },
  buildDie(die){
    const pips=['5','19','159','1379','13579','134679'];
    const at=['rotateY(0deg)','rotateY(90deg)','rotateX(90deg)','rotateX(-90deg)','rotateY(-90deg)','rotateY(180deg)'];
    const el=(c,p,tag='div')=>{const e=document.createElement(tag);e.className=c;p.append(e);return e;};
    el('shadow',die); const cube=el('cube',el('body',die));
    ['','rotateY(90deg)','rotateX(90deg)'].forEach(t=>el('core',cube).style.transform=t);
    pips.forEach((p,i)=>{
      const f=el('face',cube); f.dataset.v=i+1;
      f.style.transform=`${at[i]} translateZ(calc(var(--d) / 2))`;
      for(const n of p)el('',f,'i').style.gridArea=`${Math.ceil(n/3)}/${(n-1)%3+1}`;
    });
  }
};
