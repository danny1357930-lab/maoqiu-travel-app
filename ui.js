'use strict';
/* 介面：規劃（看圖選）、行程、收藏。排程交給 Planner，單日沙盤交給 Sandbox，整趟地圖交給 Overview。 */
(()=>{
const $=i=>document.getElementById(i),P=Planner,KEY='maoqiu-travel-v1',PACE=['','悠閒','標準','充實'],MODE={transit:'大眾運輸',car:'租車自駕'};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const I={up:'<path d="m5 15 7-7 7 7"/>',down:'<path d="m5 9 7 7 7-7"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>'},svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
/* ---------- 存檔（只存在這台裝置） ---------- */
let D={form:{baby:false,tags:['kid','food']},flight:{},air:'tpe',budget:0,want:[],fold:false,talk:{},cur:null,saved:[]};
const okTrip=t=>{try{if(!t||!Array.isArray(t.days))return null;const r=P.norm(t.req),days=Array.from({length:r.days},(_,i)=>Object.assign({i,date:P.addDays(r.start,i),ids:[...new Set((t.days[i]&&t.days[i].ids)||[])].filter(x=>SPOTS[x]&&P.regs(r).includes(SPOTS[x].region))},P.dayWin(r,i)));days.forEach((d,i)=>{const m=P.cleanTm(t.days[i]&&t.days[i].tm,d.ids);if(m)d.tm=m;});return{id:t.id||Date.now(),req:r,days,book:Hotels.clean(t.book),places:Places.clean(t.places),notes:Notes.clean(t.notes,k=>Object.prototype.hasOwnProperty.call(SPOTS,k)),skipped:(t.skipped||[]).filter(s=>SPOTS[s.id])};}catch(e){return null;}};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&typeof s==='object')D={form:s.form||D.form,flight:Hotels.clean(s.flight),air:Flights.from(s.air),budget:Hotels.BUDGET[s.budget]?+s.budget:0,want:Near.want(s.want),fold:!!s.fold,talk:Talk.load(s.talk),cur:okTrip(s.cur),saved:(s.saved||[]).map(okTrip).filter(Boolean)};}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D));return true;}catch(e){return false;}};
Notes.sweep([D.cur,...D.saved]);
let drawn='',F=P.norm(D.form),page='',day=-1,at=-1,gl=false;
{const n=new Date(),t=`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}-${String(n.getDate()).padStart(2,'0')}`;if(F.start<t)F.start=P.addDays(t,30);}
let tt=0;const toast=m=>{const e=$('toast');e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),m.length>24?5000:2200);};
const wide=()=>getComputedStyle($('stage')).display!=='none';
/* ---------- 對話框 ---------- */
let back=null;const open=h=>{back=document.activeElement;$('box').innerHTML=h;$('box').scrollTop=0;$('dlg').classList.add('on');const f=$('box').querySelector('button,a,input,select');f&&f.focus({preventScroll:true});};
const shut=()=>{$('box').onclick=$('box').oninput=null;$('dlg').classList.remove('on');back&&back.isConnected&&back.focus({preventScroll:true});};
$('dlg').addEventListener('click',e=>{if(e.target===$('dlg')||e.target.closest('[data-shut]'))shut();});addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('big').hidden)return $('big').click();shut();});
/* 選項清單：one 選了就關，many 可以選好幾個 */
const opts=(L,on)=>`<div class="pick">${L.map(([k,n,s])=>`<button data-k="${k}" aria-pressed="${on(k)}"><b>${n}</b>${s?`<small>${s}</small>`:''}<em>${on(k)?'已選':''}</em></button>`).join('')}</div>`;
const one=(t,L,cur,f)=>{open(`<h2>${t}</h2>${opts(L,k=>String(k)===String(cur))}`);$('box').querySelector('.pick').onclick=e=>{const b=e.target.closest('button');if(b){f(b.dataset.k);shut();}};};
const many=(t,L,has,f)=>{const y=$('box').scrollTop;open(`<h2>${t}</h2>${opts(L,has)}<button class="big" data-shut>選好了</button>`);$('box').scrollTop=y;$('box').querySelector('.pick').onclick=e=>{const b=e.target.closest('button');if(b){f(b.dataset.k);many(t,L,has,f);}};};
/* ---------- 規劃：看圖選 ---------- */
const setF=o=>{F=P.norm(Object.assign({},F,o));D.form=F;save();form();};
/* 一格選項：圖在上、字在下，選到的變紅並畫粗線 */
const tile=(w,k,on,art,n,sm='')=>`<button class="ti" data-w="${w}" data-k="${k}" aria-pressed="${!!on}">${art}<b>${n}</b>${sm?`<small>${sm}</small>`:''}</button>`,sect=(h,sub,cls,body)=>`<section><h2>${h}${sub?`<small>${sub}</small>`:''}</h2><div class="ts ${cls}">${body}</div></section>`;
/* 換城市每晚住哪，例：仙台兩晚、盛岡一晚 */
const stops=r=>'依序住'+P.stays(r).map(s=>`${s.n}${s.nights>1?P.kDays({days:s.nights+1}).split('天')[1].replace('夜','晚'):''}`).join('、')+'。每天順路玩，再到下一站。';
const snowy=r=>{const G=P.regs(r);return r.mode==='car'&&(G.includes('tohoku')||G.includes('hokkaido')||G.includes('chubu'))&&(r.start.slice(5)>='11-10'||r.start.slice(5)<='04-15')?'冬天路面會結冰，租車要確認有雪胎（スタッドレスタイヤ）。'+(G.includes('tohoku')?'八甲田、十和田湖附近的山路大約 11 月中到 4 月下旬會封閉，這段期間不排奧入瀨和十和田湖。':''):'';};
/* 直排標題：字多就縮小 */
const fitT=(s,px)=>[...s].length>4?` style="font-size:${Math.floor(px*4/[...s].length)}px"`:'';
let side='from';
/* 安裝版才有的功能：安裝、傳給朋友 */
const SHELL=typeof AppShell!=='undefined'?AppShell:null;
const dates=()=>`${P.dLabel(F.start)} 到 ${P.dLabel(P.addDays(F.start,F.days-1))}`;
function form(){
  const at=CITIES[F[side]],R=REGIONS[at.r],m=P.multi(F),A=P.airOf(F.from).n,B=P.airOf(F.to).n,adv=P.adviceText(F),y=$('plan').scrollTop,f=document.activeElement,fk=f&&$('plan').contains(f)&&f.dataset.w?`[data-w="${f.dataset.w}"]${f.dataset.k!=null?`[data-k="${f.dataset.k}"]`:''}`:'';
  $('plan').innerHTML=`<div class="in"><div class="hero">${Cover.scene(F.region)}<div class="ht"><h1${fitT(P.mark(F),44)}>${P.mark(F)}</h1><p>${P.kDays(F)}</p></div></div>
  <section><h2>從哪裡玩到哪裡<small>只玩一個城市，兩邊選一樣</small></h2><div class="ab">${[['from','從'],['to','到']].map(([k,n])=>`<button data-w="side" data-k="${k}" aria-pressed="${side===k}"><small>${n}</small><b>${CITIES[F[k]].n}</b></button>`).join('<i aria-hidden="true">→</i>')}</div></section>
  <div class="rs">${Object.entries(REGIONS).map(([k,r])=>tile('region',k,k===at.r,Cover.scene(k,1),r.n)).join('')}</div><div class="cs">${Object.entries(CITIES).filter(([,c])=>c.r===at.r).sort((a,b)=>b[1].w-a[1].w).map(([k,c])=>`<button data-w="city" data-k="${k}" aria-pressed="${F[side]===k}">${c.n}</button>`).join('')}</div>
  <p class="rd">${m?`飛到${A}，從${F.back?A:B}回家。${P.stays(F).length?stops(F):''}`:R.d}</p>
  ${sect('玩幾天',P.kDays(F),'c5 c7',Array.from({length:P.MAX},(_,i)=>i+1).map(n=>{const no=P.advice(Object.assign({},F,{days:n})).why.length;return`<button class="ti nu${no?' nr':''}" data-w="days" data-k="${n}" aria-pressed="${F.days===n}" aria-label="${n} 天${no?'，不建議':''}"><b${n>10?' class="l2"':''}>${P.kan(n)}</b><small>${no?'不建議':'　'}</small></button>`;}).join(''))}${adv?`<p class="warn" id="adv">${adv}${P.advice(F).why.length?'還是可以排。':''}</p>`:''}
  <section><h2>哪一天出發<small id="dts">${dates()}</small></h2><input type="date" id="start" aria-label="出發日期" value="${F.start}"></section>
  ${m?A===B?'':sect('從哪裡回家','','c2',tile('back',0,!F.back,'',`${B}直接回家`)+tile('back',1,F.back,'',`回${CITIES[F.from].n}再回家`)):CITIES[F.from].b.length>1?sect('住在哪附近','','c3',CITIES[F.from].b.map(i=>tile('base',i,i===F.base,'',REGIONS[F.region].base[i][0])).join('')):''}
  ${sect('誰一起去','可以多選','c3',`<div class="ti fx">${Cover.icon('adult')}<b>大人</b></div>`+tile('who','baby',F.baby,Cover.icon('baby'),'小小孩')+tile('who','elder',F.elder,Cover.icon('elder'),'長輩'))}
  ${sect('步調','一天大約幾個景點','c3',[1,2,3].map(n=>tile('pace',n,F.pace===n,Cover.pace(n),PACE[n],['','3 個','4 個','5 個以上'][n])).join(''))}
  ${sect('喜歡什麼','可以多選','c4',Object.entries(TAGS).map(([k,n])=>tile('tags',k,F.tags.includes(k),Cover.icon(k),n)).join(''))}
  ${sect('怎麼移動','','c2',Object.entries(MODE).map(([k,n])=>tile('mode',k,F.mode===k,Cover.icon(k),n)).join(''))}
  <div class="more"><button data-w="time"><span>航班比價</span><b>去 ${esc(D.flight.out||'')} ${F.arrive} 抵達<br>回 ${esc(D.flight.back||'')} ${F.leave} 起飛</b></button><button data-w="budget"><span>飯店預算</span><b>${D.budget?'每晚 '+Hotels.BUDGET[D.budget][0]:'不限'}</b></button><button data-w="must"><span>一定要去</span><b>${F.must.length?F.must.map(i=>SPOTS[i].n).join('、'):'沒有，都可以'}</b></button><button data-w="ban"><span>不想去</span><b>${[...F.skip.map(k=>CITIES[k].n),...F.ban.map(i=>SPOTS[i].n)].join('、')||'沒有'}</b></button>${SHELL&&!SHELL.alone()?'<button data-w="install"><span>安裝成 App</span><b>加到手機主畫面</b></button>':''}</div>
  <div class="go"><button class="big" id="go">排出行程</button></div></div>`;$('plan').scrollTop=y;if(fk){const e=$('plan').querySelector(fk);e&&e.focus({preventScroll:true});}
}
/* 日期不重畫整頁，手機的日期轉盤才不會被關掉 */
$('plan').addEventListener('change',e=>{if(e.target.id!=='start'||!e.target.value)return;F=P.norm(Object.assign({},F,{start:e.target.value}));D.form=F;save();$('dts').textContent=dates();});
const SET={
  side(k){side=k;form();},region(k){if(k!==CITIES[F[side]].r)SET.city(Object.keys(CITIES).filter(c=>CITIES[c].r===k).sort((a,b)=>CITIES[b].w-CITIES[a].w)[0]);},
  /* 改出發城市時，原本兩邊一樣就一起改 */
  city(k){if(k===F[side])return;const o={[side]:k};if(side==='from'&&F.from===F.to)o.to=k;if(side==='from')D.flight={};const a=o.from||F.from,b=o.to||F.to;setF(Object.assign(o,{base:CITIES[a].b[0],mode:P.modeOf(a,b)}));cover();},back:k=>setF({back:!!+k}),
  days:k=>setF({days:+k}),base:k=>setF({base:+k}),pace:k=>setF({pace:+k}),mode:k=>setF({mode:k}),who:k=>setF({[k]:!F[k]}),tags:k=>setF({tags:F.tags.includes(k)?F.tags.filter(x=>x!==k):[...F.tags,k]})
};
/* 比機票：從哪裡飛記在這台裝置；價格要到比價網看 */
const setAir=k=>{D.air=Flights.from(k);save();};
const fares=r=>{const L=Flights.legs(r,D.air),day=l=>P.dLabel(l.d1)+(l.d2?` 到 ${P.dLabel(l.d2)}`:'');return`<p class="tip" style="margin-bottom:0">從哪裡飛</p><div class="bud b4">${Object.entries(Flights.FROMS).map(([k,n])=>`<button data-fr="${k}" aria-pressed="${k===D.air}">${n}</button>`).join('')}</div>${L.map(l=>`<div class="pl"><div class="lf"><b class="ft">${l.t}　${l.n}</b><p class="note">${day(l)}</p></div><div class="rt2"><a class="u" target="_blank" rel="noopener" href="${esc(Flights.google(l))}" aria-label="${l.t}，用 Google 航班比價">Google 航班</a><a class="u" target="_blank" rel="noopener" href="${esc(Flights.sky(l))}" aria-label="${l.t}，用 Skyscanner 比價">Skyscanner</a></div></div>`).join('')}<p class="note" style="margin-top:10px">日期和機場會自動帶過去，價格是一位大人。廉價航空的行李通常要另外加錢${r.baby?'，小小孩要在網站上加人數':''}。${L.length>1?'去回程的機場不同，所以分開查。傳統航空買單程常常比較貴，可以在網站上改用「多個城市」再比一次。':''}</p>`;};
const ASK={
  budget:()=>one('飯店每晚預算',Hotels.BUDGET.map((b,i)=>[i,b[0],i?'兩人一間，台幣':'']),D.budget,k=>{D.budget=+k;save();form();}),
  time(){open('<h2>航班</h2><div id="fa">'+fares(F)+'</div><p class="tip" style="margin-top:26px">選好了填這裡</p><p class="note">班號還不知道可以先空著，時間會影響第一天和最後一天的行程。</p><div class="two"><label class="f">去程航班<input id="fout" maxlength="40" autocomplete="off" placeholder="例如：CI156"></label><label class="f">抵達日本時間<input type="time" id="arrive"></label></div><div class="two"><label class="f">回程航班<input id="fback" maxlength="40" autocomplete="off" placeholder="例如：CI157"></label><label class="f">起飛時間<input type="time" id="leave"></label></div><button class="big" data-shut>填好了</button>');$('fa').onclick=e=>{const b=e.target.closest('[data-fr]');if(b){setAir(b.dataset.fr);$('fa').innerHTML=fares(F);$('fa').querySelector('[aria-pressed=true]').focus({preventScroll:true});}};for(const[k,i]of[['out','fout'],['back','fback']]){$(i).value=D.flight[k]||'';$(i).oninput=e=>{D.flight=Hotels.clean(Object.assign({},D.flight,{[k]:e.target.value}));save();form();};}for(const k of['arrive','leave']){$(k).value=F[k];$(k).onchange=e=>{if(e.target.value)setF({[k]:e.target.value});};}},
  async install(){if(await SHELL.install())return form();open(`<h2>加到主畫面</h2><p class="note">加好後會有圖示，打開是全螢幕，沒網路也看得到收藏的行程。</p><ol class="stp">${SHELL.steps().map(s=>`<li>${s}</li>`).join('')}</ol><button class="big" data-shut>知道了</button>`);},
  must:()=>choose('must'),ban:()=>choose('ban')
};
/* 一定要去、不想去：同一個清單，選了一邊就從另一邊拿掉 */
function choose(kind){
  const no=kind==='ban',other=no?'must':'ban',all=Object.values(SPOTS).filter(s=>P.regs(F).includes(s.region)).sort((a,b)=>b.score-a.score),C=no?[...new Set([...F.skip,...P.passing(F)])]:[],hit=(q,t)=>!q||t.toLowerCase().includes(q);
  open(`<h2>${no?'不想去哪些地方':'一定要去'}</h2>${no?'<p class="note" style="padding-bottom:8px">選了就不會排進行程，也不會推薦。</p>':''}<input type="search" id="q" placeholder="找景點，例如：水族館" aria-label="找景點"><div class="pick" id="pk"></div><button class="big" data-shut>選好了</button>`);
  const it=(k,v,on,n,d)=>`<button data-${k}="${v}" aria-pressed="${on}"><b>${n}</b><small>${d}</small><em>${on?no?'不去':'已選':''}</em></button>`;
  const draw=()=>{const q=$('q').value.trim().toLowerCase(),c=C.filter(k=>hit(q,CITIES[k].n)),l=all.filter(s=>hit(q,s.n+s.jp+s.area+s.tags.map(t=>TAGS[t]).join('')));
    $('pk').innerHTML=(c.length?`<p class="pt">整個城市</p>${c.map(k=>it('c',k,F.skip.includes(k),CITIES[k].n,`不在${CITIES[k].n}過夜，也不去附近的景點`)).join('')}<p class="pt">景點</p>`:'')+l.map(s=>it('i',s.id,F[kind].includes(s.id),s.n,`${s.area}，${s.tags.map(t=>TAGS[t]).join('、')}${F[other].includes(s.id)?no?'。原本選了一定要去':'。原本選了不想去':''}`)).join('')||'<p class="note">找不到，換個字試試。</p>';};
  $('q').oninput=draw;$('pk').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=b.dataset.i,k=b.dataset.c,y=$('box').scrollTop,flip=(L,x)=>L.includes(x)?L.filter(z=>z!==x):[...L,x];
    if(k){const skip=flip(F.skip,k);setF({skip,must:F.must.filter(x=>!skip.includes(P.home(SPOTS[x])))});}else{const o={[kind]:flip(F[kind],i),[other]:F[other].filter(x=>x!==i)};if(!no&&o.must.includes(i))o.skip=F.skip.filter(z=>z!==P.home(SPOTS[i]));setF(o);}
    draw();$('box').scrollTop=y;};draw();
}
$('plan').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='go'){const o=D.cur&&D.cur.req.from===F.from&&D.cur.req.start===F.start?D.cur:{};D.cur=Object.assign(P.plan(F),{id:Date.now(),book:Hotels.clean(Object.assign({},o.book,{out:D.flight.out,back:D.flight.back})),places:Places.clean(o.places),notes:o.notes||{}});day=-1;save();return go('trip');}if(b.dataset.k!=null)return SET[b.dataset.w](b.dataset.k);ASK[b.dataset.w]();back=null;};
/* 寬螢幕左邊：這個地區的代表景點 */
function cover(){
  if(!wide())return;const L=[];for(const s of Object.values(SPOTS).filter(s=>P.regs(F).includes(s.region)).sort((a,b)=>b.score-a.score))if(L.length<9&&!L.some(x=>P.kmOf(x,s)<6))L.push(s);
  title(P.mark(F),'');Overview.render(P.geo(F),[...P.stays(F).filter(s=>!s.k.endsWith('2')).map(s=>({id:'hotel',n:s.n,day:-1,no:0,lat:s.lat,lon:s.lon})),...L.map(s=>({id:s.id,n:s.n,day:-1,no:0,lat:s.lat,lon:s.lon}))],$('vt').offsetWidth+30,$('vt').offsetHeight+6);
}
const title=(a,b)=>{$('vt').hidden=false;$('vt').children[0].textContent=a;$('vt').children[0].style.fontSize=[...a].length>4?`${(4/[...a].length*(wide()&&innerHeight>480&&innerWidth>860?60:34)).toFixed(1)}px`:'';$('vt').children[1].textContent=b;};
/* ---------- 景點說明 ---------- */
const hours=o=>`${P.hm(o.o)}–${o.c>=1440?'24:00':P.hm(o.c)}`,CART=['推車好走','有階梯或坡，推車要繞路','不適合推車'];
const offText=s=>{const L=[];if(s.off.length)L.push(`星期${s.off.map(w=>P.WD[w]).join('、')}`);if(s.nth)L.push(`每月第 ${s.nth[1].join('、')} 個星期${P.WD[s.nth[0]]}`);if(s.offM)L.push(`${Object.keys(s.offM).join('、')} 月的星期${P.WD[Object.values(s.offM)[0][0]]}`);if(s.iced)L.push(`${s.iced.map(d=>`${+d.slice(0,2)}/${+d.slice(3)}`).join(' 到 ')}（${s.why}）`);if(s.ny)L.push(s.ny.map(d=>`${+d.slice(0,2)}/${+d.slice(3)}`).join(' 到 '));for(const[a,b]of s.shut||[])L.push(`${a.replace(/-/g,'/')} 到 ${b.slice(5).replace('-','/')}`);return L.join('；')||'沒有固定公休';};
function detail(id,date){
  const s=SPOTS[id],o=P.openOn(s,date||F.start),q=encodeURIComponent(s.jp);
  open(`<h2>${s.n}</h2><p class="tip">${s.tip}</p>${(g=>g?`<h3 class="pt">看什麼</h3><p class="gt">${g.see}</p><h3 class="pt">小知識</h3><p class="gt">${g.know}</p>`:'')(Guide.of(id))}<dl><dt>日文</dt><dd lang="ja">${s.jp}</dd><dt>區域</dt><dd>${s.area}</dd><dt>${date?'這天':'時間'}</dt><dd>${o.open?hours(o):o.why}</dd><dt>公休</dt><dd>${offText(s)}</dd><dt>停留</dt><dd>約 ${s.stay>=300?'一整天':s.stay+' 分鐘'}</dd><dt>推車</dt><dd>${CART[s.cart]}</dd><dt>美食</dt><dd>${Eats.near(id,date).map(x=>x.n).join('、')}</dd></dl>
  <div class="lk"><a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">Google 地圖</a><a href="https://www.google.com/search?q=${q}%20%E5%96%B6%E6%A5%AD%E6%99%82%E9%96%93%20%E4%BC%91%E6%A5%AD%E6%97%A5" target="_blank" rel="noopener">查最新時間</a></div>
  <p class="note">${s.v?`開放資訊 ${CHECKED.replace(/-/g,'/')} 上網查證過，仍可能臨時變動。`:'開放時間是一般資訊，還沒逐一查證，去之前請先確認。'}</p><button class="big c" data-shut>關閉</button>`);
}
/* ---------- 行程 ---------- */
const mapLink=(a,b,by)=>`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(a)}&destination=${encodeURIComponent(b)}&travelmode=${{walk:'walking',car:'driving',transit:'transit',rail:'transit',fly:'transit',ship:'transit'}[by]}`;
/* 圖的部分：規劃和總覽用線條地圖，單日用沙盤 */
function view(){
  const tr=page==='trip'&&!!D.cur,one=tr&&day>=0;document.body.classList.toggle('none',!tr);
  $('omap').hidden=$('zb').hidden=one;$('vt').hidden=one;$('gl').style.visibility=$('tags').style.visibility=$('clk').style.visibility=$('north').style.visibility=one&&gl?'':'hidden';$('nogl').hidden=gl||!one;$('bplay').hidden=!one||!gl;$('breset').hidden=one&&!gl;Sandbox.run(one);
}
/* 好評、差評和評論時間 */
const today=()=>{const n=new Date();return`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}-${String(n.getDate()).padStart(2,'0')}`;};
const talkHtml=t=>t?`<p class="tk"><b>好評</b>${esc(t.g)}</p><p class="tk bad"><b>差評</b>${esc(t.b)}</p><p class="tt">${esc(Talk.when(t,today()))}${Array.isArray(t.src)?`，來自 ${t.src.map(s=>`<a target="_blank" rel="noopener" href="${esc(s.url)}">${esc(s.title)}</a>`).join('、')}`:''}</p>`:'';
/* 更新評論：線上版請 Claude 上網查三個月內的評論。用看的人自己的帳號；沒登入或不能搜尋就不顯示按鈕 */
let asker=null;const busy=new Set();
(async()=>{try{const f=window.claude&&claude.use&&await claude.use('sample');if(f&&(await f.limits()).webSearch){asker=f;document.body.classList.add('can-ask');}}catch(e){}})();
document.addEventListener('click',async e=>{
  const b=e.target.closest&&e.target.closest('[data-rv]');if(!b)return;e.stopPropagation();const k=b.dataset.rv,all=(q,f)=>document.querySelectorAll(q).forEach(x=>f(x)),mine=f=>all('[data-rv]',x=>x.dataset.rv===k&&f(x));if(!asker||busy.has(k))return;
  busy.add(k);mine(x=>{x.disabled=true;x.textContent='查詢中，約需一分鐘';});const c=new AbortController(),tm=setTimeout(()=>c.abort(),15e4);
  try{const t=Talk.check(await asker.json(Talk.prompt(k,b.dataset.kind,today()),{webSearch:true,cache:false,signal:c.signal}),today());
    if(t){D.talk[k]=t;save();all('[data-tk]',x=>{if(x.dataset.tk===k)x.innerHTML=talkHtml(t);});toast('評論更新好了');}else toast('找不到三個月內、有標時間的評論');}
  catch(x){const q=x&&x.code;if(q==='not_granted'){asker=null;document.body.classList.remove('can-ask');}toast(q==='rate_limited'?'用量到了，請晚一點再試':q==='not_granted'?'沒有允許使用 Claude，不能更新':'這次沒查到，請再試一次');}
  finally{clearTimeout(tm);busy.delete(k);mine(x=>{x.disabled=false;x.textContent='更新評論';});}
},true);
const STARS='星號是 Tabelog 評分，滿分 5，3.5 以上就算高。2026 年 12 月查，會變動。';
const shopText=x=>`${x.a}${x.jp&&!x.v?'（還沒查證）':''}`;
function eats(t){ // 「吃與買」：選好的店，每天經過的地方有哪些店可選，再列伴手禮
  const G=Eats.gifts(t),my=Shops.foods(t);
  return`<h2 class="sec">想吃的店</h2>${my.map(x=>{const d=Shops.dayOf(t,x);return placeRow({n:x.n,st:Shops.star(x),a:`${d<0?'還沒排到哪一天':`第${P.kan(d+1)}天${x.m||(Shops.kind(x)==='s'?'點心':'')}`}${x.a?'，'+x.a:''}`,u:x.u},`<button class="u" data-mv="${esc(x.u)}" aria-label="改${esc(x.n)}的日期">換一天</button><button class="u" data-dp="${esc(x.u)}" aria-label="拿掉${esc(x.n)}">拿掉</button>`,'');}).join('')||'<p class="note" style="padding-top:12px">還沒有選。從下面點「想吃」，就會排進當天的時間表，也會標在地圖上。</p>'}<div class="act"><button class="u" data-a="own">自己加一間</button><button class="u" data-a="import">從 Google 地圖帶進來</button></div>
  <h2 class="sec">一路吃什麼</h2><p class="note" style="padding-top:10px">${STARS}</p>${t.days.filter(d=>d.ids.length).map(d=>`<div class="eat"><small><b>第${P.kan(d.i+1)}天</b>${[...new Set(d.ids.map(i=>SPOTS[i].area))].join('、')}</small>${[['正餐','m'],['點心','s']].map(([n,k])=>{const A=Eats.day(d.ids,d.date,k),B=Shops.of(d.ids).filter(x=>(Shops.kind(x)==='s')===(k==='s'));return A.length||B.length?`<h3 class="kd">${n}</h3>${A.length?`<p class="dish">名物：${A.map(x=>`<a target="_blank" rel="noopener" href="${esc(Places.find(x.jp+' '+x.area))}">${x.n}</a>`).join('、')}</p>`:''}${B.map(x=>shopRow(t,x)).join('')}`:'';}).join('')}</div>`).join('')||'<p class="note">還沒有排景點。</p>'}
  <h2 class="sec">帶什麼回家</h2>${G.map(x=>`<div class="it gf"><b>${x.g.n}${Eats.tags(x.g).map(k=>`<i>${k}</i>`).join('')}</b><p>${x.g.jp}。${x.g.d}。在${x.g.buy}買</p><em style="text-decoration:none">${x.day<0?'回程買':`第${P.kan(x.day+1)}天買`}</em></div>`).join('')}
  <div class="home"><b>帶回台灣要注意</b>${HOME_NOTE}</div><p class="note" style="margin-top:12px">好評、差評是整理網友評論的重點，不是每間都有，下面寫的是評論的月份。標「還沒查證」的去之前先看地圖有沒有開。伴手禮的保存期限看包裝。入境規定 2026/12/23 查證。</p>`;
}
/* ---------- 航班和飯店 ---------- */
const filled=t=>Object.keys(t.book||{}).length>0;
function stay(t){ // 「住與行」：航班、飯店、租車
  const b=t.book||{},r=t.req,no='<span class="no">還沒填</span>',v=k=>b[k]?esc(b[k]):no;
  return`<h2 class="sec">航班和飯店</h2><dl class="bk2"><dt>去程航班</dt><dd>${v('out')}<br>${P.dLabel(r.start)} ${r.arrive} 抵達</dd><dt>回程航班</dt><dd>${v('back')}<br>${P.dLabel(P.addDays(r.start,r.days-1))} ${r.leave} 起飛</dd>${Hotels.fields(r).slice(2,-1).map(([k,n])=>`<dt>${k==='hotel'?'飯店':n}</dt><dd>${v(k)}</dd>`).join('')}<dt>代號</dt><dd>${v('code')}</dd></dl><button class="big" data-a="book">${filled(t)?'修改':'填航班和飯店'}</button>
  <h2 class="sec">比機票</h2>${fares(r)}
  <h2 class="sec">飯店</h2>${mine(t,'hotel')}<p class="tip" style="margin-bottom:0">每晚預算</p><div class="bud">${Hotels.BUDGET.map((b,i)=>`<button data-bg="${i}" aria-pressed="${i===D.budget}">${b[0]}</button>`).join('')}</div><p class="tip" style="margin-bottom:0">走路 ${Near.OK} 分鐘內要有（可以選好幾個）</p><div class="bud b3">${Near.KINDS.map(([k,n])=>`<button data-nw="${k}" aria-pressed="${D.want.includes(k)}">${n}</button>`).join('')}</div>${P.stays(r).map((z,j,A)=>`${A.length>1?`<h3 class="st">${z.n}<small>${P.dLabel(P.addDays(r.start,z.day))}入住，${`住${z.nights===2?'兩':P.kan(z.nights)}晚`}</small></h3>`:''}${placeRow({n:D.budget?`${Hotels.BUDGET[D.budget][0]}的飯店`:'所有價位的飯店',a:`${z.n}附近，${span(r,z)}`,u:Hotels.book(r,D.budget,z)},'','看房價')}${link('看附近所有飯店',`${z.n}，Google 地圖。日期要在地圖裡自己改成 ${span(r,z)}`,Places.near('ホテル',z))}${byNear(Hotels.list(r,z)).map(([h,i,cut])=>(cut?`<p class="note" style="padding-top:12px">${cut}</p>`:'')+placeRow({n:h.n,nr:nearLine(h.jp),a:`${h.jp}。${h.w}。${h.d}${h.q?'（還沒查證）':''}`,u:Hotels.price(r,z,h.jp),hv:`${j},${i}`,tk:Hotels.talk(h),key:h.jp,kind:'飯店',rv:Hotels.talk(h)&&[`看 ${Hotels.talk(h).src} 評論${Hotels.talk(h).sc?`（${Hotels.talk(h).sc}）`:''}`,Hotels.talk(h).u]},b[z.k]===h.jp?'<span class="on">已選</span>':`<button class="u" data-ht="${i}" data-st="${j}" aria-label="選${h.n}">選這間</button>`,'看房價')).join('')}`).join('')}
  <h2 class="sec">租車</h2>${r.mode==='car'&&P.multi(r)&&(r.back||P.airOf(r.from).s!==P.airOf(r.to).s)?`<p class="note" style="padding-top:10px">${r.back?'開回同一個機場還車，不用付甲地乙還的費用。':`在${P.airOf(r.from).n}租、${P.airOf(r.to).n}還。甲地租乙地還要另外加錢，各家不同，下單前先看清楚總價。`}</p>`:''}${snowy(r)?`<p class="note" style="padding-top:10px">${snowy(r)}</p>`:''}${mine(t,'car')}${Rent.sites(r).map(x=>placeRow({n:x.n,a:x.d,u:x.u},'','去比價')).join('')}${Rent.list(r).map((x,i)=>i&&(t.places||[]).some(p=>p.u===x.u)?'':placeRow({n:x.n,a:`${x.jp}。${x.d}`,u:x.u},i?`<button class="u" data-rc="${i}" aria-label="選${x.n}">選這家</button>`:'')).join('')}
  <p class="note" style="margin-top:12px">房價用兩位大人一間房查，帶小孩請在訂房網站上改人數。上面列的推薦飯店沒有依預算篩選，因為房價每天不同。走路時間是估的，店家資料 © OpenStreetMap 貢獻者。飯店資訊 2026/12/23 查證，房型和價格以 Google 地圖和飯店為準。在日本租車，台灣駕照要先辦好日文譯本，小小孩要預約兒童座椅。</p>`;
}
/* 店家列：左邊點下去開 Google 地圖，右邊放按鈕 */
/* 附近的超商、超市、藥妝店：列表一行字，點飯店再看是哪一家 */
const nearLine=n=>{const q=Near.of(n);return`<p class="nrl${q?'':' no'}">${q?`走路：${Near.text(q)}`:'附近的店：飯店位置還沒確認，請看地圖'}</p>`;};
const nearList=n=>{const q=Near.of(n);return q?`<div class="nrs">${Near.KINDS.map(([k,m])=>{const a=Near.mins(q,k);return`<a target="_blank" rel="noopener" href="${esc(Near.link(n,k))}"><b>${m} <span>${a?esc(Near.zh(q[k][0])):''}</span></b><em${a?'':' class="no"'}>${a?`走路約 ${a} 分`:'附近沒查到'}</em></a>`;}).join('')}</div><p class="note" style="padding-top:8px">${q.g?'這間飯店的位置只抓到附近，時間會有誤差。':''}${Near.TIP}</p>`:`<div class="nrs">${Near.KINDS.map(([k,m])=>`<a target="_blank" rel="noopener" href="${esc(Near.link(n,k))}"><b>${m}</b><em class="no">到地圖上找</em></a>`).join('')}</div>`;};
/* 選了條件：符合的排前面，其他的留在下面並說明原因 */
const byNear=L=>{const A=L.map((h,i)=>[h,i]);if(!D.want.length)return A;const f=x=>{const q=Near.of(x[0].jp);return!!q&&Near.okay(q,D.want);},Y=A.filter(f),O=A.filter(x=>!f(x));if(O.length)O[0]=[...O[0],Y.length?`下面${O.length>1?'這幾':'這'}間超過 ${Near.OK} 分鐘，或地圖上查不到`:`這裡沒有完全符合的，走路時間寫在每間下面`];return[...Y,...O];};
/* 自己帶進來的飯店：有網路就現查，查到再補上去 */
const asked=new Set(),miss=new Set();
function askNear(t){if(typeof fetch!=='function')return;const Z=P.stays(t.req);for(const x of Places.of(t,'hotel')){if(Near.of(x.n)||asked.has(x.n))continue;asked.add(x.n);(async()=>{const a=Places.at(x.u);let q=null;for(const z of a?[null]:Z){q=await Near.find(x.n,a,z).catch(()=>null);if(q)break;}if(!q)miss.add(x.n);for(const e of document.querySelectorAll('[data-nr]'))if(e.dataset.nr===x.n)e.innerHTML=q?nearLine(x.n):'<p class="nrl no">附近的店：查不到，請看地圖</p>';})();}}
const shopRow=(t,x,btn)=>placeRow({n:x.n,a:`${x.jp}。${shopText(x)}`,u:Shops.url(x),st:Shops.star(x),tk:Shops.talk(x),key:x.jp,kind:'餐廳',rv:x.t&&[`看 Tabelog 的 ${x.c.toLocaleString('en')} 則評論`,Shops.page(x)]},btn||`<button class="u" data-sh="${SHOPS.indexOf(x)}" aria-pressed="${Shops.has(t,x)}"${Shops.has(t,x)?' style="color:var(--red);font-weight:700"':''}>${Shops.has(t,x)?'已選':'想吃'}</button>`);
const placeRow=(x,r='',go='看地圖')=>`<div class="pl"><div class="lf">${x.hv?`<button class="it" data-hv="${x.hv}">`:`<a class="it" target="_blank" rel="noopener" href="${esc(x.u)}">`}<b>${esc(x.n)}${x.st?`<span class="star">${esc(x.st)}</span>`:''}</b><p>${esc(x.a)}</p>${x.nr||''}${x.hv?'</button>':'</a>'}${x.key?`<div data-tk="${esc(x.key)}">${talkHtml(D.talk[x.key]||x.tk)}</div>`:''}${x.rv||x.key?`<div class="rvs">${x.rv?`<a class="rv" target="_blank" rel="noopener" href="${esc(x.rv[1])}">${esc(x.rv[0])}</a>`:''}${x.key?`<button class="rv up" data-rv="${esc(x.key)}" data-kind="${x.kind}">更新評論</button>`:''}</div>`:''}</div><div class="rt2">${go?`<a class="u" target="_blank" rel="noopener" href="${esc(x.u)}" aria-label="${go}：${esc(x.n)}">${go}</a>`:''}${r}</div></div>`,link=(n,a,u)=>placeRow({n,a,u});
/* 從 Google 地圖帶進來的店 */
const mine=(t,k)=>{const L=Places.of(t,k),on=new Set(Hotels.chosen(t).map(x=>x.n));return`<div class="add"><span>在 Google 地圖存好的${Places.KIND[k]}</span><button class="u" data-a="import">帶進來</button></div>${L.map(x=>placeRow(k==='hotel'?Object.assign({},x,{nr:`<span data-nr="${esc(x.n)}">${Near.of(x.n)?nearLine(x.n):miss.has(x.n)?'<p class="nrl no">附近的店：查不到，請看地圖</p>':'<p class="nrl no">附近的店：查詢中</p>'}</span>`}):x,`${k==='hotel'?on.has(x.n)?'<span class="on">已選</span>':`<button class="u" data-pk="${esc(x.u)}">選這間</button>`:''}<button class="u" data-dp="${esc(x.u)}" aria-label="拿掉${esc(x.n)}">拿掉</button>`)).join('')}`;};
/* 收藏過的同一趟也一起更新，報告才會是最新的 */
const both=(t,f)=>{const i=D.saved.findIndex(x=>x.id===t.id);if(i>=0)D.saved[i]=f(D.saved[i]);D.cur=f(t);return save();},setBook=(t,o)=>{const c=Hotels.clean(o);D.flight=Hotels.clean({out:c.out,back:c.back});return both(t,x=>Hotels.fill(x,o));};
/* 點飯店先留在 App 裡看，要離開才按按鈕；看房價會帶這段住宿的日期 */
const span=(r,z)=>[z.day,z.day+z.nights].map(d=>P.dLabel(P.addDays(r.start,d))).join(' 到 ');
function hotelCard(j,i){
  const t=D.cur,r=t.req,z=P.stays(r)[j],h=Hotels.list(r,z)[i],k=Hotels.talk(h),on=(t.book||{})[z.k]===h.jp;
  open(`<h2>${h.n}</h2><p class="tip">${span(r,z)}，${P.kan(z.nights).replace(/^二$/,'兩')}晚</p><p class="note">${h.jp}。${h.w}。${h.d}${h.q?'（還沒查證）':''}</p><div data-tk="${esc(h.jp)}">${talkHtml(D.talk[h.jp]||k)}</div><div class="rvs">${k?`<a class="rv" target="_blank" rel="noopener" href="${esc(k.u)}">看 ${k.src} 評論</a>`:''}<button class="rv up" data-rv="${esc(h.jp)}" data-kind="飯店">更新評論</button></div><p class="tip" style="margin-bottom:0">走路到最近的</p>${nearList(h.jp)}
  <a class="big lk1" target="_blank" rel="noopener" href="${esc(Hotels.price(r,z,h.jp))}">看這幾天的房價</a><button class="big c" id="hp"${on?' disabled':''}>${on?'已選這間':'選這間'}</button><div class="act"><a class="u lk2" target="_blank" rel="noopener" href="${esc(Places.find(h.jp))}">看地圖</a></div><p class="note">房價是兩位大人一間房，在 Booking.com 上看，也可以改人數。Google 地圖顯示的房價不會帶你的日期。</p><button class="big c" data-shut>關閉</button>`);
  $('hp').onclick=()=>{shut();pickHotel(h.jp,j);};
}
function pickHotel(n,j){const t=D.cur,Z=P.stays(t.req);if(j==null&&Z.length>1)return one('住哪一晚',Z.map((z,i)=>[i,z.n,P.dLabel(P.addDays(t.req.start,z.day))+'入住']),-1,k=>setTimeout(()=>pickHotel(n,+k)));const k=Z[j||0].k,o=Object.assign({},t.book,{[k]:n});if((t.book||{})[k]!==n){delete o.tel;delete o.addr;}setBook(t,o);toast(`選好了，記得要自己訂房${Near.of(n)?`。走路：${Near.text(Near.of(n))}`:''}`);trip('stay');}
/* 選店：從時間表按「選店家」，選了就寫進那一餐 */
function pickShop(i,m,ref){
  const sn=m==='點心',t=D.cur,L=sn?Shops.of(t.days[i].ids).filter(x=>Shops.kind(x)!=='m'):Shops.near(ref,'m'),D0=Shops.day(t,i)[m],A=SPOTS[ref]?SPOTS[ref].area:'';
  open(`<h2>第${P.kan(i+1)}天${m}吃${sn?'什麼':'哪裡'}</h2>${L.length?`<p class="note" style="padding-top:6px">${sn?'這天會經過的':A+'附近的'}店，分數高的在前面，選了就寫進行程。${STARS}</p>${L.map((x,k)=>shopRow(t,x,D0&&D0.u===Shops.url(x)?'<span class="on">已選</span>':`<button class="u" data-k="${k}" aria-label="選${x.n}">選這間</button>`)).join('')}`:`<p class="note" style="padding:8px 0">${sn?'這天經過的地方':A+'這一帶'}還沒有內建的${sn?'點心店':'店'}，可以自己填。</p>`}<div class="own"><label class="f">自己填店名<input id="on" maxlength="80" autocomplete="off" placeholder="例如：${sn?'龜十 淺草':'一蘭 道頓堀'}"></label><button class="u" id="oa">加入</button></div><div class="act"><a class="u" style="color:var(--ink);display:grid;place-items:center" target="_blank" rel="noopener" href="${esc(SPOTS[ref]?Places.near(sn?'スイーツ カフェ':'レストラン',SPOTS[ref]):Places.find(sn?'スイーツ':'レストラン'))}">看附近所有${sn?'甜點店':'餐廳'}</a>${D0?`<button class="u" id="ox">${sn?'點心':'這餐'}先不排</button>`:''}</div><button class="big c" data-shut>關閉</button>`);
  const put=x=>{const ok=both(D.cur,q=>Shops.pick(q,x,i,m));shut();const s=Shops.sim(D.cur,i);toast(ok?s.ok?`${m}排好了：${x.n}`:`${m}排好了，但第${P.kan(i+1)}天有地方會太趕，請看紅字`:'這個瀏覽器不能存檔，關掉就會消失');trip('map');};
  $('box').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k)return put(L[b.dataset.k]);if(b.id==='ox'){both(D.cur,q=>Places.drop(q,D0.u));shut();return trip('map');}
    if(b.id==='oa'){const n=$('on').value.trim();if(!n)return $('on').focus();put({n,s:ref});}};
}
const days=(t,f)=>one('排到哪一天',t.days.map((d,i)=>[i,`第${P.kan(i+1)}天`,[P.dLabel(d.date),[...new Set(d.ids.map(k=>SPOTS[k].area))].join('、')].filter(Boolean).join('，')]),-1,k=>f(+k));
function own(){open('<h2>自己加一間</h2><label class="f">店名<input id="on" maxlength="80" autocomplete="off" placeholder="例如：一蘭 道頓堀"></label><button class="big" id="oa">選日期</button><button class="big c" data-shut>取消</button>');$('oa').onclick=()=>{const n=$('on').value.trim();if(!n)return $('on').focus();days(D.cur,d=>{both(D.cur,q=>Places.merge(q,[{n,k:'food',u:Places.find(n),d}]));toast(`加了${n}`);trip('stay');});};}
/* 匯入：貼上 → 確認分類 → 加進行程 */
function importer(){
  open(`<h2>從 Google 地圖帶進來</h2><p class="tip">一兩間：貼上分享連結</p><p class="note">在 Google 地圖打開店家，按「分享」再複製，貼到這裡。可以一次貼很多間。</p><textarea id="gt" aria-label="分享連結" placeholder="把店名和連結貼在這裡" style="height:108px;margin-top:8px"></textarea><button class="big" id="gp">加入貼上的店家</button>
  <p class="tip" style="margin-top:26px">整個清單：選匯出檔</p><p class="note">打開 <a href="https://takeout.google.com/" target="_blank" rel="noopener" style="color:var(--red)">Google 匯出</a>，先全部取消，只勾「已儲存」，等信來了下載 zip，再從這裡選。不用解壓縮。</p><label class="big c" style="display:grid;place-items:center;cursor:pointer">選擇檔案<input type="file" id="gf" accept=".zip,.csv,.json" style="position:absolute;opacity:0;width:1px;height:1px;min-height:0"></label><p class="note" id="ge" role="alert" style="color:#a3220d;margin-top:10px"></p><button class="big c" data-shut>關閉</button>`);
  $('gp').onclick=()=>{const L=Places.text($('gt').value);if(!L.length){$('ge').textContent='沒有找到 Google 地圖的連結。連結通常是 maps.app.goo.gl 開頭。';return $('ge').scrollIntoView({block:'center'});}review(L);};
  $('gf').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('ge').textContent='讀取中…';try{const S=await Places.file(f.name,new Uint8Array(await f.arrayBuffer()));if(!$('ge'))return;if(!S.length)$('ge').textContent='檔案裡沒有 Google 地圖的店家。';else if(S.length===1)review(S[0].items);else lists(S);}catch(x){if($('ge'))$('ge').textContent=x.message;}};
}
function lists(S){const on=new Set(),draw=()=>many('要帶進哪些清單',S.map((x,i)=>[i,esc(x.list),`${x.items.length} 個地點`]),k=>on.has(+k),k=>{on.has(+k)?on.delete(+k):on.add(+k);bind();});
  const bind=()=>setTimeout(()=>{const b=$('box').querySelector('.big');b.removeAttribute('data-shut');b.textContent='下一步';b.onclick=()=>{if(on.size)review([...on].flatMap(i=>S[i].items));};});draw();bind();}
function review(L){
  const have=new Set((D.cur.places||[]).map(x=>x.u)),old=L.length;L=L.filter(x=>!have.has(x.u)).slice(0,200).map(x=>Object.assign({on:true},x));if(!L.length){shut();return toast(old?'這些都加過了':'沒有可以加的店家');}
  const draw=()=>{const y=$('box').scrollTop,left=L.filter(x=>x.on).length;open(`<h2>確認 ${L.length} 個地點</h2><p class="note">分類是自動猜的，不對就點一下改。</p>${L.map((x,i)=>`<div class="im">${x.ask||!x.n?`<label class="f">這個連結沒有店名，補一下<input data-n="${i}" maxlength="80" value="${esc(x.n)}"></label>`:`<b>${esc(x.n)}</b>`}${x.a?`<p>${esc(x.a)}</p>`:''}<div>${Object.entries(Places.KIND).map(([k,n])=>`<button data-i="${i}" data-k="${k}" aria-pressed="${x.on&&x.k===k}">${n}</button>`).join('')}<button data-i="${i}" data-k="" aria-pressed="${!x.on}">不要</button></div></div>`).join('')}<button class="big" id="gok"${left?'':' disabled'}>加入 ${left} 個地點</button><button class="big c" data-shut>取消</button>`);$('box').scrollTop=y;};
  L.forEach(x=>x.ask=!x.n);draw();const box=$('box');
  box.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='gok'){const S=L.filter(x=>x.on);if(S.some(x=>!x.n.trim())){toast('還有店家沒填店名');return box.querySelector('[data-n]').focus();}
      box.onclick=box.oninput=null;const ok=both(D.cur,x=>Places.merge(x,S)),h=S.filter(x=>x.k==='hotel');if(h.length===1&&P.stays(D.cur.req).length===1&&!(D.cur.book||{}).hotel)setBook(D.cur,Object.assign({},D.cur.book,{hotel:h[0].n}));shut();toast(ok?`加了 ${S.length} 個地點`:'這個瀏覽器不能存檔，關掉就會消失');return trip('stay');}
    if(b.dataset.i!=null){const x=L[b.dataset.i];x.on=!!b.dataset.k;if(x.on)x.k=b.dataset.k;draw();}else if('shut'in b.dataset)box.onclick=box.oninput=null;};
  box.oninput=e=>{if(e.target.dataset.n!=null)L[e.target.dataset.n].n=e.target.value;};
}
function book(then){
  const t=D.cur,b=t.book||{},r=t.req,L=Hotels.fields(r),f=k=>{const[,n,h]=L.find(x=>x[0]===k);return`<label class="f">${n}<input id="b_${k}" maxlength="120" autocomplete="off" placeholder="${h}" value="${esc(b[k]||'')}"></label>`;},tm=(k,n)=>`<label class="f">${n}<input type="time" id="b_${k}" value="${r[k]}"></label>`;
  open(`<h2>航班和飯店</h2><div class="two">${f('out')}${tm('arrive','抵達時間')}</div><div class="two">${f('back')}${tm('leave','起飛時間')}</div>${L.slice(2).map(x=>f(x[0])).join('')}<p class="note" style="margin-top:10px">只存在這台裝置。知道的先填，其他可以之後再補。</p><button class="big" id="bs">存好</button><button class="big c" data-shut>先不填</button>`);
  $('bs').onclick=()=>{const g=k=>$('b_'+k).value,o={arrive:g('arrive')||r.arrive,leave:g('leave')||r.leave};for(const[k]of L)o[k]=g(k);const moved=o.arrive!==r.arrive||o.leave!==r.leave,ok=setBook(t,o);shut();
    toast(!ok?'這個瀏覽器不能存檔，關掉就會消失':moved?'存好了。時間有改，請看第一天和最後一天':'存好了');then?then():trip('stay');};
}
const head=(t,sims)=>`<div class="hd"><button class="fold" data-a="fold"><b>${P.name(t.req)}<small>${P.kDays(t.req)}</small></b><span>打開地圖</span></button><div id="dtabs"><button data-day="-1" aria-pressed="${day===-1}">總覽</button><button data-day="-2" aria-pressed="${day===-2}">吃與買</button><button data-day="-3" aria-pressed="${day===-3}">住與行</button>${t.days.map((x,i)=>`<button data-day="${i}" aria-pressed="${i===day}">第${P.kan(i+1)}天${sims[i].ok?'':'（！）'}</button>`).join('')}</div></div>${t.skipped.length?`<p class="warn">沒排進去：${t.skipped.map(k=>`${SPOTS[k.id].n}（${k.why}）`).join('、')}</p>`:''}`;
const tail=t=>`<button class="u" data-a="save">${D.saved.some(x=>x.id===t.id)?'更新收藏':'收藏這趟'}</button><button class="u" data-a="copy">複製文字行程</button>${D.saved.some(x=>x.id===t.id)?'<button class="u" data-a="report">旅遊報告</button><button class="u" data-a="gmap">輸出到 Google 地圖</button>':''}`,none=(d,s)=>d.to-d.from<90||s&&s.move?'交通日':'自由活動';
function trip(keep){
  const el=$('trip'),t=D.cur;view();if(!t){el.innerHTML='<div class="empty"><b>還沒有行程</b><p>到「規劃」選好就會排出來。</p><button class="big" data-a="plan">開始規劃</button></div>';return cover();}
  const r=t.req,sims=t.days.map((x,i)=>Shops.sim(t,i)),sc=keep?el.scrollTop:0,h=P.hotel(r);
  if(day<0){
    if(day===-2)el.innerHTML=head(t,sims)+eats(t);else if(day===-3){el.innerHTML=head(t,sims)+stay(t);askNear(t);}
    else el.innerHTML=`${head(t,sims)}<div class="ask"><span>${filled(t)?esc([t.book.out&&'去程 '+t.book.out,t.book.back&&'回程 '+t.book.back,...Hotels.chosen(t).map(x=>x.n)].filter(Boolean).join('，')||'航班和飯店填了一部分'):'航班和飯店還沒填'}</span><button class="u" data-day="-3">${filled(t)?'查看':'填寫、找飯店租車'}</button></div>${t.days.map((d,i)=>`<div class="row" data-c="${i}"><i${i>9?' class="l2"':''}>${P.kan(i+1)}</i><button class="o" data-hi="${i}"><small>${P.dLabel(d.date)}${sims[i].items.length?`，${P.hm(sims[i].items[0].s)}–${P.hm(sims[i].end)}`:''}${d.b?`，${P.goal(d)}`:''}</small><span>${d.ids.length?d.ids.map(x=>SPOTS[x].n).join('、'):none(d,sims[i])}</span></button><button class="u" data-day="${i}" aria-label="第 ${i+1} 天的時間表和沙盤">細節</button></div>`).join('')}
    ${[P.adviceText(r),snowy(r)].filter(Boolean).map(x=>`<p class="warn">${x}</p>`).join('')}<div class="act">${tail(t)}</div><p class="note">${P.multi(r)?stops(r):`住${h.n}附近，`}共 ${t.days.reduce((n,d)=>n+d.ids.length,0)} 個景點。按一天，地圖只留那天的路線，再按一次看全部。太擠的景點會稍微挪開，放大就會回到真實位置。海岸線資料：日本國土交通省 國土數值情報。店家位置：© OpenStreetMap。</p>`;
    el.scrollTop=sc;title(P.mark(r),P.kDays(r));const pk=Shops.pins(t),sg=[t.id,Hotels.name(t),...Hotels.chosen(t).map(x=>x.n),...pk.map(x=>x.id+x.day+x.sq)].join();if(!keep||sg!==drawn){drawn=sg;const q=Overview.sel();Overview.show(t,$('vt').offsetWidth+18,$('vt').offsetHeight+6,pk);if(keep&&q>=0)Overview.home(q);}return hi(Overview.sel());
  }
  const d=t.days[day=Math.min(day,t.days.length-1)],s=sims[day],F=s.F,nm=i=>i==='hotel'?Hotels.end(t,d,'b'):i==='start'?Hotels.end(t,d,'a'):i.startsWith('eat:')?Shops.jp(F[i.slice(4)]):SPOTS[i].jp,wn=s.warn.reduce((o,w)=>(o[w.id]=o[w.id]?o[w.id]+'。'+w.m:w.m,o),{});let n=0;
  /* 一餐：選好了就寫店名，還沒選就放「選店家」 */
  const meal=(m,ref,own)=>{const x=F[m];return`<div class="me">${x?`<a target="_blank" rel="noopener" href="${esc(x.u)}">${esc(x.n)}${Shops.star(x)?` ${Shops.star(x)}`:''}</a>`:''}<button class="u" data-m="${m}" data-ref="${ref}">${x?'換一間':'選店家'}</button>${own?adj(m):''}</div>`;};
  const tm=d.tm||{},adj=(k,w='調時間')=>`<button class="u" data-tk="${k}">${w}</button>`,mine=k=>tm[k]?'，已調整':'';
  const memo=id=>{const x=Notes.of(t,id);return`${x&&x.t?`<button class="nt" data-nt="${id}" aria-label="改筆記">${esc(x.t)}</button>`:''}${x&&x.p.length?`<div class="ph">${x.p.map(pic).join('')}</div>`:''}<div class="me"><button class="u" data-nt="${id}">${x?'改筆記、照片':'寫筆記、加照片'}</button></div>`;};
  const row=i=>{
    if(i.k==='move')return`<li class="mv"><time>${P.hm(i.s)}</time><div>${P.BY[i.by]}約 ${i.e-i.s-(i.stop||0)} 分${i.km>=1?`，${i.km<10?i.km.toFixed(1):Math.round(i.km)} 公里`:''}${P.road(i)}${i.to==='hotel'?'，'+P.goal(d):''}<a href="${mapLink(nm(i.from),nm(i.to),i.by)}" target="_blank" rel="noopener">看路線</a>${i===s.items[0]&&d.ids.length?adj('go','改出發時間'):''}</div></li>`;
    if(i.k!=='stop'){const j=s.items.indexOf(i),o=['午餐','晚餐','點心'].includes(i.n)?s.items.slice(0,j).reverse().concat(s.items.slice(j)).find(x=>x.k==='stop'):null;return`<li class="bk"><time>${P.hm(i.s)}</time><div>${i.n}，${i.e-i.s} 分${mine(i.k==='rest'?'休息':i.n)}${i.late?`<p>想 ${P.hm(i.late)} 吃，前面還沒結束</p>`:''}${i.det>=30?`<p>這間要多繞約 ${i.det} 分</p>`:''}${o?`${i.shop?'':`<p>附近可以吃${Eats.near(o.id,d.date,'m').map(x=>x.n).join('、')}</p>`}${meal(i.n,o.id,1)}`:i.k==='rest'?`<div class="me">${adj('休息')}</div>`:''}</div></li>`;}
    const p=SPOTS[i.id],o=P.openOn(p,d.date);n++;
    return`<li><time>${P.hm(i.s)}</time><div class="sp${at===n?' on':''}" id="s${n}"><button class="in" data-f="${n}"><h3>${p.n}</h3><span class="no">${P.kan(n)}</span><p>${P.hm(i.s)}–${P.hm(i.e)}，${o.open?`開放 ${hours(o)}`:o.why}${i.eat?`，${i.eat}在這裡吃`:''}${mine(i.id)}</p>${wn[i.id]?`<p class="w2">${wn[i.id]}</p>`:''}</button>${i.eat?meal(i.eat,i.id):''}
    <div class="op"><button class="u" data-d="${i.id}">詳細</button>${adj(i.id)}<button class="ic" data-u="${i.id}" aria-label="往前移"${n===1?' disabled':''}>${svg('up')}</button><button class="ic" data-w="${i.id}" aria-label="往後移"${n===d.ids.length?' disabled':''}>${svg('down')}</button><button class="ic" data-x="${i.id}" aria-label="拿掉${p.n}">${svg('x')}</button></div>${memo(i.id)}</div></li>`;};
  el.innerHTML=`${head(t,sims)}<div class="dh"><h2>${P.kDate(d.date)}，星期${P.WD[P.wday(d.date)]}</h2><span>${d.ids.length} 個景點</span></div>${wn.hotel?`<p class="warn">${wn.hotel}</p>`:''}
  ${s.items.length?`<ol id="tl">${s.items.map(row).join('')}${day<t.days.length-1&&!Shops.slots(s.items).some(x=>x[0]==='晚餐')?`<li class="bk"><time>晚上</time><div>晚餐，${(m=>m?`從飯店${P.BY[m.by]}約 ${m.min} 分`:'在飯店附近')(Shops.night(t,day,s))}${meal('晚餐',Shops.byHotel(t,day))}</div></li>`:''}</ol>${Shops.miss(t,day,s).map(m=>`<p class="warn">${m}選了${esc(F[m].n)}，但這天的時間排不進去。</p><div class="me"><button class="u" data-un="${m}">${m==='點心'?'點心':'這餐'}先不排</button></div>`).join('')}${F.rest.length?`<p class="dish">還想吃：${F.rest.map(x=>`<a target="_blank" rel="noopener" href="${esc(x.u)}">${esc(x.n)}</a>`).join('、')}</p>`:''}`:`<div class="empty"><b>${none(d,s)}</b><p>${d.to-d.from<90?(day===0?'到的時間晚，先進飯店休息。':'一早就要去機場，不排景點。'):'這天留白，可以自己加景點。'}</p></div>`}
  <div class="act"><button class="u" data-a="add">加景點</button>${d.ids.length&&!F['點心']?`<button class="u" data-m="點心" data-ref="${(s.items.filter(x=>x.k==='stop'&&x.s<=960).pop()||{id:d.ids[0]}).id}">加點心</button>`:''}${d.ids.length>1?'<button class="u" data-a="sort">排成最順的路線</button>':''}${d.tm?'<button class="u" data-a="auto">時間全部恢復自動</button>':''}${tail(t)}</div><p class="note">移動時間用直線距離估算，選好的店也算在內，實際班次請按「看路線」。</p>`;
  thumbs(el);el.scrollTop=sc;const tb=el.querySelector('#dtabs [aria-pressed=true]');if(tb)$('dtabs').scrollLeft=tb.offsetLeft-120;
  if(!keep||keep==='map'){at=-1;const T=Shops.trail(t,day,s),node=x=>({id:x.id,no:x.no,eat:x.eat,lat:x.lat,lon:x.lon,n:x.n,short:x.eat?(x.n.length>9?x.n.slice(0,8)+'…':x.n):x.n.split(/與|（| 展/)[0],type:x.eat?'food':SPOTS[x.id].type,w:x.eat?.62:1});Sandbox.show({region:(G=>G.length>1?'jp':G[0])([...new Set([...(d.a?[d.a.rg,d.b.rg]:[r.region]),...d.ids.map(i=>SPOTS[i].region)])]),date:d.date,hotel:d.a?place(d.a):{lat:h.lat,lon:h.lon,n:h.n},end:d.b&&d.a.s!==d.b.s?place(d.b):null,stops:T.stops.map(node),extra:T.rest.map(node),legs:T.legs,pick:i=>{const x=[...T.stops,...T.rest].find(k=>k.id===i);x.eat?eatCard(x,day):mark(x.no);}});playBtn();$('bplay').hidden=!gl||!s.items.length;}
}
/* ---------- 筆記和照片 ---------- */
const pic=i=>`<button class="pg" data-pv="${i}" aria-label="放大照片"></button>`;
const thumbs=el=>{for(const b of el.querySelectorAll('[data-pv]:empty'))Notes.get(b.dataset.pv).then(v=>{if(v)b.innerHTML=`<img src="${v.s}" alt="我加的照片">`;else{b.disabled=true;b.textContent='照片不在這台裝置';}});};
const zoom=i=>Notes.get(i).then(v=>{if(v){$('big').innerHTML=`<img src="${v.b}" alt="我加的照片">`;$('big').hidden=false;$('big').focus();}});
$('big').onclick=()=>{$('big').hidden=true;$('big').innerHTML='';};
/* 這個地方的建議：兩件可以做的事，加上當地名物和伴手禮 */
function ideas(id,date){const g=Guide.of(id),L=g?[...g.todo]:[],add=(v,x)=>{if(x&&!L.some(k=>k.includes(x.n)))L.push(v+x.n);};add('吃',Eats.here(id,date,'m')[0]);add('吃',Eats.here(id,date,'s')[0]);add('買',Eats.local(id)[0]);return L.slice(0,5);}
function note(id){
  const t=D.cur,x=Notes.of(t,id)||{t:'',p:[]},S0=ideas(id,t.days[day].date);let L=[...x.p];
  open(`<h2>${SPOTS[id].n}</h2><label class="f">在這裡要做什麼<textarea id="nx" maxlength="${Notes.MAX}" placeholder="例如：${esc(S0.slice(0,2).join('，'))}">${esc(x.t)}</textarea></label><p class="note" style="margin:12px 0 2px">這裡可以做的事，點一下加進筆記</p><div class="sg" id="ng"></div><div class="ph" id="np"></div><button class="u" id="na">加照片</button><input type="file" id="nf" accept="image/*" multiple hidden><p class="note" id="nn" aria-live="polite"></p><button class="big" id="ns">存好</button><button class="big c" data-shut>取消</button>`);
  const draw=()=>{$('np').innerHTML=L.map(i=>`<div>${pic(i)}<button class="px" data-rm="${i}" aria-label="拿掉照片">${svg('x')}</button></div>`).join('');thumbs($('np'));$('na').hidden=L.length>=Notes.PICS;$('nn').textContent=`最多 ${Notes.PICS} 張。筆記和照片只存在這台裝置，會印在旅遊報告裡。`;};
  const mark=()=>{$('ng').innerHTML=S0.map((s,i)=>{const on=Notes.hasLine($('nx').value,s);return`<button data-sg="${i}" aria-pressed="${on}"><span>${esc(s)}</span><em>${on?'已加':'加入'}</em></button>`;}).join('');};mark();$('nx').oninput=mark;
  $('na').onclick=()=>$('nf').click();
  $('nf').onchange=async e=>{const F=[...e.target.files],n=$('nn'),room=Notes.PICS-L.length;e.target.value='';let bad=0,full=0;n.textContent='正在加照片…';$('ns').disabled=true;for(const f of F.slice(0,room))try{L.push(await Notes.add(f));}catch(err){/讀不到/.test(err&&err.message)?bad++:full++;}
    if(!n.isConnected)return;$('ns').disabled=false;draw();const W=[];if(F.length>room)W.push(`只放得下 ${Notes.PICS} 張，多的沒有加`);if(bad)W.push(`有 ${bad} 張讀不到`);if(full)W.push(`有 ${full} 張存不進去，這個瀏覽器可能不能存照片，或空間不夠`);if(W.length)n.textContent=W.join('。')+'。';};
  $('box').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.sg){const v=Notes.line($('nx').value,S0[b.dataset.sg]);if(v==null)return toast('筆記寫滿了，先刪掉一些');$('nx').value=v;return mark();}if(b.dataset.pv)return zoom(b.dataset.pv);if(b.dataset.rm){L=L.filter(i=>i!==b.dataset.rm);return draw();}
    if(b.id==='ns'){const q={t:$('nx').value,p:L},ok=both(D.cur,z=>Notes.put(z,id,q));shut();trip('note');toast(ok?'筆記存好了':'這個瀏覽器不能存檔，關掉就會消失');}};
  draw();
}
/* ---------- 自己調時間 ---------- */
const long=m=>m<60?`${m} 分`:`${Math.floor(m/60)} 小時${m%60?` ${m%60} 分`:''}`;
/* k：景點代號，或 午餐／晚餐／點心／休息／go（早上出發）。邊調邊用同一套排法重算，按「存好」才算數 */
function clock(k){
  const t0=D.cur,i=day,find=s=>k==='go'?s.items[0]:k==='休息'?s.items.find(x=>x.k==='rest'):s.items.find(x=>x.k==='stop'?x.id===k:x.n===k),spot=SPOTS[k],n=spot?spot.n:k==='go'?'早上出發':k==='休息'?'寶寶休息':k,hasAt=k!=='休息',hasMin=k!=='go';let q=t0,min=0;
  const s0=Shops.sim(t0,i),me=find(s0),own=((t0.days[i].tm||{})[k])||{};if(!me&&k!=='休息')return;let at=own.at??(me?me.s:0),st=k==='休息'?own.min??30:me.e-me.s;
  open(`<h2>${n}</h2>${hasAt?`<div class="ck"><b>${spot?'幾點到':k==='go'?'幾點出發':'幾點吃'}</b><button class="ic" data-t="-15" aria-label="早 15 分">−</button><input type="time" id="ct" aria-label="時間" value="${P.hm(at)}"><button class="ic" data-t="15" aria-label="晚 15 分">＋</button></div>`:''}${hasMin?`<div class="ck"><b>${spot?'停留多久':k==='休息'?'休息多久':'吃多久'}</b><button class="ic" data-l="-15" aria-label="少 15 分">−</button><output id="cl"></output><button class="ic" data-l="15" aria-label="多 15 分">＋</button></div>`:''}<div id="cw" aria-live="polite"></div><button class="big" id="cs">存好</button>${Object.keys(own).length?'<button class="big c" id="cz">恢復自動</button>':''}<button class="big c" data-shut>取消</button>`);
  const draw=()=>{if(hasMin)$('cl').textContent=st?long(st):'不休息';const s=Shops.sim(q,i),m=find(s),W=[];
    if(m&&m.k==='stop')W.push(`${P.hm(m.s)} 到 ${P.hm(m.e)}`);else if(m&&m.k==='meal')W.push(`${P.hm(m.s)} 到 ${P.hm(m.e)}${m.late?`，前面還沒結束，${P.hm(m.late)} 來不及`:''}`);
    if(s.items.length)W.push(`${P.goal(q.days[i])}約 ${P.hm(s.end)}`);const old=new Set(s0.warn.map(w=>w.id+w.m));
    $('cw').innerHTML=`<p class="tip">${W.join('。')}</p>${s.warn.filter(w=>!old.has(w.id+w.m)||w.id===k).map(w=>`<p class="warn">${w.id==='hotel'||w.id===k?'':`${SPOTS[w.id].n}：`}${w.m}</p>`).join('')}`;};
  const set=o=>{q=P.retime(q,i,k,o);draw();};
  $('box').onclick=e=>{const b=e.target.closest('button');if(!b)return;const g=b.dataset;
    if(g.t){at=Math.min(1425,Math.max(0,Math.round((at+ +g.t)/5)*5));$('ct').value=P.hm(at);return set({at});}
    if(g.l){st=Math.min(720,Math.max(k==='休息'?0:15,st+ +g.l));return set({min:st});}
    if(b.id==='cs'){shut();change(q);return toast(q===t0?'沒有改':`${n}的時間改好了`);}
    if(b.id==='cz'){shut();change(P.retime(t0,i,k,null));toast(`${n}恢復自動安排`);}};
  if(hasAt)$('ct').onchange=e=>{const v=e.target.value;if(!/^\d\d:\d\d/.test(v)){e.target.value=P.hm(at);return;}at=+v.slice(0,2)*60+ +v.slice(3,5);set({at});};
  draw();
}
/* 地圖上的餐廳點開 */
const eatCard=(x,d)=>open(`<h2>${esc(x.n)}</h2><p class="tip">第${P.kan(d+1)}天${/餐|點心/.test(x.eat)?x.eat:'想吃的店'}</p><p class="note">${x.ok?'位置來自 OpenStreetMap 或你貼的 Google 地圖連結。出發前請看 Google 地圖有沒有營業。':'還沒查到確切位置，先標在附近的景點旁，請看 Google 地圖。'}</p><div class="lk"><a href="${esc(x.id)}" target="_blank" rel="noopener">Google 地圖</a></div><button class="big c" data-shut>關閉</button>`);
/* 沙盤上每天的起點、終點：機場或住宿 */
const place=e=>({lat:e.lat,lon:e.lon,n:e.n,type:e.k?'hotel':'airport',tag:e.k?'住':'機'});
const hi=d=>document.querySelectorAll('.row').forEach(e=>e.classList.toggle('on',+e.dataset.c===d));
const lit=n=>{at=n;document.querySelectorAll('.sp').forEach(e=>e.classList.toggle('on',e.id==='s'+n));};
const mark=n=>{lit(n);const e=$('s'+n);if(e){const b=$('trip'),y=e.getBoundingClientRect().top-b.getBoundingClientRect().top;b.scrollTo({top:b.scrollTop+y-90,behavior:'smooth'});}};
const playBtn=()=>{$('bplay').innerHTML=Sandbox.playing()?'<svg viewBox="0 0 24 24"><path d="M5 3h4v18H5zM15 3h4v18h-4z"/></svg>暫停':'<svg viewBox="0 0 24 24"><path d="M5 2l16 10L5 22z"/></svg>跑一遍';};
$('bplay').onclick=()=>{Sandbox.play(!Sandbox.playing());playBtn();};$('zin').onclick=()=>Overview.by(1.6);$('zout').onclick=()=>Overview.by(1/1.6);
$('breset').onclick=()=>{if(page!=='trip'||!D.cur||day<0){Overview.home();return hi(-1);}if(Sandbox.playing())Sandbox.play(false);Sandbox.reset();playBtn();};
/* 跑路線時左上角的時間 */
let clk='';Sandbox.onTime=(m,go,by,n,last)=>{const t=m==null?'':`<b>${P.hm(m)}</b><span>${go?`${P.BY[by==='train'?'rail':by]}${last?'，'+P.goal(D.cur.days[day]):`往${esc(n.n)}`}`:esc(n.n)}</span>`;if(t===clk)return;clk=t;$('clk').innerHTML=t;$('clk').hidden=!t;};
Sandbox.onStep=k=>{if(page!=='trip'||day<0)return;if(k<0){Sandbox.restart();playBtn();lit(-1);}else mark(k||-1);};
const change=q=>{D.cur=q;save();trip('map');};
$('trip').onclick=e=>{const b=e.target.closest('button');if(!b)return;const g=b.dataset,t=D.cur;
  if(g.a==='plan')return go('plan');if(g.hi!=null){const n=+g.hi===Overview.sel()||!t.days[+g.hi].ids.length&&!t.days[+g.hi].b?-1:+g.hi;Overview.home(n);return hi(n);}
  if(g.day!=null){day=+g.day;return trip();}
  if(g.f){Sandbox.play(false);playBtn();Sandbox.focus(+g.f);return lit(+g.f);}
  if(g.nt)return note(g.nt);if(g.pv)return zoom(g.pv);if(g.tk)return clock(g.tk);if(g.a==='auto'){change(P.retime(t,day));return toast('這天的時間恢復自動安排');}if(g.d)return detail(g.d,t.days[day].date);if(g.u)return change(P.shift(t,day,g.u,-1));if(g.w)return change(P.shift(t,day,g.w,1));if(g.x){change(P.remove(t,day,g.x));return toast(`拿掉了${SPOTS[g.x].n}`);}
  if(g.a==='sort'){change(P.reorder(t,day,null,Object.assign({},Shops.sim(t,day).food,{'點心':null})));return toast('已排成最順的路線');}if(g.a==='add')return addSpot();
  if(g.a==='save'){const i=D.saved.findIndex(x=>x.id===t.id),c=JSON.parse(JSON.stringify(t));if(i<0)D.saved.unshift(c);else D.saved[i]=c;toast(save()?'已收藏，可以輸出報告和 Google 地圖了':'這個瀏覽器不能存檔，請改用複製');return trip('stay');}
  if(g.a==='report')return report(t);if(g.a==='gmap')return gmap(t);if(g.a==='book')return book();
  if(g.nw){D.want=Near.want(D.want.includes(g.nw)?D.want.filter(k=>k!==g.nw):[...D.want,g.nw]);save();return trip('stay');}if(g.bg!=null){D.budget=+g.bg;save();return trip('stay');}if(g.fr){setAir(g.fr);return trip('stay');}if(g.un){const x=Shops.sim(t,day).F[g.un];both(t,q=>Places.drop(q,x.u));return trip('map');}if(g.a==='fold')return fold(false);if(g.a==='import')return importer();if(g.a==='own')return own();if(g.m)return pickShop(day,g.m,g.ref);
  if(g.sh){const x=SHOPS[g.sh];both(t,q=>Shops.toggle(q,x));const y=Shops.has(D.cur,x)&&D.cur.places.find(p=>p.u===Shops.url(x));toast(y?`排在第${P.kan(Shops.dayOf(D.cur,y)+1)}天，地圖也標好了`:'拿掉了');return trip('stay');}
  if(g.mv)return days(t,d=>{both(D.cur,q=>Shops.move(q,g.mv,d));trip('stay');});
  if(g.rc){const x=Rent.list(t.req)[g.rc],on=(t.places||[]).some(p=>p.u===x.u);both(t,q=>on?Places.drop(q,x.u):Places.merge(q,[{n:x.n,k:'car',a:x.d,u:x.u}]));toast(on?'拿掉了':'選好了，記得要自己預約');return trip('stay');}if(g.hv){const[j,i]=g.hv.split(',');return hotelCard(+j,+i);}if(g.ht)return pickHotel(Hotels.list(t.req,P.stays(t.req)[+g.st])[+g.ht].jp,+g.st);if(g.pk)return pickHotel(t.places.find(x=>x.u===g.pk).n);if(g.dp){both(t,x=>Places.drop(x,g.dp));toast('拿掉了');return trip('stay');}
  if(g.a==='copy'){const x=Hotels.toText(t)+P.toText(t,null,t.days.map((d,i)=>Shops.sim(t,i)))+'\n'+Eats.toText(t)+(t.places&&t.places.length?'\n\n'+Places.toText(t):''),ok=()=>toast('行程已複製，可以貼到 LINE');(navigator.clipboard?navigator.clipboard.writeText(x):Promise.reject()).then(ok,()=>{open(`<h2>文字行程</h2><textarea readonly id="ta">${esc(x)}</textarea><p class="note">長按全選後複製。</p><button class="big c" data-shut>關閉</button>`);$('ta').select();});}
};
function addSpot(){
  const t=D.cur,L=P.alts(t,day);open(`<h2>第${P.kan(day+1)}天加景點</h2><div class="pick" id="pk">${L.map(a=>{const s=SPOTS[a.id];return`<button data-i="${a.id}" class="${a.ok?'':'no'}"><b>${s.n}</b><small>${s.area}，停留 ${s.stay} 分${s.cart===2&&t.req.baby?'，不適合推車':''}</small><em>${a.ok?`多 ${a.extra} 分車程`:esc(a.why)}</em></button>`;}).join('')}</div><button class="big c" data-shut>先不加</button>`);
  $('pk').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=b.dataset.i;shut();change(P.add(D.cur,day,i));toast(`加了${SPOTS[i].n}`);};
}
/* ---------- 旅遊報告 ---------- */
/* 存檔：線上版要經過 claude 的下載功能（沒登入的訪客沒有）；自己電腦上直接下載 */
const saver=async()=>{if(window.AppShell||typeof AppShell!=='undefined')return AppShell.saveFile;if(window.claude&&claude.use){const d=await claude.use('downloads');return d&&(o=>d.save({filename:o.name,data:o.pdf}));}
  if(window.top!==window)return null;return async o=>{const a=document.createElement('a'),u=URL.createObjectURL(o.pdf);a.href=u;a.download=o.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);};};
let urls=[];
async function report(t){
  open('<h2>旅遊報告</h2><p class="tip" id="rs">正在排版，請等幾秒。</p><button class="big" id="rd" hidden>下載 PDF</button><button class="u" id="rb" hidden>航班和飯店還沒填，先去填</button><div id="pv"></div><button class="big c" data-shut>關閉</button>');
  if(!filled(t)){$('rb').hidden=false;$('rb').onclick=()=>{if(!D.cur||D.cur.id!==t.id)D.cur=JSON.parse(JSON.stringify(t));day=-3;save();shut();go('trip');book(()=>{go('trip');report(D.cur);});};}
  const s=$('rs'),b=$('rd'),v=$('pv');let o;await new Promise(r=>setTimeout(r,60));
  try{o=await Report.build(t);}catch(e){console.error(e);if(s.isConnected)s.textContent='這台裝置排不出報告，請改用「複製文字行程」。';return;}
  if(!s.isConnected)return;urls.forEach(u=>URL.revokeObjectURL(u));urls=o.pages.map(p=>URL.createObjectURL(p));
  v.innerHTML=urls.map((u,i)=>`<img src="${u}" alt="旅遊報告第 ${i+1} 頁">`).join('');
  const long=`共 ${o.pages.length} 頁。長按圖片可以存到手機。`;s.textContent=long;
  const f=await saver().catch(()=>null);if(!f||!s.isConnected)return;s.textContent=`共 ${o.pages.length} 頁，下面可以先看。`;b.hidden=false;
  b.onclick=async()=>{b.disabled=true;try{await f(o);toast('報告已存好');}catch(e){const c=e&&e.code;if(c==='declined')toast('沒有存檔');else if(c==='rate_limited')toast('請稍等一下再按');else{b.hidden=true;s.textContent=long;toast('這裡不能存 PDF，請長按圖片');}}b.disabled=false;};
}
/* ---------- 輸出到 Google 地圖 ---------- */
function gmap(t){
  const phone=matchMedia('(pointer:coarse)').matches,L=GMap.days(t,phone?3:9),car=t.req.mode==='car';
  open(`<h2>輸出到 Google 地圖</h2><p class="tip">每天的路線</p><p class="note">點一段，就會在 Google 地圖排好順序。${phone?'手機一條路線最多放五個點，多的會分段。':''}${car?'':'Google 不能一次排好幾站的電車路線，所以時間會用開車算；要看電車，請用每天時間表裡的「看路線」。'}</p>
  ${L.map(d=>`<div class="gd"><b>第${P.kan(d.i+1)}天<small>${P.dLabel(d.date)}</small></b>${d.links.map(l=>`<a target="_blank" rel="noopener" href="${esc(l.url)}"><span>${esc(l.names.join(' → '))}</span><em>打開</em></a>`).join('')||'<p class="note">這天沒有要移動。</p>'}</div>`).join('')}
  <p class="tip" style="margin-top:26px">整趟放進同一張地圖</p><p class="note">下載地圖檔，再用電腦打開 <a href="https://www.google.com/maps/d/" target="_blank" rel="noopener" style="color:var(--red)">Google 我的地圖</a>：建立新地圖，按「匯入」選這個檔案，位置選「緯度」和「經度」，標題選「名稱」。做好後，手機的 Google 地圖用同一個帳號，在「已儲存」的「地圖」裡就看得到。</p><button class="big" id="gc" hidden>下載地圖檔</button><p class="note" id="gn"></p><button class="big c" data-shut>關閉</button>`);
  const b=$('gc'),n=$('gn');saver().catch(()=>null).then(f=>{if(!b.isConnected)return;if(!f){n.textContent='要登入 Claude 才能下載地圖檔。上面每天的路線不用登入。';return;}b.hidden=false;
    b.onclick=async()=>{b.disabled=true;try{await f({name:GMap.file(t),pdf:new Blob([GMap.csv(t)],{type:'text/csv'})});toast('地圖檔已存好');}catch(e){const c=e&&e.code;toast(c==='declined'?'沒有存檔':c==='rate_limited'?'請稍等一下再按':'這裡不能存檔，請改用每天的路線');}b.disabled=false;};});
}
/* ---------- 收藏 ---------- */
function saved(){
  $('saved').innerHTML='<h2>收藏的行程</h2>'+(D.saved.length?D.saved.map((t,i)=>`<div class="sv"><div class="row"><button class="o" data-o="${i}"><small>${P.dLabel(t.req.start)}出發，${t.days.reduce((n,d)=>n+d.ids.length,0)} 個景點</small><span>${P.name(t.req)}，${P.kDays(t.req)}</span></button><button class="ic" data-del="${i}" aria-label="刪除">${svg('x')}</button></div><div class="act" style="margin:0"><button class="u" data-r="${i}">輸出旅遊報告</button><button class="u" data-gm="${i}">輸出到 Google 地圖</button></div></div>`).join('')+'<p class="note" style="margin-top:14px">收藏存在這台裝置的瀏覽器裡，換手機或電腦看不到。</p>':'<div class="empty"><b>還沒有收藏</b><p>排好行程後按「收藏這趟」。</p></div>')+(SHELL?'<div class="shr"><b>傳給朋友</b><p class="note">朋友打開連結就能用，各自的收藏不會互相看到。</p><button class="big c" data-share>分享旅日帖</button></div>':'');
}
$('saved').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('share'in b.dataset){SHELL.share().then(m=>m&&toast(m));return;}if(b.dataset.r)return report(D.saved[b.dataset.r]);if(b.dataset.gm)return gmap(D.saved[b.dataset.gm]);if(b.dataset.o){D.cur=JSON.parse(JSON.stringify(D.saved[b.dataset.o]));day=-1;save();go('trip');}
  if(b.dataset.del){const i=+b.dataset.del,r=D.saved[i].req;open(`<h2>刪除收藏？</h2><p>${P.name(r)}，${P.kDays(r)}，${P.dLabel(r.start)}出發。刪掉就找不回來了。</p><button class="big" id="yes">刪除</button><button class="big c" data-shut>留著</button>`);$('yes').onclick=()=>{D.saved.splice(i,1);save();shut();saved();};}};
/* ---------- 換頁 ---------- */
function go(p){page=p;for(const s of['plan','trip','saved'])$(s).classList.toggle('on',s===p);document.querySelectorAll('#top nav button').forEach(b=>b.dataset.go===p?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  if(p==='trip')return trip();view();if(p==='saved')saved();else form();cover();}
$('top').onclick=e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go);};
gl=typeof THREE!=='undefined'&&Sandbox.init($('gl'),$('tags'),$('north'));if(gl)Sandbox.setPet('li');
Overview.init($('omap'),p=>{if(!p.eat)return detail(p.id,p.day>=0?D.cur.days[p.day].date:'');eatCard(Object.assign({},p,{eat:p.meal}),p.day);});go(D.cur?'trip':'plan');
/* 收起地圖，下面的行程就能用整個畫面；打開時重畫一次 */
function fold(v){D.fold=v;save();document.body.classList.toggle('nomap',v);if(!v&&page==='trip'){drawn='';trip('stay');}const b=v?document.querySelector('.fold'):$('bfold');b&&b.focus({preventScroll:true});}
$('bfold').onclick=()=>fold(true);document.body.classList.toggle('nomap',D.fold);
let was=wide();addEventListener('resize',()=>{const w=wide();if(w&&!was&&(page!=='trip'||!D.cur))cover();was=w;});window.APP={go,get D(){return D;}};
})();
