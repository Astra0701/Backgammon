(()=>{
const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s), B=window.NardBridge;
let level='medium', turn='w', mode='local', names={w:'Player one',b:'Player two'}, spin=0, timer, rolling=false, left=[];
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>e.classList.remove('show'),2200);};
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const dice=$$('.die');dice.forEach((d,i)=>{Anim.buildDie(d);Anim.cube(d,i+3,0);});
createBoard($('#heroBoard'));
const board=createBoard($('#board'),{toast,moved(d){showMoves(d);if(!d.length){setTurn(turn==='w'?'b':'w');$('#result').textContent='Roll to continue';}}});
function showMoves(d){left=d.slice();$('#moves').replaceChildren(...d.map(v=>{const s=document.createElement('span');s.textContent=v;return s;}));$('#roll').disabled=!B.isNative&&!!d.length;$('#info').textContent=d.length?d.length+' moves remaining':'';}
function setTurn(t){turn=t;board.setTurn(t);$('#pW').classList.toggle('on',t==='w');$('#pB').classList.toggle('on',t==='b');$('#turn').textContent=names[t]+'’s turn';}
function start(m){
  mode=m;
  names=m==='ai'?{w:'You',b:'AI ('+level+')'}:{w:$('#nameW').value.trim()||'White',b:$('#nameB').value.trim()||'Black'};
  $('#pW span').textContent=names.w;$('#pB span').textContent=names.b;
  board.reset();showMoves([]);rolling=false;$('#result').textContent='Roll to begin';setTurn('w');
  B.startGame(m,m==='ai'?level:'');Nav.go('game');
  const s=B.getGameState();if(s)apply(s);
}
function apply(s){board.set(s);setTurn(s.turn);showMoves(s.dice||[]);if(s.off&&s.bar)$('#info').textContent=`Bar ${s.bar.w} / ${s.bar.b}, off ${s.off.w} / ${s.off.b}`;if(s.off&&s.off.w<15&&s.off.b<15)$('#over').classList.remove('open');}
function roll(v){
  spin+=2;const box=$('#dice');box.classList.remove('rolling','hit');void box.offsetWidth;box.classList.add('rolling');
  dice.forEach((d,i)=>Anim.cube(d,v[i],spin+i));
  setTimeout(()=>{box.classList.replace('rolling','hit');rolling=false;
    $('#result').textContent=v[0]+' and '+v[1];
    if(!B.isNative){const d=v[0]===v[1]?Array(4).fill(v[0]):v.slice();board.setDice(d);showMoves(d);}
  },Anim.reduced()?0:1100);
}
$('#roll').onclick=()=>{
  if(B.isNative)return B.rollDice();
  if(rolling||left.length)return;rolling=true;
   roll([0,0].map(()=>1+Math.random()*6|0));
};
function sound(on){store.set('sound',on?'1':'0');$$('[data-act=sound]').forEach(b=>{b.textContent=on?'Sound on':'Sound off';b.setAttribute('aria-pressed',on);});}
sound(store.get('sound')!=='0');
function status(sel,text,wait){const e=$(sel);e.textContent=text;e.classList.toggle('wait',!!wait);}
const acts={
  settings:()=>Nav.open('settings'),gamemenu:()=>Nav.open('gamemenu'),close:()=>Nav.close(),
  sound:()=>sound(store.get('sound')==='0'),
  motion(){const r=document.body.classList.toggle('reduce');$('[data-act=motion]').textContent='Motion: '+(r?'reduced':'full');},
  restart(){Nav.close();mode==='lan'?B.sendGameAction({type:'restart'}):start(mode);},
  undo(){if(!B.requestUndo())toast('Undo arrives with the game engine');},
  swap(){const a=$('#nameW'),b=$('#nameB');[a.value,b.value]=[b.value,a.value];toast(a.value+' now plays white');},
  create(){if(B.createRoom())return status('#hostStatus','Creating room',true);
    $('#code').textContent=Array.from({length:6},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');
    status('#hostStatus','Demo code, no network. Waiting screen preview',true);},
  async copy(){const c=$('#code').textContent;if(c[0]==='–')return toast('Create a room first');
    try{await navigator.clipboard.writeText(c);toast('Code copied');}
    catch(e){const t=document.createElement('textarea');t.value=c;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();toast(ok?'Code copied':'Copy failed. Code: '+c);}},
  join(){const c=$('#join').value;if(c.length!==6){$('#join').className='bad';return status('#joinStatus','The code needs 6 letters or numbers');}
    if(B.joinRoom(c))status('#joinStatus','Connecting',true);else status('#joinStatus','Code format is valid. Networking is not connected in this demo');}
};
$('#join').oninput=e=>{const i=e.target;i.value=i.value.toUpperCase().replace(/[^A-Z0-9]/g,'');i.className=i.value.length===6?'good':'';};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b){if(e.target.classList.contains('modal'))Nav.close();return;}
  const d=b.dataset;
  if(d.go){if(d.go==='menu')B.sendGameAction({type:'leave'});Nav.go(d.go);}
  if(d.level){level=d.level;$$('.level').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b);});}
  if(d.start)start(d.start);
  if(d.act)acts[d.act]();
});
addEventListener('nard',({detail:d})=>{
  if(d.type==='start'){mode='lan';names={w:'White',b:'Black'};$('#pW span').textContent=names.w;$('#pB span').textContent=names.b;Nav.go('game');}
  if(d.type==='toast')toast(d.text);
  if(d.type==='over'){$('#winner').textContent=names[d.winner]+' wins: '+['','single','gammon','backgammon'][d.points];Nav.open('over');}
  if(d.type==='state')apply(d.state);
  if(d.type==='dice')roll(d.values);
  if(d.type==='room')$('#code').textContent=d.code;
  if(d.type==='status')status(d.target==='host'?'#hostStatus':'#joinStatus',d.text);
});
})();
