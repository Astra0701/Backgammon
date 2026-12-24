(()=>{
const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s), B=window.NardBridge;
const dict={
fa:{
wrongCode:'کد اتاق اشتباه است',roomFull:'اتاق پر است',oldVersion:'نسخهٔ برنامه دو گوشی یکسان نیست',
tagline:'تخته‌نرد کلاسیک، با حال‌وهوای امروزی',vsAi:'بازی با هوش مصنوعی',vsAiDesc:'مقابل رایانه بازی کن',local:'دو نفره روی یک گوشی',localDesc:'دو بازیکن، یک دستگاه',lan:'بازی شبکه محلی',lanDesc:'اتصال به دستگاه دیگر با کد اتاق',settings:'⚙ تنظیمات',back:'‹ بازگشت',chooseOpponent:'سطح حریف را انتخاب کن',easy:'آسان',easyDesc:'برای یادگیری و بازی آرام',medium:'متوسط',mediumDesc:'حریف متعادل و حساب‌شده',hard:'سخت',hardDesc:'حریفی دقیق و چالش‌برانگیز',startMatch:'شروع مسابقه',twoPlayers:'بازی دو نفره',white:'سفید',black:'سیاه',playerOne:'بازیکن اول',playerTwo:'بازیکن دوم',swap:'جابه‌جایی رنگ مهره‌ها',startGame:'شروع بازی',createRoom:'ساخت اتاق',copyCode:'کپی کد',notConnected:'هنوز متصل نشده',joinRoom:'ورود به اتاق',sixChars:'۶ حرف یا عدد',join:'پیوستن',enterHostCode:'کد میزبان را وارد کن',roll:'ریختن تاس',rollToStart:'برای شروع روی تاس بزن',boardLabel:'صفحه تخته‌نرد',gameMenu:'منوی بازی',language:'زبان برنامه',systemLanguage:'مطابق زبان گوشی',done:'انجام شد',settingsHint:'تغییرات به‌صورت خودکار ذخیره می‌شوند.',handedness:'چیدمان تخته',rightHanded:'راست‌دست',leftHanded:'چپ‌دست',resume:'ادامه بازی',restart:'شروع دوباره',leaveGame:'بازگشت به منوی اصلی',playAgain:'بازی دوباره',mainMenu:'منوی اصلی',rotate:'گوشی را افقی نگه دار',motionOn:'کاهش حرکت: روشن',motionOff:'کاهش حرکت: خاموش',soundOn:'صدا: روشن',soundOff:'صدا: خاموش',yourTurn:'نوبت شما',turnOf:'نوبت',movesLeft:'حرکت باقی‌مانده',bar:'روی بار',off:'خارج‌شده',rollResult:'{a} و {b}',otherTurn:'نوبت بازیکن مقابل است',rollFirst:'اول تاس بریز',noDest:'برای این مهره حرکت مجاز وجود ندارد',hit:'مهره حریف به بار برگشت',wins:'برنده شد',single:'تک',gammon:'مارس',backgammon:'مارس بزرگ',codeFirst:'ابتدا اتاق بساز',codeCopied:'کد اتاق کپی شد',copyFailed:'کپی کد انجام نشد',badCode:'کد باید ۶ حرف یا عدد باشد',connecting:'در حال اتصال…',demo:'کد نمایشی؛ اتصال شبکه فعال نیست',createFailed:'ساخت اتاق ناموفق بود',waiting:'در انتظار بازیکن دوم',connected:'متصل شد',disconnected:'ارتباط قطع شد',hostLost:'ارتباط با میزبان برقرار نیست',noMove:'حرکت مجازی وجود ندارد',invalidMove:'حرکت مجاز نیست',exitHint:'برای خروج از برنامه، دکمه خروج را در پیام بعدی تأیید کن'
},
en:{
wrongCode:'Wrong room code',roomFull:'The room is full',oldVersion:'Both phones need the same app version',
tagline:'The classic board game, reimagined',vsAi:'Play vs AI',vsAiDesc:'Play against the computer',local:'Local multiplayer',localDesc:'Two players, one device',lan:'LAN multiplayer',lanDesc:'Join another device by room code',settings:'⚙ Settings',back:'‹ Back',chooseOpponent:'Choose your opponent',easy:'Easy',easyDesc:'Relaxed play for learning',medium:'Medium',mediumDesc:'A balanced, thoughtful opponent',hard:'Hard',hardDesc:'A sharp and challenging opponent',startMatch:'Start match',twoPlayers:'Two players',white:'White',black:'Black',playerOne:'Player one',playerTwo:'Player two',swap:'Swap checker colors',startGame:'Start game',createRoom:'Create room',copyCode:'Copy code',notConnected:'Not connected',joinRoom:'Join room',sixChars:'6 letters or numbers',join:'Join room',enterHostCode:"Enter the host's code",roll:'Roll dice',rollToStart:'Tap the dice to roll',boardLabel:'Backgammon board',gameMenu:'Game menu',language:'App language',systemLanguage:'Follow device language',done:'Done',settingsHint:'Changes are saved automatically.',handedness:'Board layout',rightHanded:'Right-handed',leftHanded:'Left-handed',resume:'Resume',restart:'Restart match',leaveGame:'Return to main menu',playAgain:'Play again',mainMenu:'Main menu',rotate:'Turn your device to landscape',motionOn:'Reduced motion: on',motionOff:'Reduced motion: off',soundOn:'Sound: on',soundOff:'Sound: off',yourTurn:'Your turn',turnOf:"turn",movesLeft:'moves remaining',bar:'Bar',off:'off',rollResult:'{a} and {b}',otherTurn:"It is the other player's turn",rollFirst:'Roll the dice first',noDest:'No legal destinations for this checker',hit:'Opponent checker sent to the bar',wins:'wins',single:'single',gammon:'gammon',backgammon:'backgammon',codeFirst:'Create a room first',codeCopied:'Room code copied',copyFailed:'Could not copy the code',badCode:'The code needs 6 letters or numbers',connecting:'Connecting…',demo:'Demo code; network is unavailable',createFailed:'Could not create the room',waiting:'Waiting for the second player',connected:'Connected',disconnected:'Connection lost',hostLost:'Could not reach the host',noMove:'No legal move is available',invalidMove:'That move is not legal',exitHint:'Press back again to exit'
}};
let lang='en', level='medium', turn='w', mode='local', names={w:'Player one',b:'Player two'}, rollTimer, timer, rolling=false, left=[];
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
function t(k,vars={}){let s=(dict[lang]||dict.en)[k]||dict.en[k]||k;return s.replace(/\{(\w+)\}/g,(_,n)=>vars[n]??'');}
function applyLanguage(){
 const pref=store.get('language')||'auto', device=(navigator.language||'en').toLowerCase();
 lang=pref==='auto'?(device.startsWith('fa')?'fa':'en'):pref;
 document.documentElement.lang=lang;document.documentElement.dir=lang==='fa'?'rtl':'ltr';document.body.classList.toggle('rtl',lang==='fa');
 $$('[data-i18n]').forEach(e=>{const k=e.dataset.i18n;e.textContent=t(k);});
 $$('[data-i18n-placeholder]').forEach(e=>e.placeholder=t(e.dataset.i18nPlaceholder));
 $$('[data-i18n-value]').forEach(e=>e.value=t(e.dataset.i18nValue));
 $$('[data-i18n-aria]').forEach(e=>e.setAttribute('aria-label',t(e.dataset.i18nAria)));
 $('#language').value=pref;
 $('#handedness').value=store.get('handedness')||'right';
 refreshSettings();
 if($('#turn').textContent) setTurn(turn);
 if($('#pW span').textContent){$('#pW span').textContent=names.w;$('#pB span').textContent=names.b;}
}
const toast=k=>{const e=$('#toast');e.textContent=dict[lang][k]?t(k):k;e.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>e.classList.remove('show'),1900);};
const dice=$$('.die');dice.forEach((d,i)=>{Anim.buildDie(d);Anim.cube(d,i+3,false,i);});
createBoard($('#heroBoard'));
const board=createBoard($('#board'),{toast,moved(d){showMoves(d);if(!d.length){setTurn(turn==='w'?'b':'w');$('#result').textContent=t('rollToStart');}}});
function applyHandedness(){const side=store.get('handedness')||'right';document.body.classList.toggle('layout-left',side==='left');document.body.classList.toggle('layout-right',side!=='left');board.setLayout(side);$('#handedness').value=side;}
function showMoves(d){left=d.slice();$('#moves').replaceChildren(...d.map(v=>{const s=document.createElement('span');s.textContent=v;return s;}));$('#roll').disabled=!B.isNative&&!!d.length;$('#info').textContent=d.length?t('movesLeft')+': '+d.length:'';}
function setTurn(v){turn=v;board.setTurn(v);$('#pW').classList.toggle('on',v==='w');$('#pB').classList.toggle('on',v==='b');$('#turn').textContent=names[v]+' — '+t('turnOf');}
function start(m){
 mode=m;names=m==='ai'?{w:lang==='fa'?'شما':'You',b:(lang==='fa'?'هوش مصنوعی':'AI')+' ('+t(level)+')'}:{w:$('#nameW').value.trim()||t('white'),b:$('#nameB').value.trim()||t('black')};
 $('#pW span').textContent=names.w;$('#pB span').textContent=names.b;
 clearTimeout(rollTimer);board.reset();showMoves([]);rolling=false;$('#roll').disabled=false;$('#result').textContent=t('rollToStart');setTurn('w');
 B.startGame(m,m==='ai'?level:'');Nav.go('game');const s=B.getGameState();if(s)apply(s);
}
function apply(s){board.set(s);setTurn(s.turn);showMoves(s.dice||[]);if(s.off&&s.bar)$('#info').textContent=t('bar')+' '+s.bar.w+' / '+s.bar.b+' · '+t('off')+' '+s.off.w+' / '+s.off.b;if(s.off&&s.off.w<15&&s.off.b<15)$('#over').classList.remove('open');}
function roll(v){
 clearTimeout(rollTimer);rolling=true;$('#roll').disabled=true;sfx('dice');
 dice.forEach((d,i)=>Anim.cube(d,v[i],true,i));
 rollTimer=setTimeout(()=>{rolling=false;$('#roll').disabled=false;$('#result').textContent=t('rollResult',{a:v[0],b:v[1]});
 if(!B.isNative){const d=v[0]===v[1]?Array(4).fill(v[0]):v.slice();board.setDice(d);showMoves(d);}},Anim.reduced()?0:1050);
}
// Browser preview only; in the app Kotlin rolls. Rejecting 252-255 keeps 1..6 equally likely.
function die(){const b=new Uint8Array(1);do crypto.getRandomValues(b);while(b[0]>=252);return b[0]%6+1;}
function requestRoll(){if(rolling||left.length)return;if(B.isNative)return B.rollDice();rolling=true;roll([die(),die()]);}
$('#roll').onclick=requestRoll;$('#dice').onclick=requestRoll;
let audio=null;function sfx(kind){if(store.get('sound')==='0')return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const now=audio.currentTime;const tones=kind==='dice'?[180,260,390]:kind==='move'?[240,330]:[420];tones.forEach((hz,i)=>{const o=audio.createOscillator(),g=audio.createGain();o.type=i?'triangle':'sine';o.frequency.setValueAtTime(hz,now+i*.045);o.frequency.exponentialRampToValueAtTime(Math.max(70,hz*.55),now+i*.045+.11);g.gain.setValueAtTime(.0001,now+i*.045);g.gain.exponentialRampToValueAtTime(kind==='dice'?.12:.07,now+i*.045+.012);g.gain.exponentialRampToValueAtTime(.0001,now+i*.045+.15);o.connect(g);g.connect(audio.destination);o.start(now+i*.045);o.stop(now+i*.045+.16);});}catch(e){}}
window.nardSound=sfx;
function refreshSettings(){
 const reduced=store.get('motion')==='1', sound=store.get('sound')!=='0';
 $('#motionSetting').textContent=t(reduced?'motionOn':'motionOff');$('#soundSetting').textContent=t(sound?'soundOn':'soundOff');
}
function status(sel,key,wait){const e=$(sel);e.textContent=t(key);e.classList.toggle('wait',!!wait);}
const acts={
 settings:()=>{refreshSettings();Nav.open('settings');},gamemenu:()=>Nav.open('gamemenu'),close:()=>Nav.close(),
 sound:()=>{store.set('sound',store.get('sound')==='0'?'1':'0');refreshSettings();sfx('tap');},
 motion:()=>{store.set('motion',store.get('motion')==='1'?'0':'1');document.body.classList.toggle('reduce',store.get('motion')==='1');refreshSettings();},
 restart(){Nav.close();mode==='lan'?B.sendGameAction({type:'restart'}):start(mode);},
 swap(){const a=$('#nameW'),b=$('#nameB');[a.value,b.value]=[b.value,a.value];toast(lang==='fa'?'رنگ مهره‌ها جابه‌جا شد':'Checker colors swapped');},
 create(){if(B.createRoom())return status('#hostStatus','connecting',true);$('#code').textContent='––––––';status('#hostStatus','demo',false);},
 async copy(){const c=$('#code').textContent;if(c[0]==='–')return toast('codeFirst');try{await navigator.clipboard.writeText(c);toast('codeCopied');}catch(e){toast('copyFailed');}},
 join(){const c=$('#join').value;if(c.length!==6){$('#join').className='bad';return status('#joinStatus','badCode');}if(B.joinRoom(c))status('#joinStatus','connecting',true);else status('#joinStatus','demo');}
};
$('#language').onchange=e=>{store.set('language',e.target.value);applyLanguage();};
$('#handedness').onchange=e=>{store.set('handedness',e.target.value);applyHandedness();};
$('#join').oninput=e=>{const i=e.target;i.value=i.value.toUpperCase().replace(/[^A-Z0-9]/g,'');i.className=i.value.length===6?'good':'';};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b){if(e.target.classList.contains('modal'))Nav.close();return;}
 const d=b.dataset;
 if(d.go){if(d.go==='menu')B.sendGameAction({type:'leave'});Nav.go(d.go);}
 if(d.level){level=d.level;$$('.level').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b);});}
 if(d.start)start(d.start);if(d.act&&acts[d.act])acts[d.act]();
});
window.handleAndroidBack=()=>{
 const open=$('.modal.open');if(open){Nav.close();return true;}
 const active=$('.screen.active');if(active&&active.id==='game'){Nav.open('gamemenu');return true;}
 if(active&&active.id!=='menu'){if(active.id==='lan')B.sendGameAction({type:'leave'});Nav.go('menu');return true;}
 return false;
};
addEventListener('nard',({detail:d})=>{
 if(d.type==='start'){mode='lan';names={w:t('white'),b:t('black')};$('#pW span').textContent=names.w;$('#pB span').textContent=names.b;Nav.go('game');}
 if(d.type==='toast'){const map={'نوبت شما نیست':'otherTurn','حرکت غیرقانونی':'invalidMove','حرکت ممکنی وجود ندارد':'noMove','ارتباط قطع شد':'disconnected','ارتباط با میزبان برقرار نیست':'hostLost'};toast(map[d.text]||d.text);}
 if(d.type==='over'){$('#winner').textContent=names[d.winner]+' '+t('wins')+': '+t(['','single','gammon','backgammon'][d.points]);Nav.open('over');}
 if(d.type==='state')apply(d.state);if(d.type==='dice')roll(d.values);if(d.type==='room')$('#code').textContent=d.code;
 if(d.type==='status'){const map={'منتظر بازیکن دوم':'waiting','ساخت اتاق ناموفق بود':'createFailed','متصل شد':'connected','اتصال برقرار نیست؛ دوباره تلاش کنید':'hostLost'};status(d.target==='host'?'#hostStatus':'#joinStatus',map[d.text]||d.text);}
});
applyLanguage();applyHandedness();
document.body.classList.toggle('reduce',store.get('motion')==='1');
if(store.get('motion')===null&&matchMedia('(prefers-reduced-motion: reduce)').matches){store.set('motion','1');document.body.classList.add('reduce');}
})();