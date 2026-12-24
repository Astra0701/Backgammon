window.createBoard = function(svg,onMove){
 const NS='http://www.w3.org/2000/svg', id=svg.id;
 const add=(tag,attrs,parent=svg)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);parent.append(e);return e;};
 svg.setAttribute('viewBox','0 0 1000 640');svg.setAttribute('preserveAspectRatio','none');
 const defs=add('defs',{}),grad=(n,stops)=>{const g=add('linearGradient',{id:id+n,x1:0,y1:0,x2:1,y2:1},defs);stops.forEach((c,i)=>add('stop',{offset:i/(stops.length-1),'stop-color':c},g));return `url(#${id+n})`;};
 const metal=grad('m',['#7a4a26','#3a2010','#8a5a30','#2c180b']),felt=grad('f',['#a9713f','#80502a']),A=grad('a',['#4a2614','#2e160a']),B=grad('b',['#f0d6a4','#c9a46a']),W=grad('w',['#fffdf5','#b9b3a5']),K=grad('k',['#4a4e62','#08090e']);
 add('rect',{width:1000,height:640,rx:22,fill:metal});add('rect',{x:10,y:10,width:980,height:620,rx:16,fill:'#3a2111'});add('rect',{x:30,y:30,width:860,height:580,fill:felt});
 let layoutSide='right', centerX=500;
 const X=i=>{const c=i<12?11-i:i-12;return c<6?30+(c+.5)*(centerX-90)/6:centerX+60+(c-5.5)*(910-centerX-60)/6;};
 const triangles=[];
 for(let i=0;i<24;i++){const x=X(i),y=i<12?610:30,tip=i<12?370:270;triangles.push(add('path',{d:`M${x-31} ${y}L${x} ${tip}L${x+31} ${y}Z`,fill:i%2?A:B,opacity:.85,stroke:'#fff3'}));}
 const divider=add('rect',{x:centerX-30,y:20,width:60,height:600,fill:'#3a2111',stroke:metal,'stroke-width':3});[30,340].forEach(y=>add('rect',{x:906,y,width:68,height:270,rx:8,fill:'#080a11',stroke:'#fff2'}));
 const layer=add('g',{}),marks=add('g',{});let list=[],turn='w',dice=[],legal=null,sel=null,busy=false;
 const stack=at=>list.filter(c=>c.at===at);
 function pos(at,k,n,color){if(at==='bar')return{x:centerX,y:color==='w'?380+k*30:260-k*30};if(at==='off')return{x:940,y:color==='w'?575-k*16:65+k*16};const gap=Math.min(52,210/Math.max(1,n-1));return{x:X(at),y:at<12?582-k*gap:58+k*gap};}
 const where=c=>{const s=stack(c.at).filter(o=>c.at>=0||o.color===c.color);return pos(c.at,s.indexOf(c),s.length,c.color);};
 const place=c=>{const p=where(c);c.p=p;c.el.setAttribute('transform',`translate(${p.x} ${p.y})`);};
 function make(color,at){const el=add('g',{class:'checker'},layer),c={color,at,el};add('circle',{r:26,fill:color==='w'?W:K,stroke:color==='w'?'#fff':'#737a96','stroke-width':2},el);add('circle',{r:17,fill:'none',stroke:color==='w'?'#9d968a':'#5b6076','stroke-width':3},el);el.addEventListener('click',e=>{e.stopPropagation();tap(c);});list.push(c);}
 function set(s){layer.textContent='';marks.textContent='';list=[];sel=null;busy=false;s.points.forEach((p,i)=>{if(p)for(let k=0;k<p.n;k++)make(p.c,i);});['bar','off'].forEach(z=>['w','b'].forEach(c=>{for(let k=0;k<((s[z]||{})[c]||0);k++)make(c,z);}));turn=s.turn||'w';dice=s.dice||[];legal=s.legal||null;list.forEach(place);const m=s.last&&stack(s.last.to).filter(o=>o.color===turn).pop();if(m)window.Anim.move(m.el,pos(s.last.from,0,1,turn),m.p);}
 function reset(){const points=Array(24).fill(null);[[23,2],[12,5],[7,3],[5,5]].forEach(([i,n])=>{points[i]={c:'w',n};points[23-i]={c:'b',n};});set({points});}
 function targets(c){if(legal)return legal[c.at]||[];if(window.NardBridge.isNative)return[];const dir=c.color==='w'?-1:1,from=c.at==='bar'?(c.color==='w'?24:-1):c.at;return[...new Set(dice.map(d=>{const t=from+dir*d;return t<0||t>23?'off':t;}))].filter(t=>t==='off'||stack(t).filter(o=>o.color!==c.color).length<2);}
 function tap(c){if(!onMove||busy||c.at==='off')return;if(window.nardSound)window.nardSound('tap');if(sel&&marks.querySelector(`[data-to="${c.at}"]`))return go(c.at);clear();if(c.color!==turn)return onMove.toast('otherTurn');if(!dice.length)return onMove.toast('rollFirst');const s=stack(c.at).filter(o=>o.color===c.color);sel=s[s.length-1];sel.el.classList.add('sel');layer.append(sel.el);const t=targets(sel);if(!t.length)onMove.toast('noDest');t.forEach(to=>{
  if(to==='off'||to==='bar'){const p=pos(to,0,1,turn);const hit=add('rect',{class:'dest-hit',x:p.x-36,y:to==='off'?(turn==='w'?525:35):185,width:72,height:90,'data-to':to,rx:10},marks);hit.addEventListener('click',()=>go(to));}
  else {const x=X(Number(to)),bottom=Number(to)<12,base=bottom?610:30,tip=bottom?370:270;const hit=add('path',{class:'dest-hit',d:`M${x-35} ${base}L${x} ${tip}L${x+35} ${base}Z`,'data-to':to},marks);hit.addEventListener('click',()=>go(to));const n=stack(to).length,p=pos(to,Math.min(n,4),n+1,turn);add('circle',{class:'dest',cx:p.x,cy:p.y,r:22,'pointer-events':'none'},marks);}
 });}
 function clear(){if(sel)sel.el.classList.remove('sel');sel=null;marks.textContent='';}
 function go(to){const c=sel,from=c.at;clear();if(window.nardSound)window.nardSound('move');if(window.NardBridge.isNative){window.NardBridge.requestMove(from,to);return;}window.NardBridge.requestMove(from,to);busy=true;const hit=to!=='off'&&stack(to).find(o=>o.color!==c.color),dist=to==='off'?null:Math.abs(to-(from==='bar'?(c.color==='w'?24:-1):from));let i=dice.indexOf(dist);if(i<0)i=dice.indexOf(Math.max(...dice));dice.splice(i,1);c.at=to;list.splice(list.indexOf(c),1);list.push(c);window.Anim.move(c.el,c.p,where(c),()=>{const finish=()=>{list.forEach(place);busy=false;onMove.moved(dice);};if(to==='off')c.el.style.opacity=.75;if(!hit)return finish();hit.at='bar';onMove.toast('hit');window.Anim.move(hit.el,hit.p,where(hit),finish);});}
 function setLayout(side){layoutSide=side==='left'?'left':'right';centerX=layoutSide==='left'?460:540;divider.setAttribute('x',centerX-30);triangles.forEach((el,i)=>{const x=X(i),y=i<12?610:30,tip=i<12?370:270;el.setAttribute('d',`M${x-31} ${y}L${x} ${tip}L${x+31} ${y}Z`);});list.forEach(place);clear();}
 svg.addEventListener('click',clear);reset();return{set,reset,setTurn(t){turn=t;clear();},setDice(d){dice=d.slice();clear();},setLayout};
};