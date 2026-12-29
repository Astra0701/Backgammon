window.createBoard = function(svg,onMove){
 const NS='http://www.w3.org/2000/svg', id=svg.id, game=id==='board', R=game?29:26;
 const G=game?{base:[698,22],tip:[408,312],half:29,hit:31.25}:{base:[610,30],tip:[370,270],half:31,hit:35};
 const add=(tag,attrs,parent=svg)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);parent.append(e);return e;};
 svg.setAttribute('viewBox',game?'0 0 1000 720':'0 0 1000 640');svg.setAttribute('preserveAspectRatio','xMidYMid meet');
 const defs=add('defs',{}),grad=(n,stops)=>{const g=add('linearGradient',{id:id+n,x1:0,y1:0,x2:1,y2:1},defs);stops.forEach((c,i)=>add('stop',{offset:i/(stops.length-1),'stop-color':c},g));return `url(#${id+n})`;};
 const metal=grad('m',['#7a4a26','#3a2010','#8a5a30','#2c180b']),felt=grad('f',['#a9713f','#80502a']),A=grad('a',['#4a2614','#2e160a']),B=grad('b',['#f0d6a4','#c9a46a']),W=grad('w',['#fffdf5','#b9b3a5']),K=grad('k',['#4a4e62','#08090e']);
 const trays=[];
 if(game){
  add('rect',{width:1000,height:720,rx:22,fill:metal});add('rect',{x:8,y:8,width:984,height:704,rx:17,fill:'#3a2111'});
  add('rect',{x:94,y:22,width:812,height:676,fill:felt,stroke:'#1d0f06','stroke-width':4});
  [18,918].forEach(x=>add('rect',{x,y:22,width:64,height:676,rx:8,fill:'#2b180c',stroke:'#fff1'}));
  [22,368].forEach(y=>trays.push(add('rect',{x:918,y,width:64,height:330,rx:8,fill:'#080a11',stroke:'#fff3'})));
 }else{
 add('rect',{width:1000,height:640,rx:22,fill:metal});add('rect',{x:10,y:10,width:980,height:620,rx:16,fill:'#3a2111'});add('rect',{x:30,y:30,width:860,height:580,fill:felt});
 }
 let layoutSide='right', centerX=500;
 const trayX=()=>layoutSide==='left'?50:950;
 const X=i=>{const c=i<12?11-i:i-12;if(game){const x=94+c*62.5+(c>5?62:0)+31.25;return layoutSide==='left'?1000-x:x;}return 30+c*(400/6)+(c>5?60:0)+200/6;};
 const triangles=[];
 for(let i=0;i<24;i++){const x=X(i),y=G.base[i<12?0:1],tip=G.tip[i<12?0:1];triangles.push(add('path',{d:`M${x-G.half} ${y}L${x} ${tip}L${x+G.half} ${y}Z`,fill:i%2?A:B,opacity:.85,stroke:'#fff3'}));}
 const divider=add('rect',{x:centerX-(game?31:30),y:game?22:20,width:game?62:60,height:game?676:600,fill:'#3a2111',stroke:metal,'stroke-width':3});if(!game)[30,340].forEach(y=>add('rect',{x:906,y,width:68,height:270,rx:8,fill:'#080a11',stroke:'#fff2'}));
 const layer=add('g',{}),marks=add('g',{});let list=[],turn='w',dice=[],legal=null,sel=null,busy=false;
 const stack=at=>list.filter(c=>c.at===at);
 function pos(at,k,n,color){if(game){const w=color==='w';
  if(at==='bar'){const g=Math.min(40,210/Math.max(1,n-1));return{x:centerX,y:w?450+k*g:270-k*g};}
  if(at==='off')return{x:trayX(),y:w?666-k*18:54+k*18};
  const g=Math.min(58,232/Math.max(1,n-1));return{x:X(at),y:at<12?668-k*g:52+k*g};}
  if(at==='bar')return{x:centerX,y:color==='w'?380+k*30:260-k*30};if(at==='off')return{x:940,y:color==='w'?575-k*16:65+k*16};const gap=Math.min(52,210/Math.max(1,n-1));return{x:X(at),y:at<12?582-k*gap:58+k*gap};}
 const where=c=>{const s=stack(c.at).filter(o=>c.at>=0||o.color===c.color);return pos(c.at,s.indexOf(c),s.length,c.color);};
 const place=c=>{const p=where(c);c.p=p;c.el.setAttribute('transform',`translate(${p.x} ${p.y})`);};
 function make(color,at){const el=add('g',{class:'checker'},layer),c={color,at,el};add('circle',{r:R,fill:color==='w'?W:K,stroke:color==='w'?'#fff':'#737a96','stroke-width':2},el);add('circle',{r:R*.65,fill:'none',stroke:color==='w'?'#9d968a':'#5b6076','stroke-width':3},el);el.addEventListener('click',e=>{e.stopPropagation();tap(c);});list.push(c);}
 let seen='',bars={w:0,b:0};
 function set(s){const key=JSON.stringify([s.points,s.bar,s.off,s.last]),fresh=key!==seen,was=bars;seen=key;bars={w:0,b:0,...s.bar};layer.textContent='';marks.textContent='';list=[];sel=null;busy=false;s.points.forEach((p,i)=>{if(p)for(let k=0;k<p.n;k++)make(p.c,i);});['bar','off'].forEach(z=>['w','b'].forEach(c=>{for(let k=0;k<((s[z]||{})[c]||0);k++)make(c,z);}));turn=s.turn||'w';dice=s.dice||[];legal=s.legal||null;list.forEach(place);if(!fresh||!s.last)return;const m=stack(s.last.to).filter(o=>o.color===turn).pop();if(!m)return;const foe=turn==='w'?'b':'w',struck=bars[foe]>(was[foe]||0)&&list.filter(o=>o.at==='bar'&&o.color===foe).pop();
  if(struck){const home=struck.el.getAttribute('transform');struck.el.setAttribute('transform',`translate(${m.p.x} ${m.p.y})`);window.Anim.move(m.el,pos(s.last.from,0,1,turn),m.p,()=>{if(struck.el.isConnected)window.Anim.move(struck.el,m.p,struck.p);else struck.el.setAttribute('transform',home);},'hit');}
  else window.Anim.move(m.el,pos(s.last.from,0,1,turn),m.p,null,stack(s.last.to).length>1?'stack':'move');}
 function reset(){const points=Array(24).fill(null);[[23,2],[12,5],[7,3],[5,5]].forEach(([i,n])=>{points[i]={c:'w',n};points[23-i]={c:'b',n};});set({points});}
 function targets(c){if(legal)return legal[c.at]||[];if(window.NardBridge.isNative)return[];const dir=c.color==='w'?-1:1,from=c.at==='bar'?(c.color==='w'?24:-1):c.at;return[...new Set(dice.map(d=>{const t=from+dir*d;return t<0||t>23?'off':t;}))].filter(t=>t==='off'||stack(t).filter(o=>o.color!==c.color).length<2);}
 function tap(c){if(!onMove||busy||c.at==='off'||(window.mySide&&turn!==window.mySide))return;if(window.nardSound)window.nardSound('tap');if(sel&&marks.querySelector(`[data-to="${c.at}"]`))return go(c.at);clear();if(c.color!==turn)return onMove.toast('otherTurn');if(!dice.length)return onMove.toast('rollFirst');const s=stack(c.at).filter(o=>o.color===c.color);sel=s[s.length-1];sel.el.classList.add('sel');layer.append(sel.el);const t=targets(sel);if(!t.length)onMove.toast('noDest');t.forEach(to=>{
  if(to==='off'||to==='bar'){const p=pos(to,0,1,turn);const hit=add('rect',{class:'dest-hit',x:p.x-(game?32:36),y:to==='off'?(game?(turn==='w'?368:22):(turn==='w'?525:35)):185,width:game?64:72,height:game&&to==='off'?330:90,'data-to':to,rx:10},marks);hit.addEventListener('click',()=>go(to));}
  else {const x=X(Number(to)),bottom=Number(to)<12,base=G.base[bottom?0:1],tip=G.tip[bottom?0:1];const hit=add('path',{class:'dest-hit',d:`M${x-G.hit} ${base}L${x} ${tip}L${x+G.hit} ${base}Z`,'data-to':to},marks);hit.addEventListener('click',()=>go(to));const n=stack(to).length,p=pos(to,Math.min(n,4),n+1,turn);add('circle',{class:'dest',cx:p.x,cy:p.y,r:22,'pointer-events':'none'},marks);}
 });}
 function clear(){if(sel)sel.el.classList.remove('sel');sel=null;marks.textContent='';}
 function go(to){const c=sel,from=c.at;clear();if(window.NardBridge.isNative){window.NardBridge.requestMove(from,to);return;}window.NardBridge.requestMove(from,to);busy=true;const hit=to!=='off'&&stack(to).find(o=>o.color!==c.color),dist=to==='off'?null:Math.abs(to-(from==='bar'?(c.color==='w'?24:-1):from));let i=dice.indexOf(dist);if(i<0)i=dice.indexOf(Math.max(...dice));dice.splice(i,1);c.at=to;list.splice(list.indexOf(c),1);list.push(c);window.Anim.move(c.el,c.p,where(c),()=>{const finish=()=>{list.forEach(place);busy=false;onMove.moved(dice);};if(to==='off')c.el.style.opacity=.75;if(!hit)return finish();hit.at='bar';onMove.toast('hit');window.Anim.move(hit.el,hit.p,where(hit),finish);},hit?'hit':to!=='off'&&stack(to).length>1?'stack':'move');}
 // Left-handed mirrors the points and bear-off tray; the bar stays centred, the dice stay put.
 function setLayout(side){layoutSide=side==='left'?'left':'right';trays.forEach(t=>t.setAttribute('x',trayX()-32));if(game)triangles.forEach((el,i)=>{const x=X(i);el.setAttribute('d',`M${x-G.half} ${G.base[i<12?0:1]}L${x} ${G.tip[i<12?0:1]}L${x+G.half} ${G.base[i<12?0:1]}Z`);});list.forEach(place);clear();}
 // Scale the board and the dice together, limited by whichever side is tighter.
 if(game){const stage=svg.parentNode,wrap=stage.parentNode;new ResizeObserver(()=>{const k=Math.min(wrap.clientWidth/1000,wrap.clientHeight/720);if(k>0){stage.style.width=1000*k+'px';stage.style.height=720*k+'px';}}).observe(wrap);}
 svg.addEventListener('click',clear);reset();return{set,reset,setTurn(t){turn=t;clear();},setDice(d){dice=d.slice();clear();},setLayout};
};